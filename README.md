# 🧳 Tripster: Friends' Trip Planner and Management System

A DBMS project (MySQL) in which friends plan trips together. They invite members, choose destinations, build an itinerary, manage hotel and transport bookings, split expenses, and track who owes whom.

It also includes a small web app (Node.js + Express + HTML/CSS/JS) that works on the real MySQL database.

> **Project:** DBMS Project 12, B.Tech CSE (2nd year)

### 🔗 Live demo: https://debosmitajana55-droid.github.io/tripster-dbms/
Open it in any browser to use the full app, run all 25 queries in the **SQL Lab**, and see the tables and ER diagram. GitHub Pages can only host static files, so the live demo loads the **same SQL files** into SQLite running in the browser (WebAssembly). The submitted project runs on MySQL (section 7).

---

## 1. Project description and objectives

When friends travel together, the plan, the bookings and the money usually end up scattered across chats. Tripster keeps all of it in one relational database.

**Objectives**
- Store users, trips and destinations without repeating data.
- Let **one user join many trips** and **one trip visit many destinations**.
- Record invitations (pending / accepted / declined) and who sent them.
- Keep a day-by-day itinerary plus hotel and transport bookings.
- Record **who paid** each expense and **how it is split** between members.
- Work out **how much each member owes** or should get back, and the **total trip expenditure**.
- Keep reviews and each user's travel history.
- Protect the data with primary keys, foreign keys, `CHECK`, `UNIQUE` and `ENUM` constraints, and use a **transaction** when an expense and its shares are saved.

---

## 2. ER diagram

GitHub draws the diagram below automatically. For the submission, also make the ER diagram in **MySQL Workbench** (steps in section 7).

```mermaid
erDiagram
    USERS ||--o{ TRIPS : "creates"
    USERS ||--o{ TRIP_MEMBERS : "joins"
    TRIPS ||--o{ TRIP_MEMBERS : "has"
    TRIPS ||--o{ TRIP_DESTINATIONS : "visits"
    DESTINATIONS ||--o{ TRIP_DESTINATIONS : "is visited in"
    TRIP_DESTINATIONS ||--o{ ACTIVITIES : "has"
    TRIPS ||--o{ BOOKINGS : "has"
    TRIP_MEMBERS ||--o{ BOOKINGS : "books"
    TRIPS ||--o{ EXPENSES : "has"
    TRIP_MEMBERS ||--o{ EXPENSES : "pays"
    BOOKINGS |o--o{ EXPENSES : "paid by"
    EXPENSES ||--|{ EXPENSE_SHARES : "is split into"
    USERS ||--o{ EXPENSE_SHARES : "owes"
    TRIPS ||--o{ SETTLEMENTS : "has"
    TRIP_MEMBERS ||--o{ SETTLEMENTS : "pays / receives"

    USERS { int user_id PK
            varchar full_name
            varchar email UK
            varchar phone UK
            varchar home_city
            date date_of_birth }
    DESTINATIONS { int destination_id PK
            varchar name
            varchar state
            varchar country
            enum category }
    TRIPS { int trip_id PK
            varchar title
            int created_by FK
            date start_date
            date end_date
            decimal budget
            enum status }
    TRIP_DESTINATIONS { int trip_id PK,FK
            int destination_id PK,FK
            tinyint visit_order
            date arrival_date
            date departure_date }
    TRIP_MEMBERS { int trip_id PK,FK
            int user_id PK,FK
            int invited_by FK
            enum invite_status
            tinyint rating
            varchar review }
    ACTIVITIES { int activity_id PK
            int trip_id FK
            int destination_id FK
            date activity_date
            varchar title
            decimal est_cost }
    BOOKINGS { int booking_id PK
            int trip_id FK
            enum booking_type
            varchar provider
            varchar reference_no UK
            decimal cost
            enum status
            int booked_by FK }
    EXPENSES { int expense_id PK
            int trip_id FK
            int paid_by FK
            int booking_id FK
            enum category
            decimal amount }
    EXPENSE_SHARES { int expense_id PK,FK
            int user_id PK,FK
            decimal share_amount }
    SETTLEMENTS { int settlement_id PK
            int trip_id FK
            int from_user FK
            int to_user FK
            decimal amount
            enum method }
```

---

## 3. Tables and why each one exists

