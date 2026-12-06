// ============================================================================
// Tripster LIVE DEMO: database layer that runs inside the browser.
//
// The real project uses MySQL + Node.js. GitHub Pages can only host static
// files, so for the live demo the SAME SQL files (sql/01_schema.sql and
// sql/02_sample_data.sql) are loaded into SQLite compiled to WebAssembly
// (sql.js). A few MySQL-only words are translated to SQLite on the fly.
//
// The app's API calls (fetch("/api/...")) are answered here, by the same
// SQL that app/server.js runs. So app/public/app.js works unchanged.
// Changes are saved in this browser (localStorage) until "Reset demo data".
// ============================================================================

const STORE_KEY = "tripster-demo-db-v1";
let db = null;

// ---------- MySQL -> SQLite translation ----------
function toSQLite(sql) {
  return sql
    .replace(/DROP DATABASE[^;]*;|CREATE DATABASE[^;]*;|USE tripster;/gi, "")
    .replace(/INT AUTO_INCREMENT PRIMARY KEY/gi, "INTEGER PRIMARY KEY AUTOINCREMENT")
    .replace(/(\w+)\s+ENUM\(([^)]*)\)/g, "$1 TEXT CHECK ($1 IN ($2))")
    .replace(/GROUP_CONCAT\(([^()]+?) ORDER BY ([^()]+?) SEPARATOR ('[^']*')\)/gi, "group_concat($1, $3 ORDER BY $2)")
    .replace(/DELETE (\w+) FROM trip_members \1\s+JOIN trips t ON t\.trip_id = \1\.trip_id\s+WHERE \1\.invite_status = 'declined' AND t\.status = 'planning'/i,
      "DELETE FROM trip_members WHERE invite_status = 'declined' AND trip_id IN (SELECT trip_id FROM trips WHERE status = 'planning')")
    .replace(/START TRANSACTION/gi, "BEGIN")
    .replace(/SET @(\w+)\s*=\s*LAST_INSERT_ID\(\);/gi, "DROP TABLE IF EXISTS temp._vars; CREATE TEMP TABLE _vars AS SELECT last_insert_rowid() AS $1;")
    .replace(/(?<![\w.'])@([a-z_]+)\b(?![\w.]*')/g, "(SELECT $1 FROM temp._vars)");
}

function addMySQLFunctions(d) {
  const pad = (n) => String(n).padStart(2, "0");
  d.create_function("NOW", () => {
    const t = new Date();
    return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`;
  });
  d.create_function("DATEDIFF", (a, b) => Math.round((new Date(a) - new Date(b)) / 86400000));
  d.create_function("CONCAT", (...p) => p.join(""));
  d.create_function("LAST_INSERT_ID", () => d.exec("select last_insert_rowid()")[0].values[0][0]);
}

// ---------- load / save / reset ----------
async function loadFresh(SQL) {
  const d = new SQL.Database();
  addMySQLFunctions(d);
  d.run("PRAGMA foreign_keys = ON");
  const [schema, data] = await Promise.all([
    fetch("sql/01_schema.sql").then((r) => r.text()),
    fetch("sql/02_sample_data.sql").then((r) => r.text()),
  ]);
  d.exec(toSQLite(schema));
  d.exec(toSQLite(data));
  return d;
}

function save() {
  try {
    const bytes = db.export();
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    localStorage.setItem(STORE_KEY, btoa(bin));
  } catch (e) { /* storage full or blocked: demo still works in memory */ }
  // db.export() closes open statements and resets pragmas, so turn FKs back on
  db.run("PRAGMA foreign_keys = ON");
}

const dbReady = (async () => {
  const SQL = await initSqlJs({ locateFile: (f) => "live/" + f });
  const saved = localStorage.getItem(STORE_KEY);
  if (saved) {
    try {
      const bytes = Uint8Array.from(atob(saved), (c) => c.charCodeAt(0));
      db = new SQL.Database(bytes);
      addMySQLFunctions(db);
      db.run("PRAGMA foreign_keys = ON");
      db.exec("SELECT COUNT(*) FROM users");
      return db;
    } catch (e) { localStorage.removeItem(STORE_KEY); }
  }
  db = await loadFresh(SQL);
  window.__SQL = SQL;
  return db;
})();

async function resetDemo() {
  localStorage.removeItem(STORE_KEY);
  location.reload();
}

// ---------- tiny query helpers (like mysql2's pool.query) ----------
function q(sql, params = []) {
  const st = db.prepare(toSQLite(sql));
  st.bind(params.map((p) => (p === undefined || p === "" ? null : p)));
  const rows = [];
  while (st.step()) rows.push(st.getAsObject());
  st.free();
  return rows;
}
function run(sql, params = []) {
  q(sql, params);
  return { insertId: db.exec("select last_insert_rowid()")[0].values[0][0] };
}
function inTransaction() {
  try { db.run("BEGIN"); db.run("COMMIT"); return false; } catch (e) { return true; }
}
function tx(fn) {
  if (inTransaction()) db.run("ROLLBACK");   // never get stuck behind an unfinished SQL Lab transaction
  db.run("BEGIN");
  try { const r = fn(); db.run("COMMIT"); return r; }
  catch (e) { try { db.run("ROLLBACK"); } catch (_) {} throw e; }
}

// run any SQL text (used by the SQL Lab): returns [{columns, values}] per statement.
// Each "Run" is one session: if it stops on an error inside a transaction, that
// transaction is rolled back; if it leaves one open without COMMIT, it is committed.
function execSQL(text) {
  try {
    const res = db.exec(toSQLite(text));
    if (inTransaction()) db.run("COMMIT");
    save();
    return res;
  } catch (e) {
    if (inTransaction()) db.run("ROLLBACK");
    save();
    throw e;
  }
}

// ---------- the API (same SQL as app/server.js) ----------
const routes = [];
const on = (method, pattern, fn) => routes.push({ method, re: new RegExp("^" + pattern.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$"), fn });

on("GET", "/api/users", (p, b, query) => {
  const s = `%${query.get("search") || ""}%`;
  return q(`SELECT user_id, full_name, email, phone, home_city, date_of_birth, bio,
              (SELECT COUNT(*) FROM trip_members tm WHERE tm.user_id = u.user_id AND tm.invite_status = 'accepted') AS trips
            FROM users u WHERE full_name LIKE ? OR email LIKE ? OR home_city LIKE ? ORDER BY full_name`, [s, s, s]);
});
on("POST", "/api/users", (p, b) => ({ user_id: run(
  "INSERT INTO users (full_name, email, phone, home_city, date_of_birth, bio) VALUES (?, ?, ?, ?, ?, ?)",
  [b.full_name, b.email, b.phone || null, b.home_city || null, b.date_of_birth || null, b.bio || null]).insertId }));
on("PUT", "/api/users/:id", (p, b) => { run(
  "UPDATE users SET full_name = ?, email = ?, phone = ?, home_city = ?, bio = ? WHERE user_id = ?",
  [b.full_name, b.email, b.phone || null, b.home_city || null, b.bio || null, p.id]); return { ok: true }; });
on("DELETE", "/api/users/:id", (p) => { run("DELETE FROM users WHERE user_id = ?", [p.id]); return { ok: true }; });
on("GET", "/api/users/:id/history", (p) => q(
  `SELECT t.trip_id, t.title, t.start_date, t.end_date, t.status, tm.rating, tm.review,
          GROUP_CONCAT(d.name ORDER BY td.visit_order SEPARATOR ' → ') AS route
     FROM trip_members tm JOIN trips t ON t.trip_id = tm.trip_id
     LEFT JOIN trip_destinations td ON td.trip_id = t.trip_id
     LEFT JOIN destinations d ON d.destination_id = td.destination_id
    WHERE tm.user_id = ? AND tm.invite_status = 'accepted'
    GROUP BY t.trip_id, t.title, t.start_date, t.end_date, t.status, tm.rating, tm.review
    ORDER BY t.start_date DESC`, [p.id]));

on("GET", "/api/destinations", () => q(
  `SELECT d.*, COUNT(td.trip_id) AS trips FROM destinations d
     LEFT JOIN trip_destinations td ON td.destination_id = d.destination_id
    GROUP BY d.destination_id ORDER BY d.name`));
on("POST", "/api/destinations", (p, b) => ({ destination_id: run(
  "INSERT INTO destinations (name, state, country, category) VALUES (?, ?, ?, ?)",
  [b.name, b.state, b.country || "India", b.category]).insertId }));

on("GET", "/api/trips", (p, b, query) => {
  const where = [], params = [];
  if (query.get("status")) { where.push("s.status = ?"); params.push(query.get("status")); }
  if (query.get("search")) { where.push("s.title LIKE ?"); params.push(`%${query.get("search")}%`); }
  return q(`SELECT s.*, u.full_name AS organizer FROM v_trip_summary s
              JOIN trips t ON t.trip_id = s.trip_id JOIN users u ON u.user_id = t.created_by
            ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY s.start_date DESC`, params);
});
on("POST", "/api/trips", (p, b) => tx(() => {
  const tripId = run(`INSERT INTO trips (title, description, created_by, start_date, end_date, budget) VALUES (?, ?, ?, ?, ?, ?)`,
    [b.title, b.description || null, b.created_by, b.start_date, b.end_date, b.budget || 0]).insertId;
  run(`INSERT INTO trip_members (trip_id, user_id, invited_by, invite_status, responded_at) VALUES (?, ?, NULL, 'accepted', NOW())`, [tripId, b.created_by]);
  (b.destinations || []).forEach((d, i) => run(
    `INSERT INTO trip_destinations (trip_id, destination_id, visit_order, arrival_date, departure_date) VALUES (?, ?, ?, ?, ?)`,
    [tripId, d.destination_id, i + 1, d.arrival_date, d.departure_date]));
  return { trip_id: tripId };
}));
on("PUT", "/api/trips/:id", (p, b) => { run("UPDATE trips SET title = ?, budget = ?, status = ? WHERE trip_id = ?", [b.title, b.budget, b.status, p.id]); return { ok: true }; });
on("DELETE", "/api/trips/:id", (p) => { run("DELETE FROM trips WHERE trip_id = ?", [p.id]); return { ok: true }; });
on("GET", "/api/trips/:id", (p) => {
  const id = p.id;
  const [trip] = q(`SELECT s.*, t.description, t.created_by, u.full_name AS organizer FROM v_trip_summary s
                      JOIN trips t ON t.trip_id = s.trip_id JOIN users u ON u.user_id = t.created_by WHERE s.trip_id = ?`, [id]);
  if (!trip) throw new Error("Trip not found");
  const expenses = q(`SELECT e.*, u.full_name AS paid_by_name FROM expenses e JOIN users u ON u.user_id = e.paid_by
                       WHERE e.trip_id = ? ORDER BY e.expense_date, e.expense_id`, [id]);
  const shares = q(`SELECT es.expense_id, u.full_name, es.share_amount FROM expense_shares es
                      JOIN expenses e ON e.expense_id = es.expense_id JOIN users u ON u.user_id = es.user_id WHERE e.trip_id = ?`, [id]);
  for (const e of expenses) e.shares = shares.filter((s) => s.expense_id === e.expense_id);
  return {
    trip, expenses,
    stops: q(`SELECT td.*, d.name, d.state FROM trip_destinations td JOIN destinations d ON d.destination_id = td.destination_id
               WHERE td.trip_id = ? ORDER BY td.visit_order`, [id]),
    members: q(`SELECT tm.*, u.full_name, inv.full_name AS invited_by_name FROM trip_members tm
                  JOIN users u ON u.user_id = tm.user_id LEFT JOIN users inv ON inv.user_id = tm.invited_by
                 WHERE tm.trip_id = ? ORDER BY tm.invite_status, u.full_name`, [id]),
    activities: q(`SELECT a.*, d.name AS place FROM activities a JOIN destinations d ON d.destination_id = a.destination_id
                    WHERE a.trip_id = ? ORDER BY a.activity_date, a.start_time`, [id]),
    bookings: q(`SELECT b.*, d.name AS place, u.full_name AS booked_by_name FROM bookings b JOIN users u ON u.user_id = b.booked_by
                   LEFT JOIN destinations d ON d.destination_id = b.destination_id WHERE b.trip_id = ? ORDER BY b.start_time`, [id]),
    balances: q(`SELECT * FROM v_member_balances WHERE trip_id = ? ORDER BY net_balance DESC`, [id]),
    settlements: q(`SELECT s.*, f.full_name AS from_name, t.full_name AS to_name FROM settlements s
                      JOIN users f ON f.user_id = s.from_user JOIN users t ON t.user_id = s.to_user WHERE s.trip_id = ? ORDER BY s.paid_on`, [id]),
  };
});

on("POST", "/api/trips/:id/members", (p, b) => { run(
  `INSERT INTO trip_members (trip_id, user_id, invited_by, invite_status) VALUES (?, ?, ?, 'pending')`, [p.id, b.user_id, b.invited_by]); return { ok: true }; });
on("PUT", "/api/trips/:id/members/:userId", (p, b) => {
  if (b.invite_status) run(`UPDATE trip_members SET invite_status = ?, responded_at = NOW() WHERE trip_id = ? AND user_id = ?`, [b.invite_status, p.id, p.userId]);
  if (b.rating) run(`UPDATE trip_members SET rating = ?, review = ? WHERE trip_id = ? AND user_id = ?`, [b.rating, b.review || null, p.id, p.userId]);
  return { ok: true };
});
on("POST", "/api/trips/:id/activities", (p, b) => { run(
  `INSERT INTO activities (trip_id, destination_id, activity_date, start_time, title, category, est_cost) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  [p.id, b.destination_id, b.activity_date, b.start_time || null, b.title, b.category, b.est_cost || 0]); return { ok: true }; });
on("DELETE", "/api/activities/:id", (p) => { run("DELETE FROM activities WHERE activity_id = ?", [p.id]); return { ok: true }; });
on("POST", "/api/trips/:id/bookings", (p, b) => {
  const hotel = b.booking_type === "hotel";
  run(`INSERT INTO bookings (trip_id, booking_type, provider, reference_no, destination_id, from_place, to_place,
                             start_time, end_time, units, cost, status, booked_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.id, b.booking_type, b.provider, b.reference_no, hotel ? b.destination_id : null, hotel ? null : b.from_place,
     hotel ? null : b.to_place, b.start_time, b.end_time, b.units || 1, b.cost, b.status || "pending", b.booked_by]);
  return { ok: true };
});
on("PUT", "/api/bookings/:id", (p, b) => { run("UPDATE bookings SET status = ? WHERE booking_id = ?", [b.status, p.id]); return { ok: true }; });

on("POST", "/api/trips/:id/expenses", (p, b) => {
  const split = b.split_between || [];
  if (!split.length) throw new Error("Choose at least one member to split with");
  const total = Math.round(Number(b.amount) * 100);
  const base = Math.floor(total / split.length);
  let extra = total - base * split.length;
  return tx(() => {   // TRANSACTION: expense + all shares, or nothing
    const ok = new Set(q(`SELECT user_id FROM trip_members WHERE trip_id = ? AND invite_status = 'accepted'`, [p.id]).map((m) => Number(m.user_id)));
    if (!split.every((u) => ok.has(Number(u)))) throw new Error("Expenses can only be split between accepted trip members");
    const id = run(`INSERT INTO expenses (trip_id, paid_by, booking_id, category, description, amount, expense_date) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [p.id, b.paid_by, b.booking_id || null, b.category, b.description, b.amount, b.expense_date]).insertId;
    for (const uid of split) run("INSERT INTO expense_shares (expense_id, user_id, share_amount) VALUES (?, ?, ?)",
      [id, uid, (base + (extra-- > 0 ? 1 : 0)) / 100]);
    return { expense_id: id };
  });
});
on("DELETE", "/api/expenses/:id", (p) => { run("DELETE FROM expenses WHERE expense_id = ?", [p.id]); return { ok: true }; });
on("POST", "/api/trips/:id/settlements", (p, b) => {
  if (String(b.from_user) === String(b.to_user)) throw new Error("A member cannot pay themselves");
  run(`INSERT INTO settlements (trip_id, from_user, to_user, amount, method, paid_on) VALUES (?, ?, ?, ?, ?, ?)`,
    [p.id, b.from_user, b.to_user, b.amount, b.method, b.paid_on]);
  return { ok: true };
});

