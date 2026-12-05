-- =============================================================
--  Tripster: Friends' Trip Planner and Management System
--  File 1 of 3: database + tables (MySQL 8.0+)
-- =============================================================
--  10 tables:
--   users             people who use Tripster (profiles)
--   destinations      places a trip can visit
--   trips             a trip planned by one user
--   trip_destinations M:N  trips <-> destinations (a trip has many stops)
--   trip_members      M:N  users <-> trips (invitations, membership, review)
--   activities        itinerary items: what happens on which day, where
--   bookings          hotel stays and transport (flight/train/bus/cab)
--   expenses          money spent for a trip and WHO paid it
--   expense_shares    how one expense is split between members
--   settlements       payments between members to clear balances
-- =============================================================

DROP DATABASE IF EXISTS tripster;
CREATE DATABASE tripster CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tripster;

-- -------------------------------------------------------------
-- 1. USERS: one row per person
-- -------------------------------------------------------------
CREATE TABLE users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    phone         VARCHAR(15)  UNIQUE,
    home_city     VARCHAR(60),
    date_of_birth DATE,
    bio           VARCHAR(255),
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_email CHECK (email LIKE '%_@_%._%')
);

-- -------------------------------------------------------------
-- 2. DESTINATIONS: a place exists once, many trips can visit it
-- -------------------------------------------------------------
CREATE TABLE destinations (
    destination_id INT AUTO_INCREMENT PRIMARY KEY,
    name           VARCHAR(80) NOT NULL,
    state          VARCHAR(60) NOT NULL,
    country        VARCHAR(60) NOT NULL DEFAULT 'India',
    category       ENUM('Mountains','Beach','Heritage','Adventure','City','Nature') NOT NULL,
    CONSTRAINT uq_destination UNIQUE (name, state, country)
);

-- -------------------------------------------------------------
-- 3. TRIPS: created by one user (the organizer)
-- -------------------------------------------------------------
CREATE TABLE trips (
    trip_id     INT AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    created_by  INT NOT NULL,
    start_date  DATE NOT NULL,
    end_date    DATE NOT NULL,
    budget      DECIMAL(10,2) NOT NULL DEFAULT 0,
    status      ENUM('planning','ongoing','completed','cancelled') NOT NULL DEFAULT 'planning',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_trip_creator FOREIGN KEY (created_by) REFERENCES users(user_id),
    CONSTRAINT chk_trip_dates  CHECK (end_date >= start_date),
    CONSTRAINT chk_trip_budget CHECK (budget >= 0)
);

-- -------------------------------------------------------------
-- 4. TRIP_DESTINATIONS: a trip has many destinations, in an order
--    (resolves the many-to-many between trips and destinations)
-- -------------------------------------------------------------
CREATE TABLE trip_destinations (
    trip_id        INT NOT NULL,
    destination_id INT NOT NULL,
    visit_order    TINYINT NOT NULL,
    arrival_date   DATE NOT NULL,
    departure_date DATE NOT NULL,
    PRIMARY KEY (trip_id, destination_id),
    CONSTRAINT uq_visit_order UNIQUE (trip_id, visit_order),
    CONSTRAINT fk_td_trip FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
    CONSTRAINT fk_td_dest FOREIGN KEY (destination_id) REFERENCES destinations(destination_id),
    CONSTRAINT chk_td_dates CHECK (departure_date >= arrival_date)
);

-- -------------------------------------------------------------
-- 5. TRIP_MEMBERS: invitation + membership + the member's review
--    (resolves the many-to-many between users and trips)
--    One user can be in many trips; one trip has many users.
-- -------------------------------------------------------------
CREATE TABLE trip_members (
    trip_id       INT NOT NULL,
    user_id       INT NOT NULL,
    invited_by    INT NULL,                       -- NULL for the organizer
    invite_status ENUM('pending','accepted','declined') NOT NULL DEFAULT 'pending',
    invited_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    responded_at  TIMESTAMP NULL,
    rating        TINYINT NULL,                   -- trip review (1 to 5)
    review        VARCHAR(255) NULL,
    PRIMARY KEY (trip_id, user_id),
    CONSTRAINT fk_tm_trip    FOREIGN KEY (trip_id)    REFERENCES trips(trip_id) ON DELETE CASCADE,
    CONSTRAINT fk_tm_user    FOREIGN KEY (user_id)    REFERENCES users(user_id),
    CONSTRAINT fk_tm_inviter FOREIGN KEY (invited_by) REFERENCES users(user_id),
    CONSTRAINT chk_rating    CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
    -- only members who actually joined the trip may review it
    CONSTRAINT chk_review_by_member CHECK (rating IS NULL OR invite_status = 'accepted')
);

