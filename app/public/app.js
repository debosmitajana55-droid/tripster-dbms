// Tripster frontend: plain JavaScript. Every list comes from the API,
// and the API reads it from MySQL.

const $ = (sel) => document.querySelector(sel);
const rupee = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const badge = (s) => `<span class="badge ${esc(s)}">${esc(s)}</span>`;

let users = [];
let destinations = [];

/* ---------------- API helper + toast ---------------- */
async function api(url, method = "GET", body) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) { toast(data.error || "Something went wrong", true); throw new Error(data.error); }
  return data;
}
function toast(msg, isErr = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "show" + (isErr ? " err" : "");
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.className = ""), 3500);
}
const formData = (form) => Object.fromEntries(new FormData(form));

// build an HTML table from rows + column definitions
function table(rows, cols, rowAttr = () => "") {
  if (!rows.length) return `<p class="muted">Nothing here yet.</p>`;
  return `<table><thead><tr>${cols.map((c) => `<th class="${c.num ? "num" : ""}">${c.label}</th>`).join("")}</tr></thead>
  <tbody>${rows.map((r) => `<tr ${rowAttr(r)}>${cols.map((c) =>
    `<td class="${c.num ? "num" : ""}">${c.html ? c.html(r) : esc(r[c.key])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

/* ---------------- navigation ---------------- */
function show(view) {
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== view));
  document.querySelectorAll("nav button").forEach((b) =>
    b.classList.toggle("active", b.dataset.view === view || (view === "tripDetail" && b.dataset.view === "trips")));
  if (view === "dashboard") loadDashboard();
  if (view === "trips") loadTrips();
  if (view === "users") loadUsers();
  if (view === "destinations") loadDestinations();
}
document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => show(b.dataset.view)));

async function refreshLookups() {
  users = await api("/api/users");
  destinations = await api("/api/destinations");
  document.querySelectorAll(".userSelect").forEach((s) =>
    (s.innerHTML = users.map((u) => `<option value="${u.user_id}">${esc(u.full_name)}</option>`).join("")));
}

/* ---------------- DASHBOARD ---------------- */
async function loadDashboard() {
  const r = await api("/api/reports");
  const t = r.totals;
  $("#totals").innerHTML = [
    ["Users", t.users], ["Trips", t.trips], ["Destinations", t.destinations],
    ["Total spent", rupee(t.total_spent)], ["Pending invites", t.pending_invites],
  ].map(([k, v]) => `<div class="card">${k}<b>${v}</b></div>`).join("");
  $("#rCategory").innerHTML = table(r.byCategory, [
    { label: "Category", key: "category" }, { label: "Expenses", key: "expenses", num: 1 },
    { label: "Spent", num: 1, html: (x) => rupee(x.spent) }]);
  $("#rPayers").innerHTML = table(r.topPayers, [
    { label: "Member", key: "full_name" }, { label: "Paid", num: 1, html: (x) => rupee(x.paid) }]);
  $("#rPending").innerHTML = table(r.pending, [
    { label: "Trip", key: "trip" }, { label: "Member", key: "full_name" },
    { label: "Balance", num: 1, html: balanceCell }]);
  $("#rRatings").innerHTML = table(r.ratings, [
    { label: "Trip", key: "title" }, { label: "Avg ★", key: "avg_rating", num: 1 },
    { label: "Reviews", key: "reviews", num: 1 }]);
  $("#rPopular").innerHTML = table(r.popular, [
    { label: "Destination", key: "name" }, { label: "State", key: "state" },
    { label: "Trips", key: "trips", num: 1 }]);
}
const balanceCell = (x) => x.net_balance > 0
  ? `<span class="pos">gets ${rupee(x.net_balance)}</span>`
  : x.net_balance < 0 ? `<span class="neg">owes ${rupee(-x.net_balance)}</span>` : "settled";

/* ---------------- TRIPS LIST ---------------- */
async function loadTrips() {
  const params = new URLSearchParams({ search: $("#tripSearch").value, status: $("#tripStatus").value });
  const trips = await api("/api/trips?" + params);
  $("#tripList").innerHTML = `<div class="box">${table(trips, [
    { label: "Trip", html: (t) => `<b>${esc(t.title)}</b>` },
    { label: "Organizer", key: "organizer" },
    { label: "Dates", html: (t) => `${t.start_date} → ${t.end_date}` },
    { label: "Status", html: (t) => badge(t.status) },
    { label: "Stops", key: "destinations", num: 1 },
    { label: "Members", key: "members", num: 1 },
    { label: "Spent / Budget", num: 1, html: (t) => `${rupee(t.total_spent)} / ${rupee(t.budget)}` },
  ], (t) => `class="click" data-trip="${t.trip_id}"`)}</div>`;
  document.querySelectorAll("[data-trip]").forEach((tr) => (tr.onclick = () => openTrip(tr.dataset.trip)));
}
$("#tripSearch").oninput = loadTrips;
$("#tripStatus").onchange = loadTrips;

function addStopRow() {
  const row = document.createElement("div");
  row.className = "stop-row";
  row.innerHTML = `<select class="stopDest">${destinations.map((d) =>
      `<option value="${d.destination_id}">${esc(d.name)}, ${esc(d.state)}</option>`).join("")}</select>
    <input type="date" class="stopArr" title="Arrival" required />
    <input type="date" class="stopDep" title="Departure" required />
    <button type="button" class="ghost small">✕</button>`;
  row.querySelector("button").onclick = () => row.remove();
  $("#stopRows").appendChild(row);
}
$("#addStop").onclick = addStopRow;

$("#tripForm").onsubmit = async (e) => {
  e.preventDefault();
  const body = formData(e.target);
  body.destinations = [...document.querySelectorAll(".stop-row")].map((r) => ({
    destination_id: r.querySelector(".stopDest").value,
    arrival_date: r.querySelector(".stopArr").value,
    departure_date: r.querySelector(".stopDep").value,
  }));
  const { trip_id } = await api("/api/trips", "POST", body);
  toast("Trip created");
  e.target.reset();
  $("#stopRows").innerHTML = "";
  openTrip(trip_id);
};

/* ---------------- TRIP DETAIL ---------------- */
let currentTrip = null;

async function openTrip(id) {
  const d = await api("/api/trips/" + id);
  currentTrip = d;
  const t = d.trip;
  const accepted = d.members.filter((m) => m.invite_status === "accepted");
  const memberOpts = accepted.map((m) => `<option value="${m.user_id}">${esc(m.full_name)}</option>`).join("");
  const stopOpts = d.stops.map((s) => `<option value="${s.destination_id}">${esc(s.name)}</option>`).join("");
  const notInTrip = users.filter((u) => !d.members.some((m) => m.user_id === u.user_id));

  $("#tripDetail").innerHTML = `
  <button class="ghost" id="backBtn">← All trips</button>
  <h2>${esc(t.title)} ${badge(t.status)}</h2>
  <p class="muted">${esc(t.description || "")} · organised by ${esc(t.organizer)} · ${t.start_date} → ${t.end_date} (${t.days} days)</p>

  <div class="cards">
    <div class="card">Budget<b>${rupee(t.budget)}</b></div>
    <div class="card">Total spent<b>${rupee(t.total_spent)}</b></div>
    <div class="card">Budget left<b>${rupee(t.budget_left)}</b></div>
    <div class="card">Members<b>${t.members}</b></div>
  </div>

  <div class="box"><h3>📍 Route</h3>
    ${table(d.stops, [{ label: "#", key: "visit_order" }, { label: "Destination", key: "name" },
      { label: "State", key: "state" }, { label: "Arrive", key: "arrival_date" }, { label: "Leave", key: "departure_date" }])}
  </div>

  <div class="box"><h3>👥 Members & invitations</h3>
    ${table(d.members, [
      { label: "Member", key: "full_name" },
      { label: "Status", html: (m) => badge(m.invite_status) },
      { label: "Invited by", html: (m) => esc(m.invited_by_name || "organizer") },
      { label: "Review", html: (m) => m.rating ? `${"★".repeat(m.rating)} ${esc(m.review || "")}` : "" },
      { label: "", html: (m) => m.invite_status === "pending"
          ? `<button class="small" data-resp="accepted" data-u="${m.user_id}">Accept</button>
             <button class="small danger" data-resp="declined" data-u="${m.user_id}">Decline</button>` : "" },
    ])}
    <form class="inline" id="inviteForm">
      <select name="user_id">${notInTrip.map((u) => `<option value="${u.user_id}">${esc(u.full_name)}</option>`).join("")}</select>
      <span class="muted">invited by</span><select name="invited_by">${memberOpts}</select>
      <button>Send invite</button>
    </form>
    <form class="inline" id="reviewForm">
      <select name="user_id">${memberOpts}</select>
      <select name="rating">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${n} ★</option>`).join("")}</select>
      <input name="review" placeholder="Review of the trip" />
      <button>Save review</button>
    </form>
  </div>

  <div class="box"><h3>🗓️ Itinerary</h3>
    ${table(d.activities, [
      { label: "Date", key: "activity_date" }, { label: "Time", html: (a) => esc((a.start_time || "").slice(0, 5)) },
      { label: "Place", key: "place" }, { label: "Activity", key: "title" }, { label: "Type", key: "category" },
      { label: "Est. cost", num: 1, html: (a) => rupee(a.est_cost) },
      { label: "", html: (a) => `<button class="small danger" data-delact="${a.activity_id}">✕</button>` }])}
    <form class="inline" id="actForm">
      <select name="destination_id">${stopOpts}</select>
      <input name="activity_date" type="date" required />
      <input name="start_time" type="time" />
      <input name="title" placeholder="Activity" required />
      <select name="category"><option>sightseeing</option><option>adventure</option><option>food</option>
        <option>leisure</option><option>shopping</option><option>other</option></select>
      <input name="est_cost" type="number" min="0" placeholder="Est. cost" />
      <button>Add</button>
    </form>
  </div>

  <div class="box"><h3>🏨 Bookings (hotels & transport)</h3>
    ${table(d.bookings, [
      { label: "Type", key: "booking_type" }, { label: "Provider", key: "provider" },
      { label: "Ref", key: "reference_no" },
      { label: "Place / route", html: (b) => esc(b.place || `${b.from_place} → ${b.to_place}`) },
      { label: "From", key: "start_time" }, { label: "Cost", num: 1, html: (b) => rupee(b.cost) },
      { label: "Status", html: (b) => badge(b.status) }, { label: "Booked by", key: "booked_by_name" },
      { label: "", html: (b) => b.status === "pending"
          ? `<button class="small" data-bk="${b.booking_id}" data-st="confirmed">Confirm</button>` : "" }])}
    <form class="inline" id="bookForm">
      <select name="booking_type" id="bkType"><option>hotel</option><option>flight</option>
        <option>train</option><option>bus</option><option>cab</option></select>
      <input name="provider" placeholder="Hotel / airline / operator" required />
      <input name="reference_no" placeholder="Booking ref" required />
      <select name="destination_id" class="hotelOnly">${stopOpts}</select>
      <input name="from_place" placeholder="From" class="transOnly" hidden />
      <input name="to_place" placeholder="To" class="transOnly" hidden />
      <input name="start_time" type="datetime-local" required />
      <input name="end_time" type="datetime-local" required />
      <input name="units" type="number" min="1" value="1" title="Rooms / seats" />
      <input name="cost" type="number" min="0" placeholder="Cost" required />
      <select name="booked_by">${memberOpts}</select>
      <button>Add booking</button>
    </form>
  </div>

  <div class="box"><h3>💸 Expenses & how they are split</h3>
    ${table(d.expenses, [
      { label: "Date", key: "expense_date" }, { label: "What", key: "description" },
      { label: "Type", key: "category" }, { label: "Paid by", key: "paid_by_name" },
      { label: "Amount", num: 1, html: (e) => rupee(e.amount) },
      { label: "Split", html: (e) => `<span class="split">${e.shares.map((s) =>
          `${esc(s.full_name.split(" ")[0])} ${rupee(s.share_amount)}`).join(", ")}</span>` },
      { label: "", html: (e) => `<button class="small danger" data-delexp="${e.expense_id}">✕</button>` }])}
    <form class="inline" id="expForm">
      <input name="description" placeholder="What was it for?" required />
      <input name="amount" type="number" min="1" step="0.01" placeholder="Amount" required />
      <select name="category"><option>food</option><option>stay</option><option>transport</option>
        <option>activity</option><option>shopping</option><option>other</option></select>
      <span class="muted">paid by</span><select name="paid_by">${memberOpts}</select>
      <input name="expense_date" type="date" required />
      <div class="inline"><span class="muted">split equally between:</span>
        ${accepted.map((m) => `<label><input type="checkbox" name="split" value="${m.user_id}" checked /> ${esc(m.full_name.split(" ")[0])}</label>`).join("")}
      </div>
      <button>Add expense</button>
    </form>
  </div>

  <div class="box"><h3>⚖️ Balances: who owes whom</h3>
    ${table(d.balances, [
      { label: "Member", key: "full_name" },
      { label: "Paid", num: 1, html: (b) => rupee(b.total_paid) },
      { label: "Share", num: 1, html: (b) => rupee(b.total_share) },
      { label: "Settled out", num: 1, html: (b) => rupee(b.settled_sent) },
      { label: "Settled in", num: 1, html: (b) => rupee(b.settled_received) },
      { label: "Balance", num: 1, html: balanceCell }])}
    <h3 style="margin-top:14px">Payments made</h3>
    ${table(d.settlements, [
      { label: "Date", key: "paid_on" }, { label: "From", key: "from_name" }, { label: "To", key: "to_name" },
      { label: "Amount", num: 1, html: (s) => rupee(s.amount) }, { label: "Method", key: "method" }])}
    <form class="inline" id="settleForm">
      <select name="from_user">${memberOpts}</select><span class="muted">paid</span>
      <select name="to_user">${memberOpts}</select>
      <input name="amount" type="number" min="1" step="0.01" placeholder="Amount" required />
      <select name="method"><option>UPI</option><option>cash</option><option>card</option><option>bank_transfer</option></select>
      <input name="paid_on" type="date" required />
      <button>Record payment</button>
    </form>
  </div>

  <div class="box"><h3>⚙️ Edit trip</h3>
    <form class="inline" id="editTrip">
      <input name="title" value="${esc(t.title)}" required />
      <input name="budget" type="number" min="0" value="${t.budget}" />
      <select name="status">${["planning", "ongoing", "completed", "cancelled"].map((s) =>
        `<option ${s === t.status ? "selected" : ""}>${s}</option>`).join("")}</select>
      <button>Save</button>
      <button type="button" class="danger" id="delTrip">Delete trip</button>
    </form>
  </div>`;

  show("tripDetail");
  wireTrip(t.trip_id);
}

function wireTrip(id) {
  const reload = (msg) => { toast(msg); openTrip(id); };
  $("#backBtn").onclick = () => show("trips");

  document.querySelectorAll("[data-resp]").forEach((b) => (b.onclick = async () => {
    await api(`/api/trips/${id}/members/${b.dataset.u}`, "PUT", { invite_status: b.dataset.resp });
    reload("Invitation " + b.dataset.resp);
  }));
  $("#inviteForm").onsubmit = async (e) => {
    e.preventDefault();
    await api(`/api/trips/${id}/members`, "POST", formData(e.target));
    reload("Invite sent");
  };
  $("#reviewForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = formData(e.target);
    await api(`/api/trips/${id}/members/${f.user_id}`, "PUT", f);
    reload("Review saved");
  };
  $("#actForm").onsubmit = async (e) => {
    e.preventDefault();
    await api(`/api/trips/${id}/activities`, "POST", formData(e.target));
    reload("Activity added");
  };
  document.querySelectorAll("[data-delact]").forEach((b) => (b.onclick = async () => {
    await api(`/api/activities/${b.dataset.delact}`, "DELETE");
    reload("Activity removed");
  }));

  const typeSel = $("#bkType");
  typeSel.onchange = () => {
    const hotel = typeSel.value === "hotel";
    document.querySelectorAll(".hotelOnly").forEach((x) => (x.hidden = !hotel));
    document.querySelectorAll(".transOnly").forEach((x) => { x.hidden = hotel; x.required = !hotel; });
  };
  $("#bookForm").onsubmit = async (e) => {
    e.preventDefault();
    await api(`/api/trips/${id}/bookings`, "POST", formData(e.target));
    reload("Booking added");
  };
  document.querySelectorAll("[data-bk]").forEach((b) => (b.onclick = async () => {
    await api(`/api/bookings/${b.dataset.bk}`, "PUT", { status: b.dataset.st });
    reload("Booking confirmed");
  }));

  $("#expForm").onsubmit = async (e) => {
    e.preventDefault();
    const body = formData(e.target);
    body.split_between = [...e.target.querySelectorAll("[name=split]:checked")].map((c) => Number(c.value));
    await api(`/api/trips/${id}/expenses`, "POST", body);
    reload("Expense added and split");
  };
  document.querySelectorAll("[data-delexp]").forEach((b) => (b.onclick = async () => {
    if (!confirm("Delete this expense and its split?")) return;
    await api(`/api/expenses/${b.dataset.delexp}`, "DELETE");
    reload("Expense deleted");
  }));
  $("#settleForm").onsubmit = async (e) => {
    e.preventDefault();
    await api(`/api/trips/${id}/settlements`, "POST", formData(e.target));
    reload("Payment recorded");
  };
  $("#editTrip").onsubmit = async (e) => {
    e.preventDefault();
    await api(`/api/trips/${id}`, "PUT", formData(e.target));
    reload("Trip updated");
  };
  $("#delTrip").onclick = async () => {
    if (!confirm("Delete this trip and everything in it?")) return;
    await api(`/api/trips/${id}`, "DELETE");
    toast("Trip deleted");
    show("trips");
  };
}

/* ---------------- USERS ---------------- */
async function loadUsers() {
  const list = await api("/api/users?search=" + encodeURIComponent($("#userSearch").value));
  $("#userList").innerHTML = `<div class="box">${table(list, [
    { label: "Name", key: "full_name" }, { label: "Email", key: "email" }, { label: "Phone", key: "phone" },
    { label: "City", key: "home_city" }, { label: "Trips", key: "trips", num: 1 },
    { label: "", html: (u) => `<button class="small ghost" data-hist="${u.user_id}">History</button>
        <button class="small ghost" data-edit="${u.user_id}">Edit</button>
        <button class="small danger" data-del="${u.user_id}">✕</button>` }])}</div>`;

  document.querySelectorAll("[data-hist]").forEach((b) => (b.onclick = async () => {
    const u = list.find((x) => x.user_id == b.dataset.hist);
    const h = await api(`/api/users/${u.user_id}/history`);
    $("#userHistory").innerHTML = `<div class="box"><h3>🧭 Travel history of ${esc(u.full_name)}</h3>${table(h, [
      { label: "Trip", key: "title" }, { label: "Route", key: "route" },
      { label: "Dates", html: (t) => `${t.start_date} → ${t.end_date}` }, { label: "Status", html: (t) => badge(t.status) },
      { label: "Rating", html: (t) => (t.rating ? "★".repeat(t.rating) : "") }])}</div>`;
  }));
  document.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = async () => {
    const u = list.find((x) => x.user_id == b.dataset.edit);
    const city = prompt(`Home city of ${u.full_name}:`, u.home_city || "");
    if (city === null) return;
    const phone = prompt("Phone:", u.phone || "");
    if (phone === null) return;
    await api(`/api/users/${u.user_id}`, "PUT", { ...u, home_city: city, phone });
    toast("User updated");
    loadUsers();
  }));
  document.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => {
    if (!confirm("Delete this user?")) return;
    await api(`/api/users/${b.dataset.del}`, "DELETE");
    toast("User deleted");
    refreshLookups();
    loadUsers();
  }));
}
$("#userSearch").oninput = loadUsers;
$("#userForm").onsubmit = async (e) => {
  e.preventDefault();
  await api("/api/users", "POST", formData(e.target));
  toast("User added");
  e.target.reset();
  await refreshLookups();
  loadUsers();
};

/* ---------------- DESTINATIONS ---------------- */
async function loadDestinations() {
  destinations = await api("/api/destinations");
  $("#destList").innerHTML = `<div class="box">${table(destinations, [
    { label: "Name", key: "name" }, { label: "State", key: "state" }, { label: "Country", key: "country" },
    { label: "Category", key: "category" }, { label: "Trips", key: "trips", num: 1 }])}</div>`;
}
$("#destForm").onsubmit = async (e) => {
  e.preventDefault();
  await api("/api/destinations", "POST", formData(e.target));
  toast("Destination added");
  e.target.reset();
  loadDestinations();
};

/* ---------------- start ---------------- */
refreshLookups().then(() => show("dashboard"));
