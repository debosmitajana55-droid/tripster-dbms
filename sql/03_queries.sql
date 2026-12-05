-- =============================================================
--  Tripster: File 3 of 3: 25 SQL queries + 1 transaction
--  Run after 01_schema.sql and 02_sample_data.sql
-- =============================================================
USE tripster;

-- ===================== A. BASIC SELECT =====================

-- Q1. List all users with their home city
SELECT user_id, full_name, email, home_city
FROM users;

-- Q2. All trips that are still being planned
SELECT trip_id, title, start_date, end_date, budget
FROM trips
WHERE status = 'planning';

-- ============ B. WHERE, ORDER BY, DISTINCT, LIKE ============

-- Q3. Trips with a budget above 50,000, most expensive first
SELECT title, budget, status
FROM trips
WHERE budget > 50000
ORDER BY budget DESC;

-- Q4. Every state that has at least one destination (no repeats)
SELECT DISTINCT state
FROM destinations
ORDER BY state;

-- Q5. Bookings of type hotel that are not yet confirmed
SELECT booking_id, provider, reference_no, cost, status
FROM bookings
WHERE booking_type = 'hotel' AND status <> 'confirmed';

-- Q6. Users whose name starts with 'A' (pattern matching)
SELECT full_name, email
FROM users
WHERE full_name LIKE 'A%';

-- ======================= C. AGGREGATES =======================

-- Q7. Total, average, smallest and largest expense across all trips
SELECT COUNT(*)              AS expense_count,
       SUM(amount)           AS total_spent,
       ROUND(AVG(amount), 2) AS avg_expense,
       MIN(amount)           AS smallest,
       MAX(amount)           AS largest
FROM expenses;

-- Q8. How many destinations of each category exist
SELECT category, COUNT(*) AS destinations
FROM destinations
GROUP BY category;

-- =================== D. GROUP BY and HAVING ===================

-- Q9. Overall expenditure of every trip (total trip cost)
SELECT t.title, SUM(e.amount) AS total_expenditure
FROM trips t
JOIN expenses e ON e.trip_id = t.trip_id
GROUP BY t.trip_id, t.title
ORDER BY total_expenditure DESC;

-- Q10. Expense categories where the group spent more than 20,000
SELECT category, SUM(amount) AS spent
FROM expenses
GROUP BY category
HAVING SUM(amount) > 20000;

-- Q11. Users who are part of more than one trip (accepted)
SELECT u.full_name, COUNT(*) AS trips_joined
FROM trip_members tm
JOIN users u ON u.user_id = tm.user_id
WHERE tm.invite_status = 'accepted'
GROUP BY u.user_id, u.full_name
HAVING COUNT(*) > 1
ORDER BY trips_joined DESC;

-- ========================= E. JOINS =========================

-- Q12. Every trip with its destinations in visiting order (trip has many stops)
SELECT t.title, td.visit_order, d.name AS destination, d.state,
       td.arrival_date, td.departure_date
FROM trips t
JOIN trip_destinations td ON td.trip_id = t.trip_id
JOIN destinations d       ON d.destination_id = td.destination_id
ORDER BY t.trip_id, td.visit_order;

-- Q13. Full itinerary of the Himachal trip, day by day
SELECT a.activity_date, a.start_time, d.name AS place, a.title, a.category, a.est_cost
FROM activities a
JOIN destinations d ON d.destination_id = a.destination_id
WHERE a.trip_id = 1
ORDER BY a.activity_date, a.start_time;

-- Q14. Invitation status of everyone, with who invited them (self join on users)
SELECT t.title, u.full_name AS member, tm.invite_status,
       COALESCE(inv.full_name, '(organizer)') AS invited_by
FROM trip_members tm
JOIN trips t      ON t.trip_id = tm.trip_id
JOIN users u      ON u.user_id = tm.user_id
LEFT JOIN users inv ON inv.user_id = tm.invited_by
ORDER BY t.trip_id, tm.invite_status;

-- Q15. LEFT JOIN: destinations that no trip has visited yet
--      (a cancelled trip does not count as a visit)
SELECT d.name, d.state
FROM destinations d
LEFT JOIN trip_destinations td ON td.destination_id = d.destination_id
LEFT JOIN trips t ON t.trip_id = td.trip_id AND t.status <> 'cancelled'
GROUP BY d.destination_id, d.name, d.state
HAVING COUNT(t.trip_id) = 0;

-- Q16. Hotel and transport bookings of each trip with who booked them
SELECT t.title, b.booking_type, b.provider,
       COALESCE(d.name, CONCAT(b.from_place, ' -> ', b.to_place)) AS place_or_route,
       b.cost, b.status, u.full_name AS booked_by
FROM bookings b
JOIN trips t ON t.trip_id = b.trip_id
JOIN users u ON u.user_id = b.booked_by
LEFT JOIN destinations d ON d.destination_id = b.destination_id
ORDER BY t.trip_id, b.start_time;

-- Q17. Who paid what in the Rajasthan trip and how it was split (4-table join)
SELECT e.description, payer.full_name AS paid_by, e.amount,
       ower.full_name AS shared_by, es.share_amount
FROM expenses e
JOIN users payer         ON payer.user_id = e.paid_by
JOIN expense_shares es   ON es.expense_id = e.expense_id
JOIN users ower          ON ower.user_id = es.user_id
WHERE e.trip_id = 3
ORDER BY e.expense_id, ower.full_name;

