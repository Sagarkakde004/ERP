-- ============================================================
-- CaterPro ERP - Complete PostgreSQL Schema
-- ============================================================

-- ─────────────────────────────────────────
-- USERS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id          BIGSERIAL PRIMARY KEY,
    username    VARCHAR(50)  UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,
    full_name   VARCHAR(100),
    email       VARCHAR(100),
    role        VARCHAR(20)  NOT NULL DEFAULT 'STAFF'
                    CHECK (role IN ('ADMIN','MANAGER','STAFF')),
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- CUSTOMERS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    phone         VARCHAR(15)  NOT NULL,
    email         VARCHAR(100),
    address       TEXT,
    city          VARCHAR(50),
    type          VARCHAR(20)  NOT NULL DEFAULT 'Regular'
                      CHECK (type IN ('Regular','VIP','Corporate')),
    notes         TEXT,
    total_events  INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_name  ON customers (name);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers (phone);
CREATE INDEX IF NOT EXISTS idx_customers_type  ON customers (type);

-- ─────────────────────────────────────────
-- EVENTS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS events (
    id             BIGSERIAL PRIMARY KEY,
    name           VARCHAR(200) NOT NULL,
    customer_id    BIGINT       NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    type           VARCHAR(30)  NOT NULL DEFAULT 'Wedding'
                       CHECK (type IN ('Wedding','Engagement','Anniversary','Birthday','Corporate','Social','Other')),
    date           DATE         NOT NULL,
    venue          VARCHAR(200),
    guest_count    INT          DEFAULT 0,
    status         VARCHAR(20)  NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending','confirmed','completed','cancelled')),
    budget         NUMERIC(12,2) NOT NULL DEFAULT 0,
    paid           NUMERIC(12,2) NOT NULL DEFAULT 0,
    balance        NUMERIC(12,2) NOT NULL DEFAULT 0,
    quotation_id   BIGINT,
    notes          TEXT,
    created_at     TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_customer_id ON events (customer_id);
CREATE INDEX IF NOT EXISTS idx_events_status      ON events (status);
CREATE INDEX IF NOT EXISTS idx_events_date        ON events (date);

-- ─────────────────────────────────────────
-- PACKAGES (default templates)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS packages (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    base_rate   NUMERIC(10,2) NOT NULL,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS package_sections (
    id          BIGSERIAL PRIMARY KEY,
    package_id  BIGINT       NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
    title       VARCHAR(100),
    sort_order  INT          NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_pkg_sections_pkg ON package_sections (package_id);

CREATE TABLE IF NOT EXISTS package_items (
    id          BIGSERIAL PRIMARY KEY,
    section_id  BIGINT       NOT NULL REFERENCES package_sections(id) ON DELETE CASCADE,
    name        VARCHAR(200) NOT NULL,
    extra_cost  NUMERIC(8,2) NOT NULL DEFAULT 0,
    sort_order  INT          NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_pkg_items_section ON package_items (section_id);

-- ─────────────────────────────────────────
-- SAVED PACKAGES (event-specific selections)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS saved_packages (
    id            BIGSERIAL PRIMARY KEY,
    pkg_no        VARCHAR(20)  UNIQUE,
    package_id    BIGINT       REFERENCES packages(id) ON DELETE SET NULL,
    package_name  VARCHAR(150) NOT NULL,
    event_id      BIGINT       NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    customer_id   BIGINT       NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    per_plate     NUMERIC(10,2) NOT NULL,
    guest_count   INT          NOT NULL DEFAULT 0,
    total         NUMERIC(12,2) NOT NULL DEFAULT 0,
    is_customized BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_pkg_event    ON saved_packages (event_id);
CREATE INDEX IF NOT EXISTS idx_saved_pkg_customer ON saved_packages (customer_id);

CREATE TABLE IF NOT EXISTS saved_package_sections (
    id               BIGSERIAL PRIMARY KEY,
    saved_package_id BIGINT       NOT NULL REFERENCES saved_packages(id) ON DELETE CASCADE,
    title            VARCHAR(100),
    sort_order       INT          NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_saved_pkg_sections ON saved_package_sections (saved_package_id);

CREATE TABLE IF NOT EXISTS saved_package_items (
    id         BIGSERIAL PRIMARY KEY,
    section_id BIGINT       NOT NULL REFERENCES saved_package_sections(id) ON DELETE CASCADE,
    name       VARCHAR(200) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_saved_pkg_items ON saved_package_items (section_id);

-- ─────────────────────────────────────────
-- QUOTATIONS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quotations (
    id              BIGSERIAL PRIMARY KEY,
    qno             VARCHAR(30)  UNIQUE NOT NULL,
    customer_id     BIGINT       NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    event_id        BIGINT       NOT NULL REFERENCES events(id)    ON DELETE RESTRICT,
    date            DATE,
    valid_till      DATE,
    status          VARCHAR(20)  NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','sent','approved','rejected')),
    discount        NUMERIC(5,2) NOT NULL DEFAULT 0,
    subtotal        NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
    grand_total     NUMERIC(12,2) NOT NULL DEFAULT 0,
    notes           TEXT,
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quotations_customer_id ON quotations (customer_id);
CREATE INDEX IF NOT EXISTS idx_quotations_event_id    ON quotations (event_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status      ON quotations (status);

CREATE TABLE IF NOT EXISTS quotation_items (
    id            BIGSERIAL PRIMARY KEY,
    quotation_id  BIGINT        NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
    description   VARCHAR(500)  NOT NULL,
    quantity      NUMERIC(10,2) NOT NULL DEFAULT 1,
    unit          VARCHAR(30),
    rate          NUMERIC(10,2) NOT NULL DEFAULT 0,
    tax_percent   NUMERIC(5,2)  NOT NULL DEFAULT 0,
    amount        NUMERIC(12,2) NOT NULL DEFAULT 0,
    sort_order    INT           NOT NULL DEFAULT 0,
    -- Package metadata (nullable — only set for package line items)
    is_pkg        BOOLEAN       DEFAULT FALSE,
    pkg_id        BIGINT        REFERENCES saved_packages(id) ON DELETE SET NULL,
    pkg_name      VARCHAR(150)
);

CREATE INDEX IF NOT EXISTS idx_quot_items_quot ON quotation_items (quotation_id);

-- ─────────────────────────────────────────
-- INVOICES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS invoices (
    id              BIGSERIAL PRIMARY KEY,
    inv_no          VARCHAR(30)   UNIQUE NOT NULL,
    customer_id     BIGINT        NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    event_id        BIGINT        NOT NULL REFERENCES events(id)    ON DELETE RESTRICT,
    quotation_id    BIGINT        REFERENCES quotations(id)         ON DELETE SET NULL,
    date            DATE,
    due_date        DATE,
    status          VARCHAR(20)   NOT NULL DEFAULT 'unpaid'
                        CHECK (status IN ('unpaid','partial','paid')),
    discount        NUMERIC(5,2)  NOT NULL DEFAULT 0,
    subtotal        NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
    grand_total     NUMERIC(12,2) NOT NULL DEFAULT 0,
    paid_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
    notes           TEXT,
    created_at      TIMESTAMP     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices (customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_event_id    ON invoices (event_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status      ON invoices (status);
CREATE INDEX IF NOT EXISTS idx_invoices_due_date    ON invoices (due_date);

CREATE TABLE IF NOT EXISTS invoice_items (
    id           BIGSERIAL PRIMARY KEY,
    invoice_id   BIGINT        NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description  VARCHAR(500)  NOT NULL,
    quantity     NUMERIC(10,2) NOT NULL DEFAULT 1,
    unit         VARCHAR(30),
    rate         NUMERIC(10,2) NOT NULL DEFAULT 0,
    tax_percent  NUMERIC(5,2)  NOT NULL DEFAULT 0,
    amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
    sort_order   INT           NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_inv_items_inv ON invoice_items (invoice_id);

-- ─────────────────────────────────────────
-- PAYMENTS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
    id               BIGSERIAL PRIMARY KEY,
    invoice_id       BIGINT        NOT NULL REFERENCES invoices(id)  ON DELETE RESTRICT,
    invoice_no       VARCHAR(30),
    customer_id      BIGINT        NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    event_id         BIGINT        REFERENCES events(id)             ON DELETE SET NULL,
    amount           NUMERIC(12,2) NOT NULL,
    method           VARCHAR(30)   NOT NULL DEFAULT 'Cash'
                         CHECK (method IN ('Cash','Bank Transfer','Online Transfer','Cheque','UPI','Card')),
    date             DATE          NOT NULL,
    reference        VARCHAR(100),
    notes            TEXT,
    is_auto_created  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_invoice_id  ON payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON payments (customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_date        ON payments (date);
CREATE INDEX IF NOT EXISTS idx_payments_event_id    ON payments (event_id);

-- ─────────────────────────────────────────
-- ACCOUNTS (ledger)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
    id               BIGSERIAL PRIMARY KEY,
    type             VARCHAR(20)   NOT NULL CHECK (type IN ('income','expense')),
    category         VARCHAR(100)  NOT NULL,
    description      TEXT          NOT NULL,
    amount           NUMERIC(12,2) NOT NULL,
    date             DATE          NOT NULL,
    reference        VARCHAR(100),
    invoice_id       BIGINT        REFERENCES invoices(id) ON DELETE SET NULL,
    event_id         BIGINT        REFERENCES events(id)   ON DELETE SET NULL,
    is_auto_created  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accounts_type       ON accounts (type);
CREATE INDEX IF NOT EXISTS idx_accounts_date       ON accounts (date);
CREATE INDEX IF NOT EXISTS idx_accounts_invoice_id ON accounts (invoice_id);
CREATE INDEX IF NOT EXISTS idx_accounts_event_id   ON accounts (event_id);

-- ─────────────────────────────────────────
-- STAFF
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS staff (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    phone       VARCHAR(15)  NOT NULL,
    email       VARCHAR(100),
    role        VARCHAR(100) NOT NULL,
    department  VARCHAR(30)  NOT NULL DEFAULT 'Kitchen'
                    CHECK (department IN ('Kitchen','Service','Operations','Finance','Logistics','Management')),
    salary      NUMERIC(10,2) DEFAULT 0,
    join_date   DATE,
    status      VARCHAR(20)  NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','inactive')),
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_status     ON staff (status);
CREATE INDEX IF NOT EXISTS idx_staff_department ON staff (department);

-- ─────────────────────────────────────────
-- ATTENDANCE
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attendance (
    id        BIGSERIAL PRIMARY KEY,
    staff_id  BIGINT   NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    date      DATE     NOT NULL,
    status    VARCHAR(20) NOT NULL
                  CHECK (status IN ('present','absent','halfday')),
    in_time   TIME,
    out_time  TIME,
    notes     TEXT,
    UNIQUE (staff_id, date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_staff_date ON attendance (staff_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_date        ON attendance (date);

-- ─────────────────────────────────────────
-- NUMBER SEQUENCES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS number_sequences (
    id           BIGSERIAL PRIMARY KEY,
    prefix       VARCHAR(20) UNIQUE NOT NULL,
    year         INT         NOT NULL,
    last_number  INT         NOT NULL DEFAULT 0
);