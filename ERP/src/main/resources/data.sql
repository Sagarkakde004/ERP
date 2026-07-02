-- ============================================================
-- CaterPro ERP - Seed Data
-- Run after schema is created. Uses ON CONFLICT DO NOTHING for idempotency.
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- USERS (BCrypt hashed passwords)
-- admin123    → $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
-- manager123  → $2a$10$8K1p/a0dL1LXMIgoEDFrwOe4zrPW8LLuaVKLFBnU2p3PlFoZjGxi2
-- staff123    → $2a$10$GkMBaAEhfcPmPcBiGEiALePQXB5UNmWlTBIQXREDIgX.ABHqvOPEa
-- ─────────────────────────────────────────────────────────────
INSERT INTO users (username, password, full_name, email, role) VALUES
  ('admin',   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Admin User',   'admin@caterpro.in',   'ADMIN'),
  ('manager', '$2a$10$8K1p/a0dL1LXMIgoEDFrwOe4zrPW8LLuaVKLFBnU2p3PlFoZjGxi2', 'Rahul Sharma', 'rahul@caterpro.in',   'MANAGER'),
  ('staff',   '$2a$10$GkMBaAEhfcPmPcBiGEiALePQXB5UNmWlTBIQXREDIgX.ABHqvOPEa', 'Priya Patel',  'priya@caterpro.in',   'STAFF')
ON CONFLICT (username) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- CUSTOMERS
-- ─────────────────────────────────────────────────────────────
INSERT INTO customers (name, phone, email, address, city, type, notes, total_events) VALUES
  ('Rajesh Kumar',    '9876543210', 'rajesh@email.com',  '123 MG Road, Latur, MH 413512',        'Latur',     'Regular',   'Prefers vegetarian menu', 3),
  ('Sunita Deshmukh', '9765432109', 'sunita@email.com',  '45 Civil Lines, Latur, MH 413512',      'Latur',     'VIP',       'Premium client',          7),
  ('Anil Patil',      '9654321098', 'anil@email.com',    '78 Station Road, Osmanabad, MH 413501', 'Osmanabad', 'Regular',   '',                        1),
  ('Kavita Jadhav',   '9543210987', 'kavita@email.com',  '12 Parvati Nagar, Latur, MH 413512',    'Latur',     'Corporate', 'Corporate events only',   5)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- EVENTS
-- ─────────────────────────────────────────────────────────────
INSERT INTO events (name, customer_id, type, date, venue, guest_count, status, budget, paid, balance, notes)
SELECT 'Kumar Wedding Reception', c.id, 'Wedding', '2025-02-14',
       'Garden Palace, Latur', 500, 'confirmed', 250000, 180000, 70000,
       'Full wedding reception with dinner'
FROM customers c WHERE c.name = 'Rajesh Kumar'
ON CONFLICT DO NOTHING;

INSERT INTO events (name, customer_id, type, date, venue, guest_count, status, budget, paid, balance, notes)
SELECT 'Deshmukh Anniversary Party', c.id, 'Anniversary', '2025-03-20',
       'Hotel Sai Palace, Latur', 200, 'confirmed', 145250, 145250, 0,
       'Anniversary celebration'
FROM customers c WHERE c.name = 'Sunita Deshmukh'
ON CONFLICT DO NOTHING;

INSERT INTO events (name, customer_id, type, date, venue, guest_count, status, budget, paid, balance, notes)
SELECT 'Patil Engagement', c.id, 'Engagement', '2025-04-10',
       'Crystal Hall, Osmanabad', 300, 'pending', 180000, 0, 0, ''
FROM customers c WHERE c.name = 'Anil Patil'
ON CONFLICT DO NOTHING;

INSERT INTO events (name, customer_id, type, date, venue, guest_count, status, budget, paid, balance, notes)
SELECT 'TechCorp Annual Dinner', c.id, 'Corporate', '2025-05-15',
       'Convention Centre, Latur', 150, 'confirmed', 95000, 50000, 45000,
       'Corporate annual dinner'
FROM customers c WHERE c.name = 'Kavita Jadhav'
ON CONFLICT DO NOTHING;

INSERT INTO events (name, customer_id, type, date, venue, guest_count, status, budget, paid, balance, notes)
SELECT 'Sharma Birthday Celebration', c.id, 'Birthday', '2025-06-22',
       'Rooftop Garden, Latur', 100, 'pending', 45000, 0, 0,
       '50th birthday bash'
FROM customers c WHERE c.name = 'Rajesh Kumar'
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- DEFAULT PACKAGES
-- ─────────────────────────────────────────────────────────────
INSERT INTO packages (id, name, base_rate) VALUES
  (1, 'Package 1', 100.00),
  (2, 'Package 2', 150.00),
  (3, 'Package 3', 200.00),
  (4, 'Package 4', 250.00)
ON CONFLICT (id) DO NOTHING;

-- Override sequence after manual inserts
SELECT setval('packages_id_seq', 5, false);

-- Package 1 sections
INSERT INTO package_sections (package_id, title, sort_order) VALUES (1, 'Menu', 1)
ON CONFLICT DO NOTHING;

-- Package 1 items
INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord
FROM package_sections s,
  (VALUES ('Phulka Roti',1),('Jeera Rice',2),('Dal Fry',3),('Masala Baingan (Brinjal Curry)',4),
          ('Masala Chana',5),('Dahi Vada',6),('Gulab Jamun',7),('Papad',8),
          ('Moong Pakoda',9),('Salad',10),('Mineral Water',11)) AS v(name,ord)
WHERE s.package_id = 1
ON CONFLICT DO NOTHING;

-- Package 2 sections
INSERT INTO package_sections (package_id, title, sort_order) VALUES
  (2, 'Main Course', 1),(2, 'Extras', 2),(2, 'Live Counters', 3),(2, 'Starters', 4)
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES ('Phulka Roti / Palak Puri',1),('Green Peas Rice',2),('Dal Tadka',3),
          ('Matar Paneer',4),('Mixed Vegetable',5),('Gulab Jamun / Kala Jamun',6),
          ('Moong Dal Halwa',7),('Dahi Bhalla',8),('Roasted Papad',9)) AS v(name,ord)
