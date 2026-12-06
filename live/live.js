// Tripster live demo: Overview, SQL Lab and Schema pages
// (the other pages come from app/public/app.js, unchanged)

/* ---------- start on Overview, and load the extra pages ---------- */
const appShow = show;
let firstShow = true;
show = function (view) {
  if (firstShow && view === "dashboard") view = "overview";
  firstShow = false;
  appShow(view);
  if (view === "overview") loadOverview();
  if (view === "sqllab") loadSqlLab();
  if (view === "schema") loadSchema();
  window.scrollTo(0, 0);
};

document.getElementById("resetDemo").onclick = () => {
  if (confirm("Put the original sample data back? Your changes in this browser will be lost.")) resetDemo();
};

dbReady.then(() => document.getElementById("loading").remove()).catch((e) => {
  const l = document.getElementById("loading");
  l.className = "loading err";
  l.textContent = "Could not load the database: " + e.message;
});

/* ---------------- OVERVIEW ---------------- */
async function loadOverview() {
  await dbReady;
  const c = q(`SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%') AS tables,
                      (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM trips) AS trips,
                      (SELECT COUNT(*) FROM expenses) AS expenses,
                      (SELECT COALESCE(SUM(amount),0) FROM expenses) AS spent`)[0];
  $("#ovStats").innerHTML = [["Tables", c.tables], ["Users", c.users], ["Trips", c.trips], ["Expenses", c.expenses],
    ["Total spent", rupee(c.spent)], ["SQL queries", 25]].map(([k, v]) => `<div class="card">${k}<b>${v}</b></div>`).join("");
}

/* ---------------- SQL LAB ---------------- */
let queries = null;

async function loadSqlLab() {
  if (queries) return;
  const text = await fetch("sql/03_queries.sql").then((r) => r.text());
  // split the file into one block per "-- Qn." heading (plus the transaction part)
  const parts = text.split(/\n(?=-- Q\d+[a-d]?\.|-- =+ I\.)/).slice(1);
  queries = parts.map((p) => {
    const title = p.match(/^-- (.*)/)[1].replace(/=+/g, "").trim();
    const sql = p.replace(/^-- =+ [A-H]\..*$/gm, "").replace(/\n-- =+ [A-Z]\.[^\n]*\n?/g, "\n").trim();
    return { title, sql };
  });
  $("#querySelect").innerHTML = queries.map((x, i) => `<option value="${i}">${esc(x.title)}</option>`).join("");
  $("#querySelect").onchange = () => { $("#sqlBox").value = queries[$("#querySelect").value].sql; };
  $("#runQuery").onclick = runLab;
  $("#sqlBox").onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") runLab(); };
  $("#querySelect").onchange();
}

async function runLab() {
  await dbReady;
  const sql = $("#sqlBox").value;
  const t0 = performance.now();
  try {
    const before = db.getRowsModified();
    const res = execSQL(sql);
    const ms = (performance.now() - t0).toFixed(1);
    const changed = db.getRowsModified();
    let html = `<div class="box"><p class="ok">✓ Ran in ${ms} ms${res.length ? "" : ` · ${changed} row(s) affected`}</p></div>`;
    for (const r of res) {
      const rows = r.values.map((v) => Object.fromEntries(r.columns.map((c, i) => [c, v[i]])));
      html += `<div class="box"><p class="result-title">${rows.length} row(s)</p>${table(rows, r.columns.map((c) => ({ label: c, key: c })))}</div>`;
    }
    $("#queryResult").innerHTML = html;
  } catch (e) {
    $("#queryResult").innerHTML = `<div class="box"><p class="bad">✗ ${esc(friendly(e.message))}</p></div>`;
  }
}

/* ---------------- SCHEMA & ER ---------------- */
let schemaDone = false;

async function loadSchema() {
  await dbReady;
  const tables = q(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name <> '_vars' ORDER BY rowid`);
  $("#tableCards").innerHTML = tables.map(({ name }) => {
    const cols = q(`PRAGMA table_info(${name})`);
    const fks = q(`PRAGMA foreign_key_list(${name})`);
    const fkOf = (col) => fks.filter((f) => f.from === col).map((f) => `${f.table}.${f.to}`).join(", ");
    const count = q(`SELECT COUNT(*) AS n FROM ${name}`)[0].n;
    const rows = cols.map((c) => ({
      col: c.name, type: c.type.replace(/ CHECK.*/, ""),
      key: [c.pk ? '<span class="pk">PK</span>' : "", fkOf(c.name) ? `<span class="fk">FK → ${esc(fkOf(c.name))}</span>` : ""].join(" "),
      nn: c.notnull || c.pk ? "✓" : "",
    }));
    return `<div class="box tcard"><h3><span>${name}</span><span class="muted">${count} rows</span></h3>${table(rows, [
      { label: "Column", key: "col" }, { label: "Type", key: "type" },
      { label: "Key", html: (r) => r.key }, { label: "Not null", key: "nn" }])}</div>`;
  }).join("");

  if (schemaDone) return;
  schemaDone = true;
  try {
    const readme = await fetch("README.md").then((r) => r.text());
    const code = readme.match(/```mermaid\n([\s\S]*?)```/)[1];
    const mermaid = (await import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs")).default;
    mermaid.initialize({ startOnLoad: false, theme: "default" });
    const { svg } = await mermaid.render("erSvg", code);
    $("#erDiagram").innerHTML = svg;
  } catch (e) {
    $("#erDiagram").innerHTML = `<p class="muted">The ER diagram needs an internet connection. It is also in the README on GitHub.</p>`;
  }
}
