// Each element is ONE SQL statement — PGlite cannot handle multi-statement batches.
// All statements are idempotent (IF NOT EXISTS / DO NOTHING guards).

export const migrations = [
  // ── Tenants ──────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS tenants (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255) NOT NULL,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    plan        VARCHAR(50)  NOT NULL DEFAULT 'standard',
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
  )`,

  // ── Users ─────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS users (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email         VARCHAR(255) NOT NULL,
    password_hash TEXT         NOT NULL,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    role          VARCHAR(50)  NOT NULL DEFAULT 'staff',
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE(tenant_id, email)
  )`,

  // ── Patients ──────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS patients (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         REFERENCES tenants(id) ON DELETE CASCADE,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    date_of_birth DATE         NOT NULL,
    gender        VARCHAR(10)  NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(255),
    blood_type    VARCHAR(5),
    address       TEXT,
    status        VARCHAR(20)  NOT NULL DEFAULT 'outpatient',
    registered_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
  )`,

  // ── Doctors ───────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS doctors (
    id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id      UUID         REFERENCES tenants(id) ON DELETE CASCADE,
    first_name     VARCHAR(100) NOT NULL,
    last_name      VARCHAR(100) NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    email          VARCHAR(255) NOT NULL,
    status         VARCHAR(20)  NOT NULL DEFAULT 'active',
    joined_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
  )`,

  // ── Appointments ──────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS appointments (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id    UUID        REFERENCES tenants(id) ON DELETE CASCADE,
    patient_id   UUID        NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id    UUID        NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    scheduled_at TIMESTAMPTZ NOT NULL,
    reason       TEXT        NOT NULL,
    notes        TEXT,
    status       VARCHAR(20) NOT NULL DEFAULT 'scheduled',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  // ── Wards ─────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS wards (
    id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID        REFERENCES tenants(id) ON DELETE CASCADE,
    name      VARCHAR(100) NOT NULL,
    ward_type VARCHAR(20)  NOT NULL
  )`,

  // ── Beds ──────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS beds (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID        REFERENCES tenants(id) ON DELETE CASCADE,
    ward_id     UUID        NOT NULL REFERENCES wards(id) ON DELETE CASCADE,
    bed_number  VARCHAR(20) NOT NULL,
    is_occupied BOOLEAN     NOT NULL DEFAULT FALSE,
    patient_id  UUID        REFERENCES patients(id) ON DELETE SET NULL
  )`,

  // ── Bills ─────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS bills (
    id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id    UUID          REFERENCES tenants(id) ON DELETE CASCADE,
    patient_id   UUID          NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    total_amount NUMERIC(10,2) NOT NULL,
    status       VARCHAR(20)   NOT NULL DEFAULT 'pending',
    items        JSONB         NOT NULL DEFAULT '[]',
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    paid_at      TIMESTAMPTZ
  )`,

  // ── Indexes ───────────────────────────────────────────────────────────────
  `CREATE INDEX IF NOT EXISTS idx_users_tenant_id        ON users(tenant_id)`,
  `CREATE INDEX IF NOT EXISTS idx_patients_tenant_id     ON patients(tenant_id)`,
  `CREATE INDEX IF NOT EXISTS idx_doctors_tenant_id      ON doctors(tenant_id)`,
  `CREATE INDEX IF NOT EXISTS idx_appointments_tenant_id ON appointments(tenant_id)`,
  `CREATE INDEX IF NOT EXISTS idx_wards_tenant_id        ON wards(tenant_id)`,
  `CREATE INDEX IF NOT EXISTS idx_beds_tenant_id         ON beds(tenant_id)`,
  `CREATE INDEX IF NOT EXISTS idx_bills_tenant_id        ON bills(tenant_id)`,
];