WHERE s.package_id = 2 AND s.title = 'Main Course'
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES ('Aloo Bonda / Kachori',1),('Salad',2),('Noodles',3)) AS v(name,ord)
WHERE s.package_id = 2 AND s.title = 'Extras'
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES ('Bhel Puri',1),('Pani Puri',2)) AS v(name,ord)
WHERE s.package_id = 2 AND s.title = 'Live Counters'
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES ('Tomato Soup',1),('Hara Bhara Kebab',2),('Mineral Water',3),
          ('Starter-Dinner Table Service',4)) AS v(name,ord)
WHERE s.package_id = 2 AND s.title = 'Starters'
ON CONFLICT DO NOTHING;

-- Package 3 sections
INSERT INTO package_sections (package_id, title, sort_order) VALUES
  (3, 'Starters', 1),(3, 'Main Course', 2)
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES ('Tomato Soup',1),('Crispy Veg',2),('Chilli Paneer',3)) AS v(name,ord)
WHERE s.package_id = 3 AND s.title = 'Starters'
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES
    ('Phulka Roti (Live)',1),('Masala Puri / Palak Puri',2),('Tandoori Roti',3),
    ('Pulao Rice',4),('Steam Rice',5),('Dal Tadka (Live)',6),('Paneer Tikka Masala',7),
    ('Kadai Paneer',8),('Dum Aloo / Veg Egg Curry',9),('Veg Kolhapuri / Mung Dumpling Curry',10),
    ('Gatte Ki Sabzi',11),('Butter Naan',12),('Papad (Roasted)',13),('Raj Bhog Dahi Vada',14),
    ('Noodles',15),('Fruit Custard',16),('Haldiram Pani Puri',17),('Ice Cream',18),
    ('Assorted Pickles',19),('Starter-Dinner Table Service',20),('Mineral Water',21)
  ) AS v(name,ord)
