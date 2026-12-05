// Tripster web app: Node.js + Express + MySQL
// Every page of the UI talks to these API routes, and every route runs
// real SQL on the `tripster` MySQL database (no hard-coded data).

const path = require("path");
const express = require("express");
const mysql = require("mysql2/promise");
const config = require("./config");

const pool = mysql.createPool({
  host: config.host,
  port: config.port,
  user: config.user,
  password: config.password,
  database: config.database,
  dateStrings: true,          // return DATE columns as 'YYYY-MM-DD'
  decimalNumbers: true,       // return DECIMAL as numbers
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// small helper: run a query and return the rows
const q = async (sql, params = []) => (await pool.query(sql, params))[0];

// wrap async routes so MySQL errors (e.g. a CHECK constraint) go back as JSON
const route = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err.message);
    res.status(400).json({ error: err.sqlMessage || err.message });
  });

/* ============================ USERS ============================ */

app.get("/api/users", route(async (req, res) => {
  const s = `%${req.query.search || ""}%`;
  res.json(await q(
    `SELECT user_id, full_name, email, phone, home_city, date_of_birth, bio,
            (SELECT COUNT(*) FROM trip_members tm
              WHERE tm.user_id = u.user_id AND tm.invite_status = 'accepted') AS trips
       FROM users u
      WHERE full_name LIKE ? OR email LIKE ? OR home_city LIKE ?
      ORDER BY full_name`, [s, s, s]));
}));