| # | Table | Purpose | Key |
|---|---|---|---|
| 1 | `users` | Profiles of everyone using Tripster | PK `user_id`, email and phone UNIQUE |
| 2 | `destinations` | Each place stored once (name, state, category) | PK `destination_id`, UNIQUE(name, state, country) |
| 3 | `trips` | A trip, its dates, budget and status, created by one user | PK `trip_id`, FK `created_by` → users |
| 4 | `trip_destinations` | Links trips ↔ destinations (**many-to-many**), with visit order and dates | PK (`trip_id`, `destination_id`) |
| 5 | `trip_members` | Links users ↔ trips (**many-to-many**). Stores the invitation, its status, who invited, and the member's review | PK (`trip_id`, `user_id`) |
| 6 | `activities` | Itinerary: what happens, on which day, at which stop | FK (`trip_id`, `destination_id`) → trip_destinations |
| 7 | `bookings` | Hotels **and** transport (flight/train/bus/cab) in one table, because they share most columns | PK `booking_id`, `reference_no` UNIQUE |
| 8 | `expenses` | Money spent and **who paid it** | FK (`trip_id`, `paid_by`) → trip_members |
| 9 | `expense_shares` | How much of each expense each member owes (**many-to-many** expenses ↔ users) | PK (`expense_id`, `user_id`) |
| 10 | `settlements` | Payments between members to clear balances | FK (`trip_id`, `from_user`/`to_user`) → trip_members |

**Design choices worth explaining in the viva**
- **Invitations and membership are one table.** An invitation becomes a membership once it is accepted, so `invite_status` tells them apart. The review also lives here because a member reviews a trip only once. The constraint `CHECK (rating IS NULL OR invite_status = 'accepted')` makes sure only people who went can review.
- **Composite foreign keys.** For example, `expenses (trip_id, paid_by)` → `trip_members (trip_id, user_id)`. The database itself refuses an expense paid by someone who is not in that trip, and an activity at a place the trip does not visit.
- **Balances are not stored.** They are calculated in the view `v_member_balances` from expenses, shares and settlements, so they can never be out of date.
  - `net = paid − share + settlements sent − settlements received`
  - Positive means the group owes this person. Negative means this person still owes money.
- **ON DELETE CASCADE.** Deleting a trip removes its stops, members, itinerary, bookings, expenses and settlements automatically.

### Relationships
| Relationship | Type |
|---|---|
| user → trips created | one-to-many |
| users ↔ trips (through `trip_members`) | many-to-many |
| trips ↔ destinations (through `trip_destinations`) | many-to-many |
| trip → activities, bookings, expenses, settlements | one-to-many |
| booking → expense that paid it | one-to-zero-or-many (optional FK) |
| expenses ↔ users (through `expense_shares`) | many-to-many |

---

## 4. Normalization (up to 3NF)

**1NF:** every column holds one value.
- A trip's destinations are **not** stored as `"Shimla, Manali, Kasol"` in one column. Each stop is its own row in `trip_destinations`.
- The same goes for members and expense shares.

**2NF:** no partial dependency on part of a composite key.
- In `trip_destinations (trip_id, destination_id)`, the place's `name` and `state` depend only on `destination_id`. So they live in `destinations`, not in the link table.
- In `trip_members (trip_id, user_id)`, the user's `full_name` and `email` depend only on `user_id`. So they stay in `users`.
- Only facts about the *pair* (status, invited_by, rating) stay in the link table.

**3NF:** no transitive dependency (non-key → non-key).
- `expenses` stores `paid_by` (a user id), not the payer's name or phone. Those depend on the user, not on the expense.
- `bookings` stores `destination_id`, not the city name and state.
- Totals such as trip expenditure and member balances are **calculated** (views), not stored. A stored total would depend on other rows and could go stale (an update anomaly).

**Main functional dependencies**
```
user_id                      → full_name, email, phone, home_city, date_of_birth, bio
email                        → user_id                (candidate key)
destination_id               → name, state, country, category
trip_id                      → title, created_by, start_date, end_date, budget, status
(trip_id, destination_id)    → visit_order, arrival_date, departure_date
(trip_id, user_id)           → invited_by, invite_status, responded_at, rating, review
activity_id                  → trip_id, destination_id, activity_date, start_time, title, category, est_cost
booking_id                   → trip_id, booking_type, provider, reference_no, ..., cost, status, booked_by
reference_no                 → booking_id             (candidate key)
expense_id                   → trip_id, paid_by, booking_id, category, description, amount, expense_date
(expense_id, user_id)        → share_amount
settlement_id                → trip_id, from_user, to_user, amount, method, paid_on
```
Every determinant above is a key of its table, so all tables are in 3NF (and in fact BCNF).