WHERE s.package_id = 3 AND s.title = 'Main Course'
ON CONFLICT DO NOTHING;

-- Package 4 sections
INSERT INTO package_sections (package_id, title, sort_order) VALUES
  (4, 'Starters', 1),(4, 'Main Course', 2),(4, 'Desserts & Extras', 3)
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES ('Tomato Soup / Pineapple Soup',1),('Crispy Veg Cutlet',2),
          ('Paneer Tikka',3),('Veg Lollipop',4)) AS v(name,ord)
WHERE s.package_id = 4 AND s.title = 'Starters'
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES
    ('Phulka Roti (Live)',1),('Butter Naan',2),('Tandoori Roti',3),('Paratha',4),
    ('Green Peas Rice',5),('Chana Pulao',6),('Dal Makhani (Live)',7),('Dal Fry',8),
    ('Paneer Handi / Kadhai Paneer',9),('Gatte Ki Sabzi / Kashmiri Dum Aloo',10)
  ) AS v(name,ord)
WHERE s.package_id = 4 AND s.title = 'Main Course'
ON CONFLICT DO NOTHING;

INSERT INTO package_items (section_id, name, extra_cost, sort_order)
SELECT s.id, v.name, 0, v.ord FROM package_sections s,
  (VALUES
    ('Dry Fruit Kheer',1),('Fruit Custard',2),('Raj Bhog Dahi Vada',3),('Fruit Salad',4),
    ('Ice Cream',5),('Assorted Pickles',6),('Roasted Papad',7),('Vegetable Salad',8),
    ('Pickles',9),('Paneer Tikka',10),('Starter-Dinner Table Service',11)
  ) AS v(name,ord)
WHERE s.package_id = 4 AND s.title = 'Desserts & Extras'
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- STAFF
-- ─────────────────────────────────────────────────────────────
INSERT INTO staff (name, phone, email, role, department, salary, join_date, status) VALUES
  ('Mohammed Qureshi', '9876501234', 'qureshi@email.com', 'Head Chef',         'Kitchen',    35000, '2022-06-01', 'active'),
  ('Suresh Waghmare',  '9765012345', 'suresh@email.com',  'Sous Chef',         'Kitchen',    25000, '2023-01-15', 'active'),
  ('Lalita Kamble',    '9654123456', 'lalita@email.com',  'Event Coordinator', 'Operations', 22000, '2023-04-10', 'active'),
  ('Prakash Gaikwad',  '9543234567', 'prakash@email.com', 'Waiter Supervisor', 'Service',    18000, '2023-07-20', 'active'),
  ('Sneha Thorat',     '9432345678', 'sneha@email.com',   'Accounts Manager',  'Finance',    28000, '2022-09-05', 'active'),
  ('Raju Kale',        '9321456789', 'raju@email.com',    'Driver',            'Logistics',  15000, '2024-01-10', 'inactive')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- QUOTATIONS
-- ─────────────────────────────────────────────────────────────
INSERT INTO quotations (qno, customer_id, event_id, date, valid_till, status,
                        discount, subtotal, discount_amount, tax_amount, grand_total, notes)
SELECT 'Q-2025-001', c.id, e.id, '2025-01-20', '2025-02-01', 'approved',
       5, 237500, 11875, 11281, 236906, 'Special discount applied for VIP customer'
FROM customers c, events e
WHERE c.name = 'Rajesh Kumar' AND e.name = 'Kumar Wedding Reception'
ON CONFLICT (qno) DO NOTHING;

INSERT INTO quotations (qno, customer_id, event_id, date, valid_till, status,
                        discount, subtotal, discount_amount, tax_amount, grand_total, notes)
SELECT 'Q-2025-002', c.id, e.id, '2025-02-15', '2025-03-01', 'sent',
       0, 151500, 0, 7575, 159075, ''