-- -------------------------------------------------------------
-- 6. ACTIVITIES: the itinerary (what, when, where)
--    (trip_id, destination_id) must be a stop of THAT trip
-- -------------------------------------------------------------
CREATE TABLE activities (
    activity_id    INT AUTO_INCREMENT PRIMARY KEY,
    trip_id        INT NOT NULL,
    destination_id INT NOT NULL,
    activity_date  DATE NOT NULL,
    start_time     TIME,
    title          VARCHAR(100) NOT NULL,
    category       ENUM('sightseeing','adventure','food','leisure','shopping','other') NOT NULL DEFAULT 'sightseeing',
    est_cost       DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT fk_act_stop FOREIGN KEY (trip_id, destination_id)
        REFERENCES trip_destinations(trip_id, destination_id) ON DELETE CASCADE,
    CONSTRAINT chk_act_cost CHECK (est_cost >= 0)
);

-- -------------------------------------------------------------
-- 7. BOOKINGS: hotels (stay) and transport (flight/train/bus/cab)
--    destination_id is used for hotels, from/to for transport
-- -------------------------------------------------------------
CREATE TABLE bookings (
    booking_id     INT AUTO_INCREMENT PRIMARY KEY,
    trip_id        INT NOT NULL,
    booking_type   ENUM('hotel','flight','train','bus','cab') NOT NULL,
    provider       VARCHAR(100) NOT NULL,
    reference_no   VARCHAR(40) NOT NULL UNIQUE,
    destination_id INT NULL,
    from_place     VARCHAR(60) NULL,
    to_place       VARCHAR(60) NULL,
    start_time     DATETIME NOT NULL,
    end_time       DATETIME NOT NULL,
    units          TINYINT NOT NULL DEFAULT 1,     -- rooms or seats
    cost           DECIMAL(10,2) NOT NULL,
    status         ENUM('pending','confirmed','cancelled') NOT NULL DEFAULT 'pending',
    booked_by      INT NOT NULL,
    CONSTRAINT fk_bk_trip   FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
    CONSTRAINT fk_bk_dest   FOREIGN KEY (destination_id) REFERENCES destinations(destination_id),
    CONSTRAINT fk_bk_member FOREIGN KEY (trip_id, booked_by)
        REFERENCES trip_members(trip_id, user_id) ON DELETE CASCADE,
    CONSTRAINT chk_bk_time  CHECK (end_time >= start_time),
    CONSTRAINT chk_bk_cost  CHECK (cost >= 0 AND units > 0),
    -- a hotel needs a destination; transport needs a from and a to
    CONSTRAINT chk_bk_shape CHECK (
        (booking_type = 'hotel' AND destination_id IS NOT NULL)
     OR (booking_type <> 'hotel' AND from_place IS NOT NULL AND to_place IS NOT NULL))
);