on("GET", "/api/reports", () => ({
  totals: q(`SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM trips) AS trips,
                    (SELECT COUNT(*) FROM destinations) AS destinations,
                    (SELECT COALESCE(SUM(amount), 0) FROM expenses) AS total_spent,
                    (SELECT COUNT(*) FROM trip_members WHERE invite_status = 'pending') AS pending_invites`)[0],
  byCategory: q(`SELECT category, SUM(amount) AS spent, COUNT(*) AS expenses FROM expenses GROUP BY category ORDER BY spent DESC`),
  topPayers: q(`SELECT u.full_name, SUM(e.amount) AS paid FROM expenses e JOIN users u ON u.user_id = e.paid_by
                 GROUP BY u.user_id, u.full_name ORDER BY paid DESC LIMIT 5`),
  pending: q(`SELECT trip, full_name, net_balance FROM v_member_balances WHERE net_balance <> 0 ORDER BY trip_id, net_balance`),
  ratings: q(`SELECT t.title, ROUND(AVG(tm.rating), 1) AS avg_rating, COUNT(tm.rating) AS reviews FROM trips t
                JOIN trip_members tm ON tm.trip_id = t.trip_id WHERE tm.rating IS NOT NULL
               GROUP BY t.trip_id, t.title ORDER BY avg_rating DESC`),
  popular: q(`SELECT d.name, d.state, COUNT(*) AS trips FROM trip_destinations td JOIN destinations d ON d.destination_id = td.destination_id
               GROUP BY d.destination_id, d.name, d.state HAVING COUNT(*) >= 1 ORDER BY trips DESC, d.name LIMIT 5`),
}));