FROM customers c, events e
WHERE c.name = 'Sunita Deshmukh' AND e.name = 'Deshmukh Anniversary Party'
ON CONFLICT (qno) DO NOTHING;

INSERT INTO quotations (qno, customer_id, event_id, date, valid_till, status,
                        discount, subtotal, discount_amount, tax_amount, grand_total, notes)
SELECT 'Q-2025-003', c.id, e.id, '2025-03-05', '2025-03-20', 'draft',
       0, 150000, 0, 12900, 162900, 'Awaiting customer confirmation'
FROM customers c, events e
WHERE c.name = 'Anil Patil' AND e.name = 'Patil Engagement'
ON CONFLICT (qno) DO NOTHING;

-- Quotation items - Q-2025-001
INSERT INTO quotation_items (quotation_id, description, quantity, unit, rate, tax_percent, amount, sort_order)
SELECT q.id, v.description, v.qty, v.unit, v.rate, v.tax, v.qty * v.rate, v.ord
FROM quotations q,
  (VALUES
    ('Vegetarian Thali (500 pax)', 500, 'plate',   350,  5, 1),
    ('Welcome Drinks',             500, 'glass',    50,   5, 2),
    ('Dessert Counter',              1, 'lumpsum', 25000, 18, 3),
    ('Decoration & Setup',          1, 'lumpsum', 35000, 18, 4)
  ) AS v(description, qty, unit, rate, tax, ord)
WHERE q.qno = 'Q-2025-001'
ON CONFLICT DO NOTHING;

-- Quotation items - Q-2025-002
INSERT INTO quotation_items (quotation_id, description, quantity, unit, rate, tax_percent, amount, sort_order)
SELECT q.id, v.description, v.qty, v.unit, v.rate, v.tax, v.qty * v.rate, v.ord
FROM quotations q,
  (VALUES
    ('Non-Veg Dinner (200 pax)', 200, 'plate',   550,  5, 1),
    ('Starters & Snacks',        200, 'plate',   150,  5, 2),
    ('Floral Decoration',          1, 'lumpsum', 20000, 18, 3)
  )AS v(description, qty, unit, rate, tax, ord)
WHERE q.qno = 'Q-2025-002'
ON CONFLICT DO NOTHING;

-- Quotation items - Q-2025-003
INSERT INTO quotation_items (quotation_id, description, quantity, unit, rate, tax_percent, amount, sort_order)
SELECT q.id, v.description, v.qty, v.unit, v.rate, v.tax, v.qty * v.rate, v.ord
FROM quotations q,
  (VALUES
    ('Veg Buffet (300 pax)', 300, 'plate',   400,  5, 1),
    ('Ring Ceremony Setup',    1, 'lumpsum', 15000, 18, 2),
    ('Photography',            1, 'day',     15000, 18, 3)
  ) AS v(description, qty, unit, rate, tax, ord)
WHERE q.qno = 'Q-2025-003'
ON CONFLICT DO NOTHING;

-- Link approved quotation to event
UPDATE events SET quotation_id = (SELECT id FROM quotations WHERE qno = 'Q-2025-001')
WHERE name = 'Kumar Wedding Reception' AND quotation_id IS NULL;

-- ─────────────────────────────────────────────────────────────
-- INVOICES
-- ─────────────────────────────────────────────────────────────
INSERT INTO invoices (inv_no, customer_id, event_id, quotation_id, date, due_date,
                      status, discount, subtotal, discount_amount, tax_amount,
                      grand_total, paid_amount, notes)
SELECT 'INV-2025-001', c.id, e.id, q.id,
       '2025-02-14', '2025-03-14', 'partial',
       5, 237500, 11875, 11281, 236906, 180000, 'Balance due after event'
FROM customers c
JOIN events e     ON e.name = 'Kumar Wedding Reception'
JOIN quotations q ON q.qno  = 'Q-2025-001'
WHERE c.name = 'Rajesh Kumar'
ON CONFLICT (inv_no) DO NOTHING;