**Anomalies avoided**
- *Insert:* a new destination can be added before any trip uses it.
- *Update:* changing a user's phone number happens in exactly one row.
- *Delete:* deleting a trip does not delete the users or destinations.

---

## 5. SQL files

| File | What it does |
|---|---|
| [`sql/01_schema.sql`](sql/01_schema.sql) | Creates the database, 10 tables, constraints, indexes and 2 views |
| [`sql/02_sample_data.sql`](sql/02_sample_data.sql) | Realistic sample data: 10 users, 10 destinations, 6 trips, 14 bookings, 17 expenses, 7 settlements |
| [`sql/03_queries.sql`](sql/03_queries.sql) | 25 queries (SELECT, WHERE, ORDER BY, DISTINCT, LIKE, aggregates, GROUP BY/HAVING, INNER/LEFT/self JOINs, subqueries, correlated subquery, views, UPDATE, DELETE) plus a **transaction** with COMMIT and ROLLBACK |
| [`docs/query_outputs.md`](docs/query_outputs.md) | The output of every query |

The sample data covers every case the brief asks for:
- **Aarav is in 3 trips** (one user, many trips).
- The **Himachal trip has 3 destinations** (one trip, many destinations).
- **Paragliding is split between only 3 of the 4 members** (an uneven split).
- **Sneha still owes ₹600 and Vikram owes ₹1,100** (pending balances after partial payments).

---

## 6. The web app

`app/` is a simple Node.js + Express server with a plain HTML/CSS/JS page. Every screen reads from and writes to MySQL through SQL in [`app/server.js`](app/server.js).

| Screen | What you can do |
|---|---|
| **Dashboard** | Reports: totals, spending by category, top payers, pending balances, trip ratings, popular destinations |
| **Trips** | Search and filter by status. Plan a new trip with several destinations (saved in a **transaction**) |
| **Trip page** | Route, members, invites (accept/decline), reviews, itinerary, bookings, expenses with their split, balances, record a payment, edit or delete the trip |
| **Users** | Add, search, edit, delete (blocked by the foreign key if the user is in a trip), and travel history |
| **Destinations** | View and add places |

Adding an expense runs a **transaction**: the expense and every member's share are saved together. If anything fails (for example, a non-member is chosen), all of it is rolled back.

---

## 7. How to run it

### A. Database (MySQL Workbench)
1. Install **MySQL Server 8** and **MySQL Workbench**.
2. In Workbench, open and run (⚡) the files in this order:
   - `sql/01_schema.sql`
   - `sql/02_sample_data.sql`
   - `sql/03_queries.sql` (shows every query result)
3. **ER diagram:** *Database → Reverse Engineer… →* choose your connection *→* select the `tripster` schema *→ Next → Execute*. Arrange the tables, then use *File → Export → Export as PNG*. Save it as `docs/er_diagram.png`.

### B. Web app
1. Install **Node.js** (LTS) from nodejs.org.
2. Open `app/config.js` and put your MySQL password in `password: ""`.
3. In a terminal inside the `app` folder:
   ```bash
   npm install
   npm start
   ```
4. Open **http://localhost:3000**

---

## 8. Project structure
```
tripster-dbms/
├── sql/
│   ├── 01_schema.sql        # tables, keys, constraints, views
│   ├── 02_sample_data.sql   # realistic sample data
│   └── 03_queries.sql       # 25 queries + transaction
├── docs/
│   └── query_outputs.md     # output of every query
├── index.html               # live demo page (GitHub Pages)
├── live/                    # live demo: in-browser database (sql.js), SQL Lab, schema view
├── app/
│   ├── config.js            # MySQL login details
│   ├── server.js            # Express API, all SQL lives here
│   ├── package.json
│   └── public/              # index.html, style.css, app.js
└── README.md
```

## Tech used
MySQL 8 · SQL · Node.js · Express · mysql2 · HTML · CSS · JavaScript
