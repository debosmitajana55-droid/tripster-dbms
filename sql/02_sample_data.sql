-- =============================================================
--  Tripster: File 2 of 3: realistic sample data
--  Covers: one user in many trips, trips with many destinations,
--  expenses split among several members, partial / pending payments.
-- =============================================================
USE tripster;

-- ---------------- USERS (10 friends) ----------------
INSERT INTO users (full_name, email, phone, home_city, date_of_birth, bio) VALUES
('Aarav Sharma',  'aarav.sharma@example.com',  '9810011001', 'New Delhi', '2004-03-12', 'Loves mountains and photography'),
('Priya Das',     'priya.das@example.com',     '9830022002', 'Kolkata',   '2004-07-25', 'Beach person, plans everything'),
('Rohan Mehta',   'rohan.mehta@example.com',   '9820033003', 'Mumbai',    '2003-11-02', 'Adventure sports fan'),
('Sneha Iyer',    'sneha.iyer@example.com',    '9840044004', 'Chennai',   '2004-01-19', 'Foodie and travel blogger'),
('Karan Singh',   'karan.singh@example.com',   '9815055005', 'Chandigarh','2003-09-08', 'Trekking and rafting'),
('Ananya Roy',    'ananya.roy@example.com',    '9831066006', 'Kolkata',   '2004-05-30', 'History and heritage walks'),
('Vikram Patel',  'vikram.patel@example.com',  '9825077007', 'Ahmedabad', '2003-12-14', 'Budget traveller'),
('Ishita Ghosh',  'ishita.ghosh@example.com',  '9832088008', 'Siliguri',  '2004-02-21', 'Hills and tea gardens'),
('Arjun Nair',    'arjun.nair@example.com',    '9847099009', 'Kochi',     '2004-08-03', 'Road trips and music'),
('Meera Kapoor',  'meera.kapoor@example.com',  '9811010010', 'Jaipur',    '2003-10-27', 'Culture and shopping');

-- ---------------- DESTINATIONS ----------------
INSERT INTO destinations (name, state, category) VALUES
('Manali',     'Himachal Pradesh', 'Mountains'),   -- 1
('Kasol',      'Himachal Pradesh', 'Nature'),      -- 2
('Shimla',     'Himachal Pradesh', 'Mountains'),   -- 3
('North Goa',  'Goa',              'Beach'),       -- 4
('Rishikesh',  'Uttarakhand',      'Adventure'),   -- 5
('Jaipur',     'Rajasthan',        'Heritage'),    -- 6
('Udaipur',    'Rajasthan',        'Heritage'),    -- 7
('Darjeeling', 'West Bengal',      'Mountains'),   -- 8
('Gangtok',    'Sikkim',           'Mountains'),   -- 9
('Munnar',     'Kerala',           'Nature');      -- 10 (not visited yet)

-- ---------------- TRIPS ----------------
INSERT INTO trips (title, description, created_by, start_date, end_date, budget, status) VALUES
('Himachal Backpacking',    'Shimla -> Manali -> Kasol by road',   1, '2026-05-10', '2026-05-16', 60000, 'completed'), -- 1
('Goa Beach Break',         'New Year week in North Goa',          2, '2026-12-20', '2026-12-24', 80000, 'planning'),  -- 2
('Rajasthan Heritage Tour', 'Forts of Jaipur, lakes of Udaipur',   6, '2026-10-02', '2026-10-07', 55000, 'completed'), -- 3
('Northeast Hills',         'Darjeeling toy train and Gangtok',    8, '2027-03-15', '2027-03-21', 50000, 'planning'),  -- 4
('Rishikesh Rafting Weekend','River rafting and riverside camp',   3, '2026-08-08', '2026-08-10', 15000, 'completed'), -- 5
('Munnar Monsoon Escape',   'Tea estates in the rain',             9, '2026-07-01', '2026-07-04', 30000, 'cancelled'); -- 6

-- ---------------- TRIP_DESTINATIONS (trips with many stops) ----------------
INSERT INTO trip_destinations (trip_id, destination_id, visit_order, arrival_date, departure_date) VALUES
(1, 3, 1, '2026-05-10', '2026-05-12'),
(1, 1, 2, '2026-05-12', '2026-05-14'),
(1, 2, 3, '2026-05-14', '2026-05-16'),
(2, 4, 1, '2026-12-20', '2026-12-24'),
(3, 6, 1, '2026-10-02', '2026-10-05'),
(3, 7, 2, '2026-10-05', '2026-10-07'),
(4, 8, 1, '2027-03-15', '2027-03-18'),
(4, 9, 2, '2027-03-18', '2027-03-21'),
(5, 5, 1, '2026-08-08', '2026-08-10'),
(6, 10, 1, '2026-07-01', '2026-07-04');

-- ---------------- TRIP_MEMBERS (invitations + reviews) ----------------
-- Aarav (1) is in trips 1, 2 and 3: one user, many trips.
INSERT INTO trip_members (trip_id, user_id, invited_by, invite_status, invited_at, responded_at, rating, review) VALUES
-- Trip 1: Himachal
(1, 1, NULL, 'accepted', '2026-04-01 10:00:00', '2026-04-01 10:00:00', 5, 'Best trip ever, Kasol cafes were amazing'),
(1, 2, 1,    'accepted', '2026-04-01 10:05:00', '2026-04-01 12:30:00', 4, 'Loved Manali, bus ride was long'),
(1, 3, 1,    'accepted', '2026-04-01 10:05:00', '2026-04-02 09:10:00', 5, 'Paragliding in Solang was unreal'),
(1, 4, 1,    'accepted', '2026-04-01 10:06:00', '2026-04-01 18:45:00', 4, 'Great food, too cold at night'),
(1, 5, 1,    'declined', '2026-04-01 10:06:00', '2026-04-03 08:00:00', NULL, NULL),
-- Trip 2: Goa (planning)
(2, 2, NULL, 'accepted', '2026-11-01 09:00:00', '2026-11-01 09:00:00', NULL, NULL),
(2, 1, 2,    'accepted', '2026-11-01 09:02:00', '2026-11-01 11:00:00', NULL, NULL),
(2, 6, 2,    'accepted', '2026-11-01 09:02:00', '2026-11-02 14:20:00', NULL, NULL),
(2, 7, 2,    'accepted', '2026-11-01 09:03:00', '2026-11-03 19:00:00', NULL, NULL),
(2, 8, 2,    'pending',  '2026-11-01 09:03:00', NULL,                  NULL, NULL),
-- Trip 3: Rajasthan
(3, 6, NULL, 'accepted', '2026-09-01 08:00:00', '2026-09-01 08:00:00', 5, 'Amber Fort at sunrise!'),
(3, 7, 6,    'accepted', '2026-09-01 08:10:00', '2026-09-01 20:00:00', 4, 'Good plan, hotels were great value'),
(3, 9, 6,    'accepted', '2026-09-01 08:10:00', '2026-09-02 10:00:00', 3, 'Too hot in the afternoons'),
(3, 10, 6,   'accepted', '2026-09-01 08:11:00', '2026-09-01 08:40:00', 4, 'Shopping in Johari Bazaar was fun'),
(3, 1, 7,    'accepted', '2026-09-02 12:00:00', '2026-09-02 13:00:00', 5, 'Lake Pichola boat ride was magical'),
-- Trip 4: Northeast (planning)
(4, 8, NULL, 'accepted', '2027-01-05 10:00:00', '2027-01-05 10:00:00', NULL, NULL),
(4, 4, 8,    'accepted', '2027-01-05 10:01:00', '2027-01-06 09:00:00', NULL, NULL),
(4, 10, 8,   'pending',  '2027-01-05 10:01:00', NULL,                  NULL, NULL),
(4, 3, 8,    'declined', '2027-01-05 10:02:00', '2027-01-07 16:00:00', NULL, NULL),
-- Trip 5: Rishikesh
(5, 3, NULL, 'accepted', '2026-07-15 18:00:00', '2026-07-15 18:00:00', 4, 'Rafting was the highlight'),
(5, 5, 3,    'accepted', '2026-07-15 18:05:00', '2026-07-15 19:00:00', 5, 'Perfect weekend getaway'),
(5, 9, 3,    'accepted', '2026-07-15 18:05:00', '2026-07-16 08:30:00', 4, 'Camp food was good'),
-- Trip 6: Munnar (cancelled)
(6, 9, NULL, 'accepted', '2026-06-01 10:00:00', '2026-06-01 10:00:00', NULL, NULL),
(6, 4, 9,    'declined', '2026-06-01 10:05:00', '2026-06-02 10:00:00', NULL, NULL);

-- ---------------- ACTIVITIES (itinerary) ----------------
INSERT INTO activities (trip_id, destination_id, activity_date, start_time, title, category, est_cost) VALUES
(1, 3, '2026-05-10', '16:00:00', 'Mall Road and Ridge walk',          'sightseeing', 0),
(1, 3, '2026-05-11', '09:00:00', 'Kufri day trip',                    'sightseeing', 2000),
(1, 1, '2026-05-12', '18:00:00', 'Old Manali cafe hopping',           'food',        1500),
(1, 1, '2026-05-13', '10:00:00', 'Paragliding at Solang Valley',      'adventure',   9000),
(1, 2, '2026-05-15', '08:00:00', 'Kheerganga trek',                   'adventure',   0),
(2, 4, '2026-12-21', '11:00:00', 'Baga and Calangute beaches',        'leisure',     0),
(2, 4, '2026-12-22', '17:00:00', 'Sunset cruise on Mandovi river',    'leisure',     4000),
(2, 4, '2026-12-23', '10:00:00', 'Anjuna flea market',                'shopping',    3000),
(3, 6, '2026-10-03', '07:00:00', 'Amber Fort sunrise visit',          'sightseeing', 2500),
(3, 6, '2026-10-04', '16:00:00', 'Johari Bazaar shopping',            'shopping',    5000),
(3, 7, '2026-10-06', '17:30:00', 'Lake Pichola boat ride',            'sightseeing', 2000),
(3, 7, '2026-10-06', '20:00:00', 'Rooftop dinner by the lake',        'food',        6000),
(4, 8, '2027-03-16', '05:00:00', 'Tiger Hill sunrise',                'sightseeing', 1000),
(4, 8, '2027-03-17', '10:00:00', 'Toy train joy ride',                'leisure',     3000),
(4, 9, '2027-03-19', '08:00:00', 'Tsomgo Lake excursion',             'sightseeing', 4000),
(5, 5, '2026-08-08', '15:00:00', '16 km river rafting',               'adventure',   4500),
(5, 5, '2026-08-09', '18:00:00', 'Ganga aarti at Triveni Ghat',       'sightseeing', 0);

-- ---------------- BOOKINGS (hotels + transport) ----------------
INSERT INTO bookings (trip_id, booking_type, provider, reference_no, destination_id, from_place, to_place,
                      start_time, end_time, units, cost, status, booked_by) VALUES
(1, 'hotel', 'Hotel Willow Banks',     'HTL-SML-1001', 3,    NULL,      NULL,       '2026-05-10 14:00', '2026-05-12 11:00', 2, 6000,  'confirmed', 1), -- 1
(1, 'bus',   'HRTC Volvo',             'BUS-HR-55621', NULL, 'Delhi',   'Shimla',   '2026-05-09 21:00', '2026-05-10 06:30', 4, 4800,  'confirmed', 2), -- 2
(1, 'hotel', 'Snow Valley Resorts',    'HTL-MNL-2207', 1,    NULL,      NULL,       '2026-05-12 13:00', '2026-05-14 11:00', 2, 9600,  'confirmed', 3), -- 3
(1, 'cab',   'Himalayan Cabs',         'CAB-KSL-0412', NULL, 'Manali',  'Kasol',    '2026-05-14 10:00', '2026-05-14 14:00', 1, 2800,  'confirmed', 2), -- 4
(2, 'flight','IndiGo 6E-2134',         'PNR-6E-QX7K2', NULL, 'Delhi',   'Goa',      '2026-12-20 06:00', '2026-12-20 08:35', 4, 22000, 'confirmed', 2), -- 5
(2, 'hotel', 'Casa Anjuna Villa',      'HTL-GOA-7781', 4,    NULL,      NULL,       '2026-12-20 12:00', '2026-12-24 11:00', 1, 12000, 'confirmed', 6), -- 6
(3, 'train', 'Indian Railways 12958',  'PNR-24518839', NULL, 'Delhi',   'Jaipur',   '2026-10-02 06:05', '2026-10-02 10:35', 5, 7500,  'confirmed', 7), -- 7
(3, 'hotel', 'Umaid Haveli',           'HTL-JPR-3310', 6,    NULL,      NULL,       '2026-10-02 12:00', '2026-10-05 11:00', 3, 15000, 'confirmed', 6), -- 8
(3, 'hotel', 'Lake Pichola Inn',       'HTL-UDR-5120', 7,    NULL,      NULL,       '2026-10-05 13:00', '2026-10-07 11:00', 3, 12500, 'confirmed', 1), -- 9
(4, 'flight','SpiceJet SG-283',        'PNR-SG-LM42P', NULL, 'Kolkata', 'Bagdogra', '2027-03-15 07:40', '2027-03-15 08:50', 2, 13000, 'confirmed', 8), -- 10
(4, 'hotel', 'Mayfair Spa Resort',     'HTL-GTK-9902', 9,    NULL,      NULL,       '2027-03-18 13:00', '2027-03-21 11:00', 1, 18000, 'pending',   8), -- 11
(5, 'hotel', 'Ganga Riverside Camp',   'CMP-RSK-0808', 5,    NULL,      NULL,       '2026-08-08 12:00', '2026-08-10 10:00', 2, 6000,  'confirmed', 3), -- 12
(5, 'bus',   'Uttarakhand Roadways',   'BUS-UK-77120', NULL, 'Delhi',   'Rishikesh','2026-08-07 22:00', '2026-08-08 05:30', 3, 2100,  'confirmed', 9), -- 13
(6, 'hotel', 'Tea Valley Resort',      'HTL-MNR-1150', 10,   NULL,      NULL,       '2026-07-01 12:00', '2026-07-04 11:00', 1, 9000,  'cancelled', 9); -- 14

