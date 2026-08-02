-- ============================================================
-- Hospital Management System — Initial Schema
-- Run this once against a fresh Postgres database.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------
-- PATIENTS
-- ----------------------------------------------------------------
CREATE TABLE patients (
    id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    date_of_birth DATE         NOT NULL,
    gender        VARCHAR(10)  NOT NULL CHECK (gender IN ('male','female','other')),
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(255),
    blood_type    VARCHAR(5),
    address       TEXT,
    status        VARCHAR(20)  NOT NULL DEFAULT 'outpatient'
                               CHECK (status IN ('admitted','outpatient','discharged')),
    registered_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- DOCTORS
-- ----------------------------------------------------------------
CREATE TABLE doctors (
    id             UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name     VARCHAR(100) NOT NULL,
    last_name      VARCHAR(100) NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    email          VARCHAR(255) NOT NULL UNIQUE,
    status         VARCHAR(20)  NOT NULL DEFAULT 'active'
                                CHECK (status IN ('active','on_leave')),
    joined_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- APPOINTMENTS
-- ----------------------------------------------------------------
CREATE TABLE appointments (
    id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id   UUID        NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id    UUID        NOT NULL REFERENCES doctors(id)  ON DELETE CASCADE,
    scheduled_at TIMESTAMPTZ NOT NULL,
    reason       TEXT        NOT NULL,
    notes        TEXT,
    status       VARCHAR(20) NOT NULL DEFAULT 'scheduled'
                             CHECK (status IN ('scheduled','completed','cancelled')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- WARDS
-- ----------------------------------------------------------------
CREATE TABLE wards (
    id        UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    name      VARCHAR(100) NOT NULL,
    ward_type VARCHAR(20)  NOT NULL
              CHECK (ward_type IN ('general','icu','pediatric','maternity','surgical'))
);

-- ----------------------------------------------------------------
-- BEDS
-- ----------------------------------------------------------------
CREATE TABLE beds (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    ward_id     UUID        NOT NULL REFERENCES wards(id)    ON DELETE CASCADE,
    bed_number  VARCHAR(20) NOT NULL,
    is_occupied BOOLEAN     NOT NULL DEFAULT FALSE,
    patient_id  UUID        REFERENCES patients(id) ON DELETE SET NULL
);

-- ----------------------------------------------------------------
-- BILLS
-- ----------------------------------------------------------------
CREATE TABLE bills (
    id           UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id   UUID           NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    total_amount NUMERIC(10,2)  NOT NULL,
    status       VARCHAR(20)    NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending','paid','overdue')),
    items        JSONB          NOT NULL DEFAULT '[]',
    created_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    paid_at      TIMESTAMPTZ
);

-- ----------------------------------------------------------------
-- INDEXES
-- ----------------------------------------------------------------
CREATE INDEX idx_patients_status        ON patients(status);
CREATE INDEX idx_patients_name          ON patients(last_name, first_name);
CREATE INDEX idx_appointments_patient   ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor    ON appointments(doctor_id);
CREATE INDEX idx_appointments_date      ON appointments(scheduled_at);
CREATE INDEX idx_appointments_status    ON appointments(status);
CREATE INDEX idx_beds_ward              ON beds(ward_id);
CREATE INDEX idx_beds_occupied          ON beds(is_occupied);
CREATE INDEX idx_bills_patient          ON bills(patient_id);
CREATE INDEX idx_bills_status           ON bills(status);

-- ================================================================
-- SEED DATA
-- ================================================================

-- Wards (stored so we can reference IDs for bed seeding)
WITH inserted_wards AS (
    INSERT INTO wards (id, name, ward_type) VALUES
        ('a1000000-0000-0000-0000-000000000001', 'General Ward A',  'general'),
        ('a1000000-0000-0000-0000-000000000002', 'General Ward B',  'general'),
        ('a1000000-0000-0000-0000-000000000003', 'Intensive Care Unit', 'icu'),
        ('a1000000-0000-0000-0000-000000000004', 'Pediatric Ward',  'pediatric'),
        ('a1000000-0000-0000-0000-000000000005', 'Maternity Ward',  'maternity'),
        ('a1000000-0000-0000-0000-000000000006', 'Surgical Ward',   'surgical')
    RETURNING id, ward_type
)
SELECT 1; -- CTE must be used; scalar result discarded

-- Beds for General Ward A (10 beds)
INSERT INTO beds (ward_id, bed_number) VALUES
    ('a1000000-0000-0000-0000-000000000001', 'GA-01'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-02'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-03'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-04'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-05'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-06'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-07'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-08'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-09'),
    ('a1000000-0000-0000-0000-000000000001', 'GA-10');

-- Beds for General Ward B (10 beds)
INSERT INTO beds (ward_id, bed_number) VALUES
    ('a1000000-0000-0000-0000-000000000002', 'GB-01'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-02'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-03'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-04'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-05'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-06'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-07'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-08'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-09'),
    ('a1000000-0000-0000-0000-000000000002', 'GB-10');

-- Beds for ICU (6 beds)
INSERT INTO beds (ward_id, bed_number) VALUES
    ('a1000000-0000-0000-0000-000000000003', 'ICU-01'),
    ('a1000000-0000-0000-0000-000000000003', 'ICU-02'),
    ('a1000000-0000-0000-0000-000000000003', 'ICU-03'),
    ('a1000000-0000-0000-0000-000000000003', 'ICU-04'),
    ('a1000000-0000-0000-0000-000000000003', 'ICU-05'),
    ('a1000000-0000-0000-0000-000000000003', 'ICU-06');

-- Beds for Pediatric Ward (8 beds)
INSERT INTO beds (ward_id, bed_number) VALUES
    ('a1000000-0000-0000-0000-000000000004', 'PED-01'),
    ('a1000000-0000-0000-0000-000000000004', 'PED-02'),
    ('a1000000-0000-0000-0000-000000000004', 'PED-03'),
    ('a1000000-0000-0000-0000-000000000004', 'PED-04'),
    ('a1000000-0000-0000-0000-000000000004', 'PED-05'),
    ('a1000000-0000-0000-0000-000000000004', 'PED-06'),
    ('a1000000-0000-0000-0000-000000000004', 'PED-07'),
    ('a1000000-0000-0000-0000-000000000004', 'PED-08');

-- Beds for Maternity Ward (8 beds)
INSERT INTO beds (ward_id, bed_number) VALUES
    ('a1000000-0000-0000-0000-000000000005', 'MAT-01'),
    ('a1000000-0000-0000-0000-000000000005', 'MAT-02'),
    ('a1000000-0000-0000-0000-000000000005', 'MAT-03'),
    ('a1000000-0000-0000-0000-000000000005', 'MAT-04'),
    ('a1000000-0000-0000-0000-000000000005', 'MAT-05'),
    ('a1000000-0000-0000-0000-000000000005', 'MAT-06'),
    ('a1000000-0000-0000-0000-000000000005', 'MAT-07'),
    ('a1000000-0000-0000-0000-000000000005', 'MAT-08');

-- Beds for Surgical Ward (8 beds)
INSERT INTO beds (ward_id, bed_number) VALUES
    ('a1000000-0000-0000-0000-000000000006', 'SUR-01'),
    ('a1000000-0000-0000-0000-000000000006', 'SUR-02'),
    ('a1000000-0000-0000-0000-000000000006', 'SUR-03'),
    ('a1000000-0000-0000-0000-000000000006', 'SUR-04'),
    ('a1000000-0000-0000-0000-000000000006', 'SUR-05'),
    ('a1000000-0000-0000-0000-000000000006', 'SUR-06'),
    ('a1000000-0000-0000-0000-000000000006', 'SUR-07'),
    ('a1000000-0000-0000-0000-000000000006', 'SUR-08');

-- Seed Doctors
INSERT INTO doctors (first_name, last_name, specialization, phone, email) VALUES
    ('Sarah',   'Mitchell',  'Cardiology',           '+1-555-0101', 'sarah.mitchell@hospital.dev'),
    ('James',   'Okafor',    'Neurology',             '+1-555-0102', 'james.okafor@hospital.dev'),
    ('Priya',   'Sharma',    'Pediatrics',            '+1-555-0103', 'priya.sharma@hospital.dev'),
    ('Carlos',  'Reyes',     'Orthopedic Surgery',    '+1-555-0104', 'carlos.reyes@hospital.dev'),
    ('Emily',   'Chen',      'Emergency Medicine',    '+1-555-0105', 'emily.chen@hospital.dev'),
    ('David',   'Kowalski',  'General Surgery',       '+1-555-0106', 'david.kowalski@hospital.dev'),
    ('Amara',   'Diallo',    'Obstetrics & Gynecology','+1-555-0107','amara.diallo@hospital.dev'),
    ('Michael', 'Thompson',  'Internal Medicine',     '+1-555-0108', 'michael.thompson@hospital.dev');

-- Seed Patients
INSERT INTO patients (first_name, last_name, date_of_birth, gender, phone, email, blood_type, status) VALUES
    ('Robert',   'Johnson',   '1975-03-15', 'male',   '+1-555-1001', 'robert.j@email.com',   'O+',  'outpatient'),
    ('Maria',    'Garcia',    '1988-07-22', 'female', '+1-555-1002', 'maria.g@email.com',    'A+',  'admitted'),
    ('William',  'Brown',     '1952-11-08', 'male',   '+1-555-1003', NULL,                    'B-',  'outpatient'),
    ('Patricia', 'Davis',     '1995-01-30', 'female', '+1-555-1004', 'patricia.d@email.com', 'AB+', 'discharged'),
    ('Charles',  'Wilson',    '1968-09-14', 'male',   '+1-555-1005', 'charles.w@email.com',  'O-',  'admitted'),
    ('Linda',    'Martinez',  '1982-05-03', 'female', '+1-555-1006', NULL,                    'A-',  'outpatient'),
    ('Thomas',   'Anderson',  '2010-12-19', 'male',   '+1-555-1007', NULL,                    'B+',  'outpatient'),
    ('Barbara',  'Taylor',    '1945-08-25', 'female', '+1-555-1008', 'barbara.t@email.com',  'O+',  'admitted');