-- Q18. Travel history of one user (Aarav): trips, places and own rating
SELECT t.title, t.start_date, t.status,
       GROUP_CONCAT(d.name ORDER BY td.visit_order SEPARATOR ' -> ') AS route,
       tm.rating
FROM trip_members tm
JOIN trips t              ON t.trip_id = tm.trip_id
JOIN trip_destinations td ON td.trip_id = t.trip_id
JOIN destinations d       ON d.destination_id = td.destination_id
WHERE tm.user_id = 1 AND tm.invite_status = 'accepted'
GROUP BY t.trip_id, t.title, t.start_date, t.status, tm.rating
ORDER BY t.start_date;

-- ======================= F. SUBQUERIES =======================

-- Q19. Expenses bigger than the average expense (scalar subquery)
SELECT description, amount
FROM expenses
WHERE amount > (SELECT AVG(amount) FROM expenses)
ORDER BY amount DESC;

-- Q20. Users who have never organised a trip themselves (NOT IN subquery)
SELECT full_name, home_city
FROM users
WHERE user_id NOT IN (SELECT DISTINCT created_by FROM trips);

-- Q21. Trips whose average review rating is 4.5 or more (subquery in FROM)
SELECT t.title, r.avg_rating, r.reviews
FROM trips t
JOIN (SELECT trip_id, ROUND(AVG(rating), 2) AS avg_rating, COUNT(rating) AS reviews
      FROM trip_members
      WHERE rating IS NOT NULL
      GROUP BY trip_id) r ON r.trip_id = t.trip_id
WHERE r.avg_rating >= 4.5;

-- Q22. Correlated subquery: each member's share of a trip vs the trip average
SELECT b.trip, b.full_name, b.total_share
FROM v_member_balances b
WHERE b.total_share > (SELECT AVG(b2.total_share)
                       FROM v_member_balances b2
                       WHERE b2.trip_id = b.trip_id);

-- ============ G. BALANCES: who owes how much (uses the view) ============

-- Q23. Pending balances: who still owes money and who should receive it
SELECT trip, full_name, total_paid, total_share, settled_sent, settled_received,
       net_balance,
       CASE WHEN net_balance > 0 THEN 'gets back'
            WHEN net_balance < 0 THEN 'owes'
            ELSE 'settled' END AS state
FROM v_member_balances
WHERE net_balance <> 0
ORDER BY trip_id, net_balance;

-- Q24. Trip summary: stops, members, total spent and budget left
SELECT * FROM v_trip_summary ORDER BY start_date;

-- =================== H. UPDATE and DELETE ===================

-- Q25a. UPDATE: Ishita accepts the Goa invitation
UPDATE trip_members
SET invite_status = 'accepted', responded_at = NOW()
WHERE trip_id = 2 AND user_id = 8;

-- Q25b. UPDATE: the Gangtok hotel booking gets confirmed
UPDATE bookings SET status = 'confirmed' WHERE reference_no = 'HTL-GTK-9902';

-- Q25c. DELETE: remove declined invitations of trips that are still in planning
DELETE tm FROM trip_members tm
JOIN trips t ON t.trip_id = tm.trip_id
WHERE tm.invite_status = 'declined' AND t.status = 'planning';

-- Q25d. DELETE: remove the cancelled Munnar trip; ON DELETE CASCADE
--       removes its stops, members and bookings automatically
DELETE FROM trips WHERE status = 'cancelled';

SELECT trip_id, user_id, invite_status FROM trip_members WHERE trip_id IN (2, 4);
SELECT COUNT(*) AS munnar_bookings_left FROM bookings WHERE trip_id = 6;

-- =============== I. TRANSACTION: add an expense and split it ===============
-- Ishita (8) now joined Goa. Priya (2) pays 5,000 for a cruise.
-- The expense and ALL its shares must be saved together, or none of them.

START TRANSACTION;

INSERT INTO expenses (trip_id, paid_by, category, description, amount, expense_date)
VALUES (2, 2, 'activity', 'Mandovi sunset cruise (5 people)', 5000, '2026-12-22');

SET @new_expense = LAST_INSERT_ID();

-- split equally among every accepted member of trip 2
INSERT INTO expense_shares (expense_id, user_id, share_amount)
SELECT @new_expense, user_id,
       ROUND(5000 / (SELECT COUNT(*) FROM trip_members
                     WHERE trip_id = 2 AND invite_status = 'accepted'), 2)
FROM trip_members
WHERE trip_id = 2 AND invite_status = 'accepted';

COMMIT;

SELECT e.description, u.full_name, es.share_amount
FROM expense_shares es
JOIN expenses e ON e.expense_id = es.expense_id
JOIN users u    ON u.user_id = es.user_id
WHERE es.expense_id = @new_expense;

-- ROLLBACK example: a wrong expense is entered and then undone
START TRANSACTION;
INSERT INTO expenses (trip_id, paid_by, category, description, amount, expense_date)
VALUES (2, 1, 'food', 'Typo: 50000 instead of 500', 50000, '2026-12-22');
ROLLBACK;

SELECT COUNT(*) AS typo_rows_saved FROM expenses WHERE description LIKE 'Typo%';