// ---------- answer fetch("/api/...") from the routes above ----------
const realFetch = window.fetch.bind(window);
window.fetch = async (url, opts = {}) => {
  const u = new URL(url, location.href);
  if (!u.pathname.includes("/api/")) return realFetch(url, opts);
  await dbReady;
  const path = u.pathname.slice(u.pathname.indexOf("/api/"));
  const method = (opts.method || "GET").toUpperCase();
  const body = opts.body ? JSON.parse(opts.body) : {};
  const reply = (status, data) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
  for (const r of routes) {
    const m = r.method === method && path.match(r.re);
    if (!m) continue;
    try {
      const data = r.fn(m.groups || {}, body, u.searchParams);
      if (method !== "GET") save();
      return reply(200, data);
    } catch (e) {
      const msg = String(e.message || e).replace(/^Error: /, "");
      return reply(msg === "Trip not found" ? 404 : 400, { error: friendly(msg) });
    }
  }
  return reply(404, { error: "Unknown route " + path });
};

// make SQLite's messages read like the MySQL ones
function friendly(msg) {
  if (/FOREIGN KEY/i.test(msg)) return "Cannot do this: it would break a foreign key (the row is used elsewhere or refers to something missing).";
  if (/UNIQUE/i.test(msg)) return "Duplicate value: " + msg.replace(/.*UNIQUE constraint failed: /, "") + " must be unique.";
  if (/CHECK constraint failed: (\w+)/i.test(msg)) return "Check constraint failed: " + msg.match(/CHECK constraint failed: (\w+)/i)[1];
  return msg;
}