-- -------------------------------------------------------------
-- 8. EXPENSES: who paid how much, for which trip
--    (trip_id, paid_by) must be a member of that trip
-- -------------------------------------------------------------
CREATE TABLE expenses (
    expense_id   INT AUTO_INCREMENT PRIMARY KEY,
    trip_id      INT NOT NULL,
    paid_by      INT NOT NULL,
    booking_id   INT NULL,                         -- set when the expense pays a booking
    category     ENUM('stay','transport','food','activity','shopping','other') NOT NULL,
    description  VARCHAR(150) NOT NULL,
    amount       DECIMAL(10,2) NOT NULL,
    expense_date DATE NOT NULL,
    CONSTRAINT fk_ex_trip    FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
    CONSTRAINT fk_ex_payer   FOREIGN KEY (trip_id, paid_by)
        REFERENCES trip_members(trip_id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_ex_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE SET NULL,
    CONSTRAINT chk_ex_amount CHECK (amount > 0)
);

-- -------------------------------------------------------------
-- 9. EXPENSE_SHARES: how much of each expense each member owes
--    (resolves the many-to-many between expenses and users)
-- -------------------------------------------------------------
CREATE TABLE expense_shares (
    expense_id   INT NOT NULL,
    user_id      INT NOT NULL,
    share_amount DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (expense_id, user_id),
    CONSTRAINT fk_sh_expense FOREIGN KEY (expense_id) REFERENCES expenses(expense_id) ON DELETE CASCADE,
    CONSTRAINT fk_sh_user    FOREIGN KEY (user_id)    REFERENCES users(user_id),
    CONSTRAINT chk_sh_amount CHECK (share_amount > 0)
);

-- -------------------------------------------------------------
-- 10. SETTLEMENTS: member A pays member B back
-- -------------------------------------------------------------
CREATE TABLE settlements (
    settlement_id INT AUTO_INCREMENT PRIMARY KEY,
    trip_id       INT NOT NULL,
    from_user     INT NOT NULL,
    to_user       INT NOT NULL,
    amount        DECIMAL(10,2) NOT NULL,
    method        ENUM('UPI','cash','card','bank_transfer') NOT NULL DEFAULT 'UPI',
    paid_on       DATE NOT NULL,
    CONSTRAINT fk_st_trip FOREIGN KEY (trip_id) REFERENCES trips(trip_id) ON DELETE CASCADE,
    CONSTRAINT fk_st_from FOREIGN KEY (trip_id, from_user)
        REFERENCES trip_members(trip_id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_st_to   FOREIGN KEY (trip_id, to_user)
        REFERENCES trip_members(trip_id, user_id) ON DELETE CASCADE,
    CONSTRAINT chk_st_amount CHECK (amount > 0)
    -- "from_user <> to_user" is checked by the app: MySQL does not allow a
    -- CHECK on columns that also have an ON DELETE CASCADE foreign key.
);

-- Helpful indexes for frequent lookups
CREATE INDEX idx_members_user   ON trip_members(user_id);
CREATE INDEX idx_expenses_trip  ON expenses(trip_id);
CREATE INDEX idx_shares_user    ON expense_shares(user_id);
CREATE INDEX idx_activity_date  ON activities(trip_id, activity_date);

-- =============================================================
-- VIEWS (saved queries used by reports and the app)
-- =============================================================

-- Net balance of every accepted member in every trip.
--   net > 0  -> the group owes this person
--   net < 0  -> this person still owes the group
CREATE VIEW v_member_balances AS
SELECT
    tm.trip_id,
    t.title AS trip,
    u.user_id,
    u.full_name,
    COALESCE(p.total_paid, 0)   AS total_paid,
    COALESCE(s.total_share, 0)  AS total_share,
    COALESCE(so.sent, 0)        AS settled_sent,
    COALESCE(si.received, 0)    AS settled_received,
    COALESCE(p.total_paid, 0) - COALESCE(s.total_share, 0)
      + COALESCE(so.sent, 0) - COALESCE(si.received, 0) AS net_balance
FROM trip_members tm
JOIN trips t ON t.trip_id = tm.trip_id
JOIN users u ON u.user_id = tm.user_id
LEFT JOIN (SELECT trip_id, paid_by, SUM(amount) AS total_paid
           FROM expenses GROUP BY trip_id, paid_by) p
       ON p.trip_id = tm.trip_id AND p.paid_by = tm.user_id
LEFT JOIN (SELECT e.trip_id, es.user_id, SUM(es.share_amount) AS total_share
           FROM expense_shares es JOIN expenses e ON e.expense_id = es.expense_id
           GROUP BY e.trip_id, es.user_id) s
       ON s.trip_id = tm.trip_id AND s.user_id = tm.user_id
LEFT JOIN (SELECT trip_id, from_user, SUM(amount) AS sent
           FROM settlements GROUP BY trip_id, from_user) so
       ON so.trip_id = tm.trip_id AND so.from_user = tm.user_id
LEFT JOIN (SELECT trip_id, to_user, SUM(amount) AS received
           FROM settlements GROUP BY trip_id, to_user) si
       ON si.trip_id = tm.trip_id AND si.to_user = tm.user_id
WHERE tm.invite_status = 'accepted';

-- One line per trip: stops, people, money spent vs budget
CREATE VIEW v_trip_summary AS
SELECT
    t.trip_id,
    t.title,
    t.status,
    t.start_date,
    t.end_date,
    DATEDIFF(t.end_date, t.start_date) + 1 AS days,
    (SELECT COUNT(*) FROM trip_destinations td WHERE td.trip_id = t.trip_id) AS destinations,
    (SELECT COUNT(*) FROM trip_members tm
      WHERE tm.trip_id = t.trip_id AND tm.invite_status = 'accepted')       AS members,
    t.budget,
    COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.trip_id = t.trip_id), 0) AS total_spent,
    t.budget - COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.trip_id = t.trip_id), 0) AS budget_left
FROM trips t;