INSERT INTO invoices (inv_no, customer_id, event_id, quotation_id, date, due_date,
                      status, discount, subtotal, discount_amount, tax_amount,
                      grand_total, paid_amount, notes)
SELECT 'INV-2025-002', c.id, e.id, q.id,
       '2025-03-20', '2025-04-20', 'paid',
       0, 151500, 0, 7575, 159075, 159075, ''
FROM customers c
JOIN events e     ON e.name = 'Deshmukh Anniversary Party'
JOIN quotations q ON q.qno  = 'Q-2025-002'
WHERE c.name = 'Sunita Deshmukh'
ON CONFLICT (inv_no) DO NOTHING;

INSERT INTO invoices (inv_no, customer_id, event_id, date, due_date,
                      status, discount, subtotal, discount_amount, tax_amount,
                      grand_total, paid_amount, notes)
SELECT 'INV-2025-003', c.id, e.id,
       '2025-05-15', '2025-06-15', 'unpaid',
       10, 115500, 11550, 5197, 109147, 0, 'Net 30 payment terms'
FROM customers c
JOIN events e ON e.name = 'TechCorp Annual Dinner'
WHERE c.name = 'Kavita Jadhav'
ON CONFLICT (inv_no) DO NOTHING;

-- Invoice items - INV-2025-001
INSERT INTO invoice_items (invoice_id, description, quantity, unit, rate, tax_percent, amount, sort_order)
SELECT i.id,v.description, v.qty, v.unit, v.rate, v.tax, v.qty * v.rate, v.ord
FROM invoices i,
  (VALUES
    ('Vegetarian Thali (500 pax)', 500, 'plate',   350,  5, 1),
    ('Welcome Drinks',             500, 'glass',    50,   5, 2),
    ('Dessert Counter',              1, 'lumpsum', 25000, 18, 3),
    ('Decoration & Setup',          1, 'lumpsum', 35000, 18, 4)
  )AS v(description, qty, unit, rate, tax, ord)
WHERE i.inv_no = 'INV-2025-001'
ON CONFLICT DO NOTHING;

-- Invoice items - INV-2025-002
INSERT INTO invoice_items (invoice_id, description, quantity, unit, rate, tax_percent, amount, sort_order)
SELECT i.id,v.description, v.qty, v.unit, v.rate, v.tax, v.qty * v.rate, v.ord
FROM invoices i,
  (VALUES
    ('Non-Veg Dinner (200 pax)', 200, 'plate',   550,  5, 1),
    ('Starters & Snacks',        200, 'plate',   150,  5, 2),
    ('Floral Decoration',          1, 'lumpsum', 20000, 18, 3)
  )AS v(description, qty, unit, rate, tax, ord)
WHERE i.inv_no = 'INV-2025-002'
ON CONFLICT DO NOTHING;

-- Invoice items - INV-2025-003
INSERT INTO invoice_items (invoice_id, description, quantity, unit, rate, tax_percent, amount, sort_order)
SELECT i.id, v.description, v.qty, v.unit, v.rate, v.tax, v.qty * v.rate, v.ord
FROM invoices i,
  (VALUES
    ('Corporate Dinner Package (150 pax)', 150, 'plate', 650, 5, 1),
    ('Welcome Cocktails',                  150, 'glass', 120, 5, 2)
  ) AS v(description, qty, unit, rate, tax, ord)
WHERE i.inv_no = 'INV-2025-003'
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- PAYMENTS
-- ─────────────────────────────────────────────────────────────
INSERT INTO payments (invoice_id, invoice_no, customer_id, event_id, amount, method, date, reference, notes)
SELECT i.id, 'INV-2025-001', c.id, e.id,
       100000, 'Bank Transfer', '2025-02-10', 'TXN001234', 'Advance payment'
FROM invoices i
JOIN customers c ON c.name = 'Rajesh Kumar'
JOIN events   e  ON e.name = 'Kumar Wedding Reception'
WHERE i.inv_no = 'INV-2025-001'
ON CONFLICT DO NOTHING;

