# SQL queries and their outputs

Results of `sql/03_queries.sql` on the sample data in `sql/02_sample_data.sql`.
When you run them in MySQL Workbench, money columns show two decimals (for example `6000.00`). Take screenshots of your own run for the submission.


## Q1. List all users with their home city

| user_id | full_name | email | home_city |
|---|---|---|---|
| 1 | Aarav Sharma | aarav.sharma@example.com | New Delhi |
| 2 | Priya Das | priya.das@example.com | Kolkata |
| 3 | Rohan Mehta | rohan.mehta@example.com | Mumbai |
| 4 | Sneha Iyer | sneha.iyer@example.com | Chennai |
| 5 | Karan Singh | karan.singh@example.com | Chandigarh |
| 6 | Ananya Roy | ananya.roy@example.com | Kolkata |
| 7 | Vikram Patel | vikram.patel@example.com | Ahmedabad |
| 8 | Ishita Ghosh | ishita.ghosh@example.com | Siliguri |
| 9 | Arjun Nair | arjun.nair@example.com | Kochi |
| 10 | Meera Kapoor | meera.kapoor@example.com | Jaipur |


## Q2. All trips that are still being planned

| trip_id | title | start_date | end_date | budget |
|---|---|---|---|---|
| 2 | Goa Beach Break | 2026-12-20 | 2026-12-24 | 80000 |
| 4 | Northeast Hills | 2027-03-15 | 2027-03-21 | 50000 |


## Q3. Trips with a budget above 50,000, most expensive first

| title | budget | status |
|---|---|---|
| Goa Beach Break | 80000 | planning |
| Himachal Backpacking | 60000 | completed |
| Rajasthan Heritage Tour | 55000 | completed |


## Q4. Every state that has at least one destination (no repeats)

| state |
|---|
| Goa |
| Himachal Pradesh |
| Kerala |
| Rajasthan |
| Sikkim |
| Uttarakhand |
| West Bengal |


## Q5. Bookings of type hotel that are not yet confirmed

| booking_id | provider | reference_no | cost | status |
|---|---|---|---|---|
| 11 | Mayfair Spa Resort | HTL-GTK-9902 | 18000 | pending |
| 14 | Tea Valley Resort | HTL-MNR-1150 | 9000 | cancelled |


## Q6. Users whose name starts with 'A' (pattern matching)

| full_name | email |
|---|---|
| Aarav Sharma | aarav.sharma@example.com |
| Ananya Roy | ananya.roy@example.com |
| Arjun Nair | arjun.nair@example.com |


## Q7. Total, average, smallest and largest expense across all trips

| expense_count | total_spent | avg_expense | smallest | largest |
|---|---|---|---|---|
| 17 | 138500 | 8147.06 | 2100 | 22000 |


## Q8. How many destinations of each category exist

| category | destinations |
|---|---|
| Adventure | 1 |
| Beach | 1 |
| Heritage | 2 |
| Mountains | 4 |
| Nature | 2 |


## Q9. Overall expenditure of every trip (total trip cost)

| title | total_expenditure |
|---|---|
| Rajasthan Heritage Tour | 43500 |
| Himachal Backpacking | 35400 |
| Goa Beach Break | 34000 |
| Northeast Hills | 13000 |
| Rishikesh Rafting Weekend | 12600 |


## Q10. Expense categories where the group spent more than 20,000

| category | spent |
|---|---|
| stay | 61100 |
| transport | 52200 |


## Q11. Users who are part of more than one trip (accepted)

| full_name | trips_joined |
|---|---|
| Aarav Sharma | 3 |
| Arjun Nair | 3 |
| Priya Das | 2 |
| Rohan Mehta | 2 |
| Sneha Iyer | 2 |
| Ananya Roy | 2 |
| Vikram Patel | 2 |


## Q12. Every trip with its destinations in visiting order (trip has many stops)

| title | visit_order | destination | state | arrival_date | departure_date |
|---|---|---|---|---|---|
| Himachal Backpacking | 1 | Shimla | Himachal Pradesh | 2026-05-10 | 2026-05-12 |
| Himachal Backpacking | 2 | Manali | Himachal Pradesh | 2026-05-12 | 2026-05-14 |
| Himachal Backpacking | 3 | Kasol | Himachal Pradesh | 2026-05-14 | 2026-05-16 |
| Goa Beach Break | 1 | North Goa | Goa | 2026-12-20 | 2026-12-24 |
| Rajasthan Heritage Tour | 1 | Jaipur | Rajasthan | 2026-10-02 | 2026-10-05 |
| Rajasthan Heritage Tour | 2 | Udaipur | Rajasthan | 2026-10-05 | 2026-10-07 |
| Northeast Hills | 1 | Darjeeling | West Bengal | 2027-03-15 | 2027-03-18 |
| Northeast Hills | 2 | Gangtok | Sikkim | 2027-03-18 | 2027-03-21 |
| Rishikesh Rafting Weekend | 1 | Rishikesh | Uttarakhand | 2026-08-08 | 2026-08-10 |
| Munnar Monsoon Escape | 1 | Munnar | Kerala | 2026-07-01 | 2026-07-04 |


## Q13. Full itinerary of the Himachal trip, day by day

| activity_date | start_time | place | title | category | est_cost |
|---|---|---|---|---|---|
| 2026-05-10 | 16:00:00 | Shimla | Mall Road and Ridge walk | sightseeing | 0 |
| 2026-05-11 | 09:00:00 | Shimla | Kufri day trip | sightseeing | 2000 |
| 2026-05-12 | 18:00:00 | Manali | Old Manali cafe hopping | food | 1500 |
| 2026-05-13 | 10:00:00 | Manali | Paragliding at Solang Valley | adventure | 9000 |
| 2026-05-15 | 08:00:00 | Kasol | Kheerganga trek | adventure | 0 |


## Q14. Invitation status of everyone, with who invited them (self join on users)

| title | member | invite_status | invited_by |
|---|---|---|---|
| Himachal Backpacking | Aarav Sharma | accepted | (organizer) |
| Himachal Backpacking | Priya Das | accepted | Aarav Sharma |
| Himachal Backpacking | Rohan Mehta | accepted | Aarav Sharma |
| Himachal Backpacking | Sneha Iyer | accepted | Aarav Sharma |
| Himachal Backpacking | Karan Singh | declined | Aarav Sharma |
| Goa Beach Break | Priya Das | accepted | (organizer) |
| Goa Beach Break | Aarav Sharma | accepted | Priya Das |
| Goa Beach Break | Ananya Roy | accepted | Priya Das |
| Goa Beach Break | Vikram Patel | accepted | Priya Das |
| Goa Beach Break | Ishita Ghosh | pending | Priya Das |
| Rajasthan Heritage Tour | Ananya Roy | accepted | (organizer) |
| Rajasthan Heritage Tour | Vikram Patel | accepted | Ananya Roy |
| Rajasthan Heritage Tour | Arjun Nair | accepted | Ananya Roy |
| Rajasthan Heritage Tour | Meera Kapoor | accepted | Ananya Roy |
| Rajasthan Heritage Tour | Aarav Sharma | accepted | Vikram Patel |
| Northeast Hills | Ishita Ghosh | accepted | (organizer) |
| Northeast Hills | Sneha Iyer | accepted | Ishita Ghosh |
| Northeast Hills | Rohan Mehta | declined | Ishita Ghosh |
| Northeast Hills | Meera Kapoor | pending | Ishita Ghosh |
| Rishikesh Rafting Weekend | Rohan Mehta | accepted | (organizer) |
| Rishikesh Rafting Weekend | Karan Singh | accepted | Rohan Mehta |
| Rishikesh Rafting Weekend | Arjun Nair | accepted | Rohan Mehta |
| Munnar Monsoon Escape | Arjun Nair | accepted | (organizer) |
| Munnar Monsoon Escape | Sneha Iyer | declined | Arjun Nair |


## Q15. LEFT JOIN: destinations that no trip has visited yet

| name | state |
|---|---|
| Munnar | Kerala |


## Q16. Hotel and transport bookings of each trip with who booked them

| title | booking_type | provider | place_or_route | cost | status | booked_by |
|---|---|---|---|---|---|---|
| Himachal Backpacking | bus | HRTC Volvo | Delhi -> Shimla | 4800 | confirmed | Priya Das |
| Himachal Backpacking | hotel | Hotel Willow Banks | Shimla | 6000 | confirmed | Aarav Sharma |
| Himachal Backpacking | hotel | Snow Valley Resorts | Manali | 9600 | confirmed | Rohan Mehta |
| Himachal Backpacking | cab | Himalayan Cabs | Manali -> Kasol | 2800 | confirmed | Priya Das |
| Goa Beach Break | flight | IndiGo 6E-2134 | Delhi -> Goa | 22000 | confirmed | Priya Das |
| Goa Beach Break | hotel | Casa Anjuna Villa | North Goa | 12000 | confirmed | Ananya Roy |
| Rajasthan Heritage Tour | train | Indian Railways 12958 | Delhi -> Jaipur | 7500 | confirmed | Vikram Patel |
| Rajasthan Heritage Tour | hotel | Umaid Haveli | Jaipur | 15000 | confirmed | Ananya Roy |
| Rajasthan Heritage Tour | hotel | Lake Pichola Inn | Udaipur | 12500 | confirmed | Aarav Sharma |
| Northeast Hills | flight | SpiceJet SG-283 | Kolkata -> Bagdogra | 13000 | confirmed | Ishita Ghosh |
| Northeast Hills | hotel | Mayfair Spa Resort | Gangtok | 18000 | pending | Ishita Ghosh |
| Rishikesh Rafting Weekend | bus | Uttarakhand Roadways | Delhi -> Rishikesh | 2100 | confirmed | Arjun Nair |
| Rishikesh Rafting Weekend | hotel | Ganga Riverside Camp | Rishikesh | 6000 | confirmed | Rohan Mehta |
| Munnar Monsoon Escape | hotel | Tea Valley Resort | Munnar | 9000 | cancelled | Arjun Nair |


## Q17. Who paid what in the Rajasthan trip and how it was split (4-table join)

| description | paid_by | amount | shared_by | share_amount |
|---|---|---|---|---|
| Train Delhi to Jaipur | Vikram Patel | 7500 | Aarav Sharma | 1500 |
| Train Delhi to Jaipur | Vikram Patel | 7500 | Ananya Roy | 1500 |
| Train Delhi to Jaipur | Vikram Patel | 7500 | Arjun Nair | 1500 |
| Train Delhi to Jaipur | Vikram Patel | 7500 | Meera Kapoor | 1500 |
| Train Delhi to Jaipur | Vikram Patel | 7500 | Vikram Patel | 1500 |
| Umaid Haveli, Jaipur | Ananya Roy | 15000 | Aarav Sharma | 3000 |
| Umaid Haveli, Jaipur | Ananya Roy | 15000 | Ananya Roy | 3000 |
| Umaid Haveli, Jaipur | Ananya Roy | 15000 | Arjun Nair | 3000 |
| Umaid Haveli, Jaipur | Ananya Roy | 15000 | Meera Kapoor | 3000 |
| Umaid Haveli, Jaipur | Ananya Roy | 15000 | Vikram Patel | 3000 |
| Rooftop dinner, Udaipur | Arjun Nair | 6000 | Aarav Sharma | 1200 |
| Rooftop dinner, Udaipur | Arjun Nair | 6000 | Ananya Roy | 1200 |
| Rooftop dinner, Udaipur | Arjun Nair | 6000 | Arjun Nair | 1200 |
| Rooftop dinner, Udaipur | Arjun Nair | 6000 | Meera Kapoor | 1200 |
| Rooftop dinner, Udaipur | Arjun Nair | 6000 | Vikram Patel | 1200 |
| Amber Fort tickets and guide | Meera Kapoor | 2500 | Aarav Sharma | 500 |
| Amber Fort tickets and guide | Meera Kapoor | 2500 | Ananya Roy | 500 |
| Amber Fort tickets and guide | Meera Kapoor | 2500 | Arjun Nair | 500 |
| Amber Fort tickets and guide | Meera Kapoor | 2500 | Meera Kapoor | 500 |
| Amber Fort tickets and guide | Meera Kapoor | 2500 | Vikram Patel | 500 |
| Lake Pichola Inn, Udaipur | Aarav Sharma | 12500 | Aarav Sharma | 2500 |
| Lake Pichola Inn, Udaipur | Aarav Sharma | 12500 | Ananya Roy | 2500 |
| Lake Pichola Inn, Udaipur | Aarav Sharma | 12500 | Arjun Nair | 2500 |
| Lake Pichola Inn, Udaipur | Aarav Sharma | 12500 | Meera Kapoor | 2500 |
| Lake Pichola Inn, Udaipur | Aarav Sharma | 12500 | Vikram Patel | 2500 |


## Q18. Travel history of one user (Aarav): trips, places and own rating

| title | start_date | status | route | rating |
|---|---|---|---|---|
| Himachal Backpacking | 2026-05-10 | completed | Shimla -> Manali -> Kasol | 5 |
| Rajasthan Heritage Tour | 2026-10-02 | completed | Jaipur -> Udaipur | 5 |
| Goa Beach Break | 2026-12-20 | planning | North Goa |  |


## Q19. Expenses bigger than the average expense (scalar subquery)

| description | amount |
|---|---|
| Flights Delhi to Goa (4 seats) | 22000 |
| Umaid Haveli, Jaipur | 15000 |
| Flights Kolkata to Bagdogra | 13000 |
| Lake Pichola Inn, Udaipur | 12500 |
| Villa advance payment | 12000 |
| Snow Valley Resorts, Manali | 9600 |
| Paragliding at Solang (3 people) | 9000 |


## Q20. Users who have never organised a trip themselves (NOT IN subquery)

| full_name | home_city |
|---|---|
| Sneha Iyer | Chennai |
| Karan Singh | Chandigarh |
| Vikram Patel | Ahmedabad |
| Meera Kapoor | Jaipur |


## Q21. Trips whose average review rating is 4.5 or more (subquery in FROM)

| title | avg_rating | reviews |
|---|---|---|
| Himachal Backpacking | 4.5 | 4 |


## Q22. Correlated subquery: each member's share of a trip vs the trip average

| trip | full_name | total_share |
|---|---|---|
| Himachal Backpacking | Aarav Sharma | 9600 |
| Himachal Backpacking | Priya Das | 9600 |
| Himachal Backpacking | Sneha Iyer | 9600 |


## Q23. Pending balances: who still owes money and who should receive it

| trip | full_name | total_paid | total_share | settled_sent | settled_received | net_balance | state |
|---|---|---|---|---|---|---|---|
| Himachal Backpacking | Sneha Iyer | 9000 | 9600 | 0 | 0 | -600 | owes |
| Himachal Backpacking | Rohan Mehta | 9600 | 6600 | 0 | 2400 | 600 | gets back |
| Goa Beach Break | Aarav Sharma | 0 | 8500 | 0 | 0 | -8500 | owes |
| Goa Beach Break | Vikram Patel | 0 | 8500 | 0 | 0 | -8500 | owes |
| Goa Beach Break | Ananya Roy | 12000 | 8500 | 0 | 0 | 3500 | gets back |
| Goa Beach Break | Priya Das | 22000 | 8500 | 0 | 0 | 13500 | gets back |
| Rajasthan Heritage Tour | Vikram Patel | 7500 | 8700 | 100 | 0 | -1100 | owes |
| Rajasthan Heritage Tour | Aarav Sharma | 12500 | 8700 | 0 | 2700 | 1100 | gets back |
| Northeast Hills | Sneha Iyer | 0 | 6500 | 0 | 0 | -6500 | owes |
| Northeast Hills | Ishita Ghosh | 13000 | 6500 | 0 | 0 | 6500 | gets back |


## Q24. Trip summary: stops, members, total spent and budget left

| trip_id | title | status | start_date | end_date | days | destinations | members | budget | total_spent | budget_left |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Himachal Backpacking | completed | 2026-05-10 | 2026-05-16 | 7 | 3 | 4 | 60000 | 35400 | 24600 |
| 6 | Munnar Monsoon Escape | cancelled | 2026-07-01 | 2026-07-04 | 4 | 1 | 1 | 30000 | 0 | 30000 |
| 5 | Rishikesh Rafting Weekend | completed | 2026-08-08 | 2026-08-10 | 3 | 1 | 3 | 15000 | 12600 | 2400 |
| 3 | Rajasthan Heritage Tour | completed | 2026-10-02 | 2026-10-07 | 6 | 2 | 5 | 55000 | 43500 | 11500 |
| 2 | Goa Beach Break | planning | 2026-12-20 | 2026-12-24 | 5 | 1 | 4 | 80000 | 34000 | 46000 |
| 4 | Northeast Hills | planning | 2027-03-15 | 2027-03-21 | 7 | 2 | 2 | 50000 | 13000 | 37000 |


## Q25a. UPDATE: Ishita accepts the Goa invitation

_Query OK, 1 row(s) affected._


## Q25b. UPDATE: the Gangtok hotel booking gets confirmed

_Query OK, 1 row(s) affected._


## Q25c. DELETE: remove declined invitations of trips that are still in planning

_Query OK, 1 row(s) affected._


## Q25d. DELETE: remove the cancelled Munnar trip; ON DELETE CASCADE

| trip_id | user_id | invite_status |
|---|---|---|
| 2 | 1 | accepted |
| 2 | 2 | accepted |
| 2 | 6 | accepted |
| 2 | 7 | accepted |
| 2 | 8 | accepted |
| 4 | 4 | accepted |
| 4 | 8 | accepted |
| 4 | 10 | pending |

| munnar_bookings_left |
|---|
| 0 |


## I. TRANSACTION: add an expense and split it

| description | full_name | share_amount |
|---|---|---|
| Mandovi sunset cruise (5 people) | Aarav Sharma | 1000 |
| Mandovi sunset cruise (5 people) | Priya Das | 1000 |
| Mandovi sunset cruise (5 people) | Ananya Roy | 1000 |
| Mandovi sunset cruise (5 people) | Vikram Patel | 1000 |
| Mandovi sunset cruise (5 people) | Ishita Ghosh | 1000 |

| typo_rows_saved |
|---|
| 0 |