app.post("/api/users", route(async (req, res) => {
  const { full_name, email, phone, home_city, date_of_birth, bio } = req.body;
  const r = await q(
    `INSERT INTO users (full_name, email, phone, home_city, date_of_birth, bio)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [full_name, email, phone || null, home_city || null, date_of_birth || null, bio || null]);
  res.json({ user_id: r.insertId });
}));

app.put("/api/users/:id", route(async (req, res) => {
  const { full_name, email, phone, home_city, bio } = req.body;
  await q(
    `UPDATE users SET full_name = ?, email = ?, phone = ?, home_city = ?, bio = ?
      WHERE user_id = ?`,
    [full_name, email, phone || null, home_city || null, bio || null, req.params.id]);
  res.json({ ok: true });
}));

app.delete("/api/users/:id", route(async (req, res) => {
  // fails (foreign key) if the user is part of any trip: that is intended
  await q("DELETE FROM users WHERE user_id = ?", [req.params.id]);
  res.json({ ok: true });
}));

// travel history of one user
app.get("/api/users/:id/history", route(async (req, res) => {
  res.json(await q(
    `SELECT t.trip_id, t.title, t.start_date, t.end_date, t.status, tm.rating, tm.review,
            GROUP_CONCAT(d.name ORDER BY td.visit_order SEPARATOR ' → ') AS route
       FROM trip_members tm
       JOIN trips t ON t.trip_id = tm.trip_id
       LEFT JOIN trip_destinations td ON td.trip_id = t.trip_id
       LEFT JOIN destinations d ON d.destination_id = td.destination_id
      WHERE tm.user_id = ? AND tm.invite_status = 'accepted'
      GROUP BY t.trip_id, t.title, t.start_date, t.end_date, t.status, tm.rating, tm.review
      ORDER BY t.start_date DESC`, [req.params.id]));
}));

/* ========================= DESTINATIONS ========================= */

app.get("/api/destinations", route(async (req, res) => {
  res.json(await q(
    `SELECT d.*, COUNT(td.trip_id) AS trips
       FROM destinations d
       LEFT JOIN trip_destinations td ON td.destination_id = d.destination_id
      GROUP BY d.destination_id
      ORDER BY d.name`));
}));

app.post("/api/destinations", route(async (req, res) => {
  const { name, state, country, category } = req.body;
  const r = await q(
    "INSERT INTO destinations (name, state, country, category) VALUES (?, ?, ?, ?)",
    [name, state, country || "India", category]);
  res.json({ destination_id: r.insertId });
}));

/* ============================ TRIPS ============================ */

app.get("/api/trips", route(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.status) { where.push("s.status = ?"); params.push(req.query.status); }
  if (req.query.search) { where.push("s.title LIKE ?"); params.push(`%${req.query.search}%`); }
  res.json(await q(
    `SELECT s.*, u.full_name AS organizer
       FROM v_trip_summary s
       JOIN trips t ON t.trip_id = s.trip_id
       JOIN users u ON u.user_id = t.created_by
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY s.start_date DESC`, params));
}));

// Create a trip: the trip, its organizer membership and its stops are
// saved in ONE transaction, so a half-created trip can never exist.
app.post("/api/trips", route(async (req, res) => {
  const { title, description, created_by, start_date, end_date, budget, destinations = [] } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(
      `INSERT INTO trips (title, description, created_by, start_date, end_date, budget)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, description || null, created_by, start_date, end_date, budget || 0]);
    const tripId = r.insertId;
    await conn.query(
      `INSERT INTO trip_members (trip_id, user_id, invited_by, invite_status, responded_at)
       VALUES (?, ?, NULL, 'accepted', NOW())`, [tripId, created_by]);
    for (let i = 0; i < destinations.length; i++) {
      const d = destinations[i];
      await conn.query(
        `INSERT INTO trip_destinations (trip_id, destination_id, visit_order, arrival_date, departure_date)
         VALUES (?, ?, ?, ?, ?)`,
        [tripId, d.destination_id, i + 1, d.arrival_date, d.departure_date]);
    }
    await conn.commit();
    res.json({ trip_id: tripId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}));

app.put("/api/trips/:id", route(async (req, res) => {
  const { title, budget, status } = req.body;
  await q("UPDATE trips SET title = ?, budget = ?, status = ? WHERE trip_id = ?",
    [title, budget, status, req.params.id]);
  res.json({ ok: true });
}));

app.delete("/api/trips/:id", route(async (req, res) => {
  // ON DELETE CASCADE removes stops, members, activities, bookings, expenses...
  await q("DELETE FROM trips WHERE trip_id = ?", [req.params.id]);
  res.json({ ok: true });
}));

// Everything about one trip, for the trip detail page
app.get("/api/trips/:id", route(async (req, res) => {
  const id = req.params.id;
  const [trip] = await q(
    `SELECT s.*, t.description, t.created_by, u.full_name AS organizer
       FROM v_trip_summary s
       JOIN trips t ON t.trip_id = s.trip_id
       JOIN users u ON u.user_id = t.created_by
      WHERE s.trip_id = ?`, [id]);
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  const [stops, members, activities, bookings, expenses, shares, balances, settlements] =
    await Promise.all([
      q(`SELECT td.*, d.name, d.state FROM trip_destinations td
           JOIN destinations d ON d.destination_id = td.destination_id
          WHERE td.trip_id = ? ORDER BY td.visit_order`, [id]),
      q(`SELECT tm.*, u.full_name, inv.full_name AS invited_by_name
           FROM trip_members tm
           JOIN users u ON u.user_id = tm.user_id
           LEFT JOIN users inv ON inv.user_id = tm.invited_by
          WHERE tm.trip_id = ? ORDER BY tm.invite_status, u.full_name`, [id]),
      q(`SELECT a.*, d.name AS place FROM activities a
           JOIN destinations d ON d.destination_id = a.destination_id
          WHERE a.trip_id = ? ORDER BY a.activity_date, a.start_time`, [id]),
      q(`SELECT b.*, d.name AS place, u.full_name AS booked_by_name
           FROM bookings b
           JOIN users u ON u.user_id = b.booked_by
           LEFT JOIN destinations d ON d.destination_id = b.destination_id
          WHERE b.trip_id = ? ORDER BY b.start_time`, [id]),
      q(`SELECT e.*, u.full_name AS paid_by_name FROM expenses e
           JOIN users u ON u.user_id = e.paid_by
          WHERE e.trip_id = ? ORDER BY e.expense_date, e.expense_id`, [id]),
      q(`SELECT es.expense_id, u.full_name, es.share_amount
           FROM expense_shares es
           JOIN expenses e ON e.expense_id = es.expense_id
           JOIN users u ON u.user_id = es.user_id
          WHERE e.trip_id = ?`, [id]),
      q(`SELECT * FROM v_member_balances WHERE trip_id = ? ORDER BY net_balance DESC`, [id]),
      q(`SELECT s.*, f.full_name AS from_name, t.full_name AS to_name
           FROM settlements s
           JOIN users f ON f.user_id = s.from_user
           JOIN users t ON t.user_id = s.to_user
          WHERE s.trip_id = ? ORDER BY s.paid_on`, [id]),
    ]);

  for (const e of expenses) e.shares = shares.filter((s) => s.expense_id === e.expense_id);
  res.json({ trip, stops, members, activities, bookings, expenses, balances, settlements });
}));

/* ==================== MEMBERS / INVITATIONS ==================== */

app.post("/api/trips/:id/members", route(async (req, res) => {
  const { user_id, invited_by } = req.body;
  await q(
    `INSERT INTO trip_members (trip_id, user_id, invited_by, invite_status)
     VALUES (?, ?, ?, 'pending')`, [req.params.id, user_id, invited_by]);
  res.json({ ok: true });
}));

// accept / decline an invitation, or leave a review
app.put("/api/trips/:id/members/:userId", route(async (req, res) => {
  const { invite_status, rating, review } = req.body;
  if (invite_status) {
    await q(
      `UPDATE trip_members SET invite_status = ?, responded_at = NOW()
        WHERE trip_id = ? AND user_id = ?`, [invite_status, req.params.id, req.params.userId]);
  }
  if (rating) {
    await q(
      `UPDATE trip_members SET rating = ?, review = ?
        WHERE trip_id = ? AND user_id = ?`, [rating, review || null, req.params.id, req.params.userId]);
  }
  res.json({ ok: true });
}));

app.delete("/api/trips/:id/members/:userId", route(async (req, res) => {
  await q("DELETE FROM trip_members WHERE trip_id = ? AND user_id = ?",
    [req.params.id, req.params.userId]);
  res.json({ ok: true });
}));

/* ================= ITINERARY, BOOKINGS ================= */

app.post("/api/trips/:id/activities", route(async (req, res) => {
  const { destination_id, activity_date, start_time, title, category, est_cost } = req.body;
  await q(
    `INSERT INTO activities (trip_id, destination_id, activity_date, start_time, title, category, est_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.params.id, destination_id, activity_date, start_time || null, title, category, est_cost || 0]);
  res.json({ ok: true });
}));

app.delete("/api/activities/:id", route(async (req, res) => {
  await q("DELETE FROM activities WHERE activity_id = ?", [req.params.id]);
  res.json({ ok: true });
}));

app.post("/api/trips/:id/bookings", route(async (req, res) => {
  const b = req.body;
  const isHotel = b.booking_type === "hotel";
  await q(
    `INSERT INTO bookings (trip_id, booking_type, provider, reference_no, destination_id,
                           from_place, to_place, start_time, end_time, units, cost, status, booked_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.params.id, b.booking_type, b.provider, b.reference_no,
     isHotel ? b.destination_id : null, isHotel ? null : b.from_place, isHotel ? null : b.to_place,
     b.start_time, b.end_time, b.units || 1, b.cost, b.status || "pending", b.booked_by]);
  res.json({ ok: true });
}));

app.put("/api/bookings/:id", route(async (req, res) => {
  await q("UPDATE bookings SET status = ? WHERE booking_id = ?", [req.body.status, req.params.id]);
  res.json({ ok: true });
}));

/* ================ EXPENSES, SPLITS, SETTLEMENTS ================ */

// Add an expense and split it equally between the chosen members.
// TRANSACTION: the expense and all its shares are saved together or not at all.
app.post("/api/trips/:id/expenses", route(async (req, res) => {
  const { paid_by, category, description, amount, expense_date, booking_id, split_between } = req.body;
  if (!Array.isArray(split_between) || split_between.length === 0)
    return res.status(400).json({ error: "Choose at least one member to split with" });

  // equal split in paise so the shares always add up to the exact amount
  const totalPaise = Math.round(Number(amount) * 100);
  const base = Math.floor(totalPaise / split_between.length);
  let extra = totalPaise - base * split_between.length;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // only people who accepted the trip can share its expenses
    const [members] = await conn.query(
      `SELECT user_id FROM trip_members WHERE trip_id = ? AND invite_status = 'accepted'`,
      [req.params.id]);
    const ok = new Set(members.map((m) => Number(m.user_id)));
    if (!split_between.every((u) => ok.has(Number(u))))
      throw new Error("Expenses can only be split between accepted trip members");
    const [r] = await conn.query(
      `INSERT INTO expenses (trip_id, paid_by, booking_id, category, description, amount, expense_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.params.id, paid_by, booking_id || null, category, description, amount, expense_date]);
    for (const uid of split_between) {
      const share = (base + (extra-- > 0 ? 1 : 0)) / 100;
      await conn.query(
        "INSERT INTO expense_shares (expense_id, user_id, share_amount) VALUES (?, ?, ?)",
        [r.insertId, uid, share]);
    }
    await conn.commit();
    res.json({ expense_id: r.insertId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}));

app.delete("/api/expenses/:id", route(async (req, res) => {
  await q("DELETE FROM expenses WHERE expense_id = ?", [req.params.id]); // shares cascade
  res.json({ ok: true });
}));

app.post("/api/trips/:id/settlements", route(async (req, res) => {
  const { from_user, to_user, amount, method, paid_on } = req.body;
  if (String(from_user) === String(to_user))
    return res.status(400).json({ error: "A member cannot pay themselves" });
  await q(
    `INSERT INTO settlements (trip_id, from_user, to_user, amount, method, paid_on)
     VALUES (?, ?, ?, ?, ?, ?)`, [req.params.id, from_user, to_user, amount, method, paid_on]);
  res.json({ ok: true });
}));

/* ============================ REPORTS ============================ */

app.get("/api/reports", route(async (req, res) => {
  const [totals] = await q(
    `SELECT (SELECT COUNT(*) FROM users) AS users,
            (SELECT COUNT(*) FROM trips) AS trips,
            (SELECT COUNT(*) FROM destinations) AS destinations,
            (SELECT COALESCE(SUM(amount), 0) FROM expenses) AS total_spent,
            (SELECT COUNT(*) FROM trip_members WHERE invite_status = 'pending') AS pending_invites`);
  const [byCategory, topPayers, pending, ratings, popular] = await Promise.all([
    q(`SELECT category, SUM(amount) AS spent, COUNT(*) AS expenses
         FROM expenses GROUP BY category ORDER BY spent DESC`),
    q(`SELECT u.full_name, SUM(e.amount) AS paid
         FROM expenses e JOIN users u ON u.user_id = e.paid_by
        GROUP BY u.user_id, u.full_name ORDER BY paid DESC LIMIT 5`),
    q(`SELECT trip, full_name, net_balance FROM v_member_balances
        WHERE net_balance <> 0 ORDER BY trip_id, net_balance`),
    q(`SELECT t.title, ROUND(AVG(tm.rating), 1) AS avg_rating, COUNT(tm.rating) AS reviews
         FROM trips t JOIN trip_members tm ON tm.trip_id = t.trip_id
        WHERE tm.rating IS NOT NULL
        GROUP BY t.trip_id, t.title ORDER BY avg_rating DESC`),
    q(`SELECT d.name, d.state, COUNT(*) AS trips
         FROM trip_destinations td JOIN destinations d ON d.destination_id = td.destination_id
        GROUP BY d.destination_id, d.name, d.state
        HAVING COUNT(*) >= 1 ORDER BY trips DESC, d.name LIMIT 5`),
  ]);
  res.json({ totals, byCategory, topPayers, pending, ratings, popular });
}));

app.listen(config.appPort, () => {
  console.log(`Tripster running at http://localhost:${config.appPort}`);
});