-- ---------------- EXPENSES (who paid) ----------------
INSERT INTO expenses (trip_id, paid_by, booking_id, category, description, amount, expense_date) VALUES
-- Trip 1 (members 1,2,3,4)
(1, 1, 1,    'stay',      'Hotel Willow Banks, Shimla',       6000,  '2026-05-10'), -- 1
(1, 2, 2,    'transport', 'Volvo bus Delhi to Shimla',        4800,  '2026-05-09'), -- 2
(1, 3, 3,    'stay',      'Snow Valley Resorts, Manali',      9600,  '2026-05-12'), -- 3
(1, 4, NULL, 'activity',  'Paragliding at Solang (3 people)', 9000,  '2026-05-13'), -- 4
(1, 1, NULL, 'food',      'Cafes and dinners in Kasol',       3200,  '2026-05-15'), -- 5
(1, 2, 4,    'transport', 'Cab Manali to Kasol',              2800,  '2026-05-14'), -- 6
-- Trip 2 (members 2,1,6,7)
(2, 2, 5,    'transport', 'Flights Delhi to Goa (4 seats)',   22000, '2026-11-05'), -- 7
(2, 6, 6,    'stay',      'Villa advance payment',            12000, '2026-11-06'), -- 8
-- Trip 3 (members 6,7,9,10,1)
(3, 7, 7,    'transport', 'Train Delhi to Jaipur',            7500,  '2026-10-02'), -- 9
(3, 6, 8,    'stay',      'Umaid Haveli, Jaipur',             15000, '2026-10-02'), -- 10
(3, 9, NULL, 'food',      'Rooftop dinner, Udaipur',          6000,  '2026-10-06'), -- 11
(3, 10, NULL,'activity',  'Amber Fort tickets and guide',     2500,  '2026-10-03'), -- 12
(3, 1, 9,    'stay',      'Lake Pichola Inn, Udaipur',        12500, '2026-10-05'), -- 13
-- Trip 4 (members 8,4)
(4, 8, 10,   'transport', 'Flights Kolkata to Bagdogra',      13000, '2027-01-10'), -- 14
-- Trip 5 (members 3,5,9)
(5, 5, NULL, 'activity',  'River rafting (3 people)',         4500,  '2026-08-08'), -- 15
(5, 3, 12,   'stay',      'Ganga Riverside Camp',             6000,  '2026-08-08'), -- 16
(5, 9, 13,   'transport', 'Bus Delhi to Rishikesh',           2100,  '2026-08-07'); -- 17

-- ---------------- EXPENSE_SHARES (who owes what) ----------------
INSERT INTO expense_shares (expense_id, user_id, share_amount) VALUES
(1,1,1500),(1,2,1500),(1,3,1500),(1,4,1500),
(2,1,1200),(2,2,1200),(2,3,1200),(2,4,1200),
(3,1,2400),(3,2,2400),(3,3,2400),(3,4,2400),
(4,1,3000),(4,2,3000),(4,4,3000),            -- Rohan (3) skipped paragliding
(5,1,800),(5,2,800),(5,3,800),(5,4,800),
(6,1,700),(6,2,700),(6,3,700),(6,4,700),
(7,2,5500),(7,1,5500),(7,6,5500),(7,7,5500),
(8,2,3000),(8,1,3000),(8,6,3000),(8,7,3000),
(9,6,1500),(9,7,1500),(9,9,1500),(9,10,1500),(9,1,1500),
(10,6,3000),(10,7,3000),(10,9,3000),(10,10,3000),(10,1,3000),
(11,6,1200),(11,7,1200),(11,9,1200),(11,10,1200),(11,1,1200),
(12,6,500),(12,7,500),(12,9,500),(12,10,500),(12,1,500),
(13,6,2500),(13,7,2500),(13,9,2500),(13,10,2500),(13,1,2500),
(14,8,6500),(14,4,6500),
(15,3,1500),(15,5,1500),(15,9,1500),
(16,3,2000),(16,5,2000),(16,9,2000),
(17,3,700),(17,5,700),(17,9,700);

-- ---------------- SETTLEMENTS (paying each other back) ----------------
INSERT INTO settlements (trip_id, from_user, to_user, amount, method, paid_on) VALUES
(1, 2, 3, 2000, 'UPI',  '2026-05-18'),
(1, 1, 3, 400,  'UPI',  '2026-05-18'),   -- Sneha (4) still owes 600
(3, 10, 6, 6200,'bank_transfer', '2026-10-09'),
(3, 9, 1, 2700, 'UPI',  '2026-10-10'),
(3, 7, 6, 100,  'cash', '2026-10-07'),   -- Vikram (7) still owes 1100
(5, 9, 3, 1800, 'UPI',  '2026-08-11'),
(5, 9, 5, 300,  'UPI',  '2026-08-11');