INSERT INTO payments (invoice_id, invoice_no, customer_id, event_id, amount, method, date, reference, notes)
SELECT i.id, 'INV-2025-001', c.id, e.id,
       80000, 'Cash', '2025-02-14', 'CASH001', 'Day of event payment'
FROM invoices i
JOIN customers c ON c.name = 'Rajesh Kumar'
JOIN events   e  ON e.name = 'Kumar Wedding Reception'
WHERE i.inv_no = 'INV-2025-001'
ON CONFLICT DO NOTHING;

INSERT INTO payments (invoice_id, invoice_no, customer_id, event_id, amount, method, date,
                      reference, notes, is_auto_created)
SELECT i.id, 'INV-2025-002', c.id, e.id,
       159075, 'Online Transfer', '2025-03-25', 'UPI987654', 'Full payment via UPI', true
FROM invoices i
JOIN customers c ON c.name = 'Sunita Deshmukh'
JOIN events   e  ON e.name = 'Deshmukh Anniversary Party'
WHERE i.inv_no = 'INV-2025-002'
ON CONFLICT DO NOTHING;

INSERT INTO payments (invoice_id, invoice_no, customer_id, event_id, amount, method, date, reference, notes)
SELECT i.id, 'INV-2025-003', c.id, e.id,
       50000, 'Cheque', '2025-05-10', 'CHQ445566', 'Advance cheque'
FROM invoices i
JOIN customers c ON c.name = 'Kavita Jadhav'
JOIN events   e  ON e.name = 'TechCorp Annual Dinner'
WHERE i.inv_no = 'INV-2025-003'
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- ACCOUNTS
-- ─────────────────────────────────────────────────────────────
INSERT INTO accounts (type, category, description, amount, date, reference, invoice_id, is_auto_created)
SELECT 'income', 'Catering Revenue', 'Kumar Wedding - Advance Payment',
       100000, '2025-02-10', 'INV-2025-001', i.id, false
FROM invoices i WHERE i.inv_no = 'INV-2025-001'
ON CONFLICT DO NOTHING;

INSERT INTO accounts (type, category, description, amount, date, reference, invoice_id, is_auto_created)
SELECT 'income', 'Catering Revenue', 'Kumar Wedding - Day of Event Payment',
       80000, '2025-02-14', 'INV-2025-001', i.id, false
FROM invoices i WHERE i.inv_no = 'INV-2025-001'
ON CONFLICT DO NOTHING;

INSERT INTO accounts (type, category, description, amount, date, reference, invoice_id, is_auto_created)
SELECT 'income', 'Catering Revenue', 'Deshmukh Anniversary - Full Payment',
       159075, '2025-03-25', 'INV-2025-002', i.id, true
FROM invoices i WHERE i.inv_no = 'INV-2025-002'
ON CONFLICT DO NOTHING;

INSERT INTO accounts (type, category, description, amount, date, reference, is_auto_created)
VALUES
  ('expense', 'Raw Materials', 'Vegetables & Groceries - February batch', 45000,  '2025-02-12', 'PO-001',      false),
  ('expense', 'Salaries',      'Staff Salary - February 2025',            143000, '2025-02-28', 'SAL-FEB-25',  false),
  ('expense', 'Utilities',     'Electricity & Gas - February',             18500,  '2025-02-28', 'UTIL-001',    false),
  ('expense', 'Equipment',     'New cooking equipment',                    85000,  '2025-03-15', 'EQ-001',      false),
  ('expense', 'Raw Materials', 'Spices & Dry goods - March',               32000,  '2025-03-10', 'PO-002',      false)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- NUMBER SEQUENCES
-- ─────────────────────────────────────────────────────────────
INSERT INTO number_sequences (prefix, year, last_number) VALUES
  ('Q',   2025, 3),
  ('INV', 2025, 3),
  ('PKG', 2025, 0)
ON CONFLICT (prefix) DO UPDATE
  SET last_number = EXCLUDED.last_number,
      year        = EXCLUDED.year;