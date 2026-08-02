import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { initDb, getDb } from './db.js';
import { createToken, authMiddleware } from './auth.js';
import { seedDemoTenant } from './seed.js';

const app = express();

// ── Global middleware ─────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Request logger
app.use((req, _res, next) => {
  const start = Date.now();
  _res.on('finish', () => {
    console.log(`${req.method} ${req.path} → ${_res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// ── camelCase mapper ──────────────────────────────────────────────────────
function toCamel(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const [key, val] of Object.entries(row)) {
    const camel = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    out[camel] = val;
  }
  return out;
}
function rowsToCamel(rows) {
  return rows.map(toCamel);
}

// ── Error helpers ─────────────────────────────────────────────────────────
function err(res, status, code, message) {
  return res.status(status).json({ success: false, error: { code, message } });
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// GET /health
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), version: '1.0.0' });
});

// GET /api  — service info
app.get('/api', (_req, res) => {
  res.json({
    name: 'hospital-backend',
    version: '1.0.0',
    description: 'Hospital Management System API',
    health: '/health',
    endpoints: [
      'POST /api/auth/login',
      'GET  /api/auth/me',
      'GET  /api/dashboard/stats',
      'GET/POST /api/patients',
      'GET/PUT/DELETE /api/patients/:id',
      'GET/POST /api/doctors',
      'GET/PUT/DELETE /api/doctors/:id',
      'GET/POST /api/appointments',
      'PUT/DELETE /api/appointments/:id',
      'GET /api/wards',
      'GET /api/wards/:id/beds',
      'PUT /api/beds/:id',
      'GET/POST /api/bills',
      'GET /api/bills/:id',
      'PUT /api/bills/:id/pay',
      'GET/POST /api/admin/users',
      'POST /api/admin/provision',
    ],
    docs: '/docs',
  });
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return err(res, 400, 'INVALID_INPUT', 'email and password are required');
    }
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT u.id, u.tenant_id, u.email, u.password_hash, u.first_name, u.last_name,
              u.role, u.is_active,
              t.id AS t_id, t.name AS t_name, t.slug AS t_slug, t.is_active AS t_is_active
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = $1
       LIMIT 1`,
      [email],
    );
    if (rows.length === 0) {
      return err(res, 401, 'UNAUTHORIZED', 'Invalid email or password');
    }
    const user = rows[0];
    if (!user.is_active || !user.t_is_active) {
      return err(res, 401, 'UNAUTHORIZED', 'Invalid email or password');
    }
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return err(res, 401, 'UNAUTHORIZED', 'Invalid email or password');
    }
    const token = createToken({
      sub: user.id,
      tenantId: user.tenant_id,
      role: user.role,
      email: user.email,
      tenantName: user.t_name,
      tenantSlug: user.t_slug,
      firstName: user.first_name,
      lastName: user.last_name,
    });
    return res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
        },
        tenant: { id: user.t_id, name: user.t_name, slug: user.t_slug },
      },
    });
  } catch (e) {
    console.error('[login]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// POST /api/admin/provision
app.post('/api/admin/provision', async (req, res) => {
  try {
    const ADMIN_SECRET = process.env.ADMIN_SECRET || 'devonly-change-in-production';
    const {
      adminSecret, hospitalName, hospitalSlug, plan = 'standard',
      adminEmail, adminPassword, adminFirstName, adminLastName,
    } = req.body || {};

    if (adminSecret !== ADMIN_SECRET) {
      return err(res, 403, 'FORBIDDEN', 'Invalid admin secret');
    }
    if (!hospitalName || !hospitalSlug || !adminEmail || !adminPassword || !adminFirstName || !adminLastName) {
      return err(res, 400, 'INVALID_INPUT', 'Missing required fields');
    }
    if (!/^[a-z0-9-]+$/.test(hospitalSlug)) {
      return err(res, 400, 'INVALID_INPUT', 'Slug must be lowercase alphanumeric and hyphens only');
    }
    if (adminPassword.length < 6) {
      return err(res, 400, 'INVALID_INPUT', 'Password must be at least 6 characters');
    }

    const db = await getDb();
    // Check duplicate slug
    const { rows: existing } = await db.query(
      `SELECT id FROM tenants WHERE slug = $1 LIMIT 1`, [hospitalSlug],
    );
    if (existing.length > 0) {
      return err(res, 409, 'CONFLICT', `Slug '${hospitalSlug}' is already taken`);
    }

    const { rows: [tenant] } = await db.query(
      `INSERT INTO tenants (name, slug, plan) VALUES ($1, $2, $3) RETURNING *`,
      [hospitalName, hospitalSlug, plan],
    );
    const hash = await bcrypt.hash(adminPassword, 10);
    const { rows: [adminUser] } = await db.query(
      `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5, 'admin') RETURNING id, email, first_name, last_name, role`,
      [tenant.id, adminEmail, hash, adminFirstName, adminLastName],
    );

    return res.status(201).json({
      success: true,
      data: {
        tenant: toCamel(tenant),
        adminUser: toCamel(adminUser),
        message: `Hospital '${hospitalName}' provisioned successfully`,
      },
    });
  } catch (e) {
    console.error('[provision]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PROTECTED ROUTES — all require authMiddleware
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/auth/me
app.get('/api/auth/me', authMiddleware, (req, res) => {
  const c = req.claims;
  res.json({
    success: true,
    data: {
      user: {
        id: c.sub,
        email: c.email,
        firstName: c.firstName,
        lastName: c.lastName,
        role: c.role,
      },
      tenant: {
        id: c.tenantId,
        name: c.tenantName,
        slug: c.tenantSlug,
      },
    },
  });
});

// GET /api/dashboard/stats
app.get('/api/dashboard/stats', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;

    const { rows: [p] }  = await db.query(`SELECT COUNT(*) AS n FROM patients     WHERE tenant_id = $1`, [tid]);
    const { rows: [ap] } = await db.query(
      `SELECT COUNT(*) AS n FROM appointments
       WHERE tenant_id = $1 AND scheduled_at::date = CURRENT_DATE`, [tid],
    );
    const { rows: [ab] } = await db.query(`SELECT COUNT(*) AS n FROM beds WHERE tenant_id = $1 AND is_occupied = FALSE`, [tid]);
    const { rows: [ob] } = await db.query(`SELECT COUNT(*) AS n FROM beds WHERE tenant_id = $1 AND is_occupied = TRUE`,  [tid]);
    const { rows: [pb] } = await db.query(`SELECT COUNT(*) AS n FROM bills WHERE tenant_id = $1 AND status = 'pending'`, [tid]);
    const { rows: [adm] } = await db.query(`SELECT COUNT(*) AS n FROM patients WHERE tenant_id = $1 AND status = 'admitted'`, [tid]);
    const { rows: [doc] } = await db.query(`SELECT COUNT(*) AS n FROM doctors  WHERE tenant_id = $1 AND status = 'active'`,   [tid]);

    res.json({
      success: true,
      data: {
        totalPatients:     Number(p.n),
        todayAppointments: Number(ap.n),
        availableBeds:     Number(ab.n),
        occupiedBeds:      Number(ob.n),
        pendingBills:      Number(pb.n),
        admittedPatients:  Number(adm.n),
        activeDoctors:     Number(doc.n),
      },
    });
  } catch (e) {
    console.error('[dashboard/stats]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ── Patients ──────────────────────────────────────────────────────────────

app.get('/api/patients', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const page  = Math.max(1, parseInt(req.query.page  || '1',  10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const offset = (page - 1) * limit;
    const search = req.query.search ? `%${req.query.search}%` : null;

    let countSql = `SELECT COUNT(*) AS n FROM patients WHERE tenant_id = $1`;
    let rowSql   = `SELECT * FROM patients WHERE tenant_id = $1`;
    const params = [tid];

    if (search) {
      const idx = params.length + 1;
      const clause = ` AND (first_name ILIKE $${idx} OR last_name ILIKE $${idx} OR phone ILIKE $${idx} OR email ILIKE $${idx})`;
      countSql += clause;
      rowSql   += clause;
      params.push(search);
    }

    rowSql += ` ORDER BY registered_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;

    const { rows: [{ n }] } = await db.query(countSql, params);
    const { rows } = await db.query(rowSql, [...params, limit, offset]);
    const total = Number(n);

    res.json({
      success: true,
      data: rowsToCamel(rows),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) {
    console.error('[GET /patients]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.post('/api/patients', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const { firstName, lastName, dateOfBirth, gender, phone, email, bloodType, address } = req.body || {};

    if (!firstName || !lastName || !dateOfBirth || !gender || !phone) {
      return err(res, 400, 'INVALID_INPUT', 'firstName, lastName, dateOfBirth, gender, phone are required');
    }
    if (!['male', 'female', 'other'].includes(gender)) {
      return err(res, 400, 'INVALID_INPUT', 'gender must be male, female, or other');
    }

    const { rows: [row] } = await db.query(
      `INSERT INTO patients (tenant_id, first_name, last_name, date_of_birth, gender, phone, email, blood_type, address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [tid, firstName, lastName, dateOfBirth, gender, phone, email ?? null, bloodType ?? null, address ?? null],
    );
    res.status(201).json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[POST /patients]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.get('/api/patients/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT * FROM patients WHERE id = $1 AND tenant_id = $2`, [req.params.id, req.claims.tenantId],
    );
    if (rows.length === 0) return err(res, 404, 'NOT_FOUND', 'Patient not found');
    res.json({ success: true, data: toCamel(rows[0]) });
  } catch (e) {
    console.error('[GET /patients/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.put('/api/patients/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows: existing } = await db.query(
      `SELECT * FROM patients WHERE id = $1 AND tenant_id = $2`, [req.params.id, req.claims.tenantId],
    );
    if (existing.length === 0) return err(res, 404, 'NOT_FOUND', 'Patient not found');

    const p = existing[0];
    const b = req.body || {};
    if (b.gender && !['male', 'female', 'other'].includes(b.gender)) {
      return err(res, 400, 'INVALID_INPUT', 'gender must be male, female, or other');
    }

    const { rows: [row] } = await db.query(
      `UPDATE patients SET
         first_name    = COALESCE($3, first_name),
         last_name     = COALESCE($4, last_name),
         date_of_birth = COALESCE($5, date_of_birth),
         gender        = COALESCE($6, gender),
         phone         = COALESCE($7, phone),
         email         = COALESCE($8, email),
         blood_type    = COALESCE($9, blood_type),
         address       = COALESCE($10, address),
         status        = COALESCE($11, status)
       WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [
        p.id, req.claims.tenantId,
        b.firstName    ?? null, b.lastName  ?? null, b.dateOfBirth ?? null,
        b.gender       ?? null, b.phone     ?? null, b.email       ?? null,
        b.bloodType    ?? null, b.address   ?? null, b.status      ?? null,
      ],
    );
    res.json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[PUT /patients/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.delete('/api/patients/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `DELETE FROM patients WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, req.claims.tenantId],
    );
    if (rows.length === 0) return err(res, 404, 'NOT_FOUND', 'Patient not found');
    res.json({ success: true, data: { id: rows[0].id, deleted: true } });
  } catch (e) {
    console.error('[DELETE /patients/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ── Doctors ───────────────────────────────────────────────────────────────

app.get('/api/doctors', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT * FROM doctors WHERE tenant_id = $1 ORDER BY joined_at DESC`, [req.claims.tenantId],
    );
    res.json({ success: true, data: rowsToCamel(rows) });
  } catch (e) {
    console.error('[GET /doctors]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.post('/api/doctors', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { firstName, lastName, specialization, phone, email } = req.body || {};
    if (!firstName || !lastName || !specialization || !phone || !email) {
      return err(res, 400, 'INVALID_INPUT', 'firstName, lastName, specialization, phone, email are required');
    }
    const { rows: [row] } = await db.query(
      `INSERT INTO doctors (tenant_id, first_name, last_name, specialization, phone, email)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.claims.tenantId, firstName, lastName, specialization, phone, email],
    );
    res.status(201).json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[POST /doctors]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.get('/api/doctors/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT * FROM doctors WHERE id = $1 AND tenant_id = $2`, [req.params.id, req.claims.tenantId],
    );
    if (rows.length === 0) return err(res, 404, 'NOT_FOUND', 'Doctor not found');
    res.json({ success: true, data: toCamel(rows[0]) });
  } catch (e) {
    console.error('[GET /doctors/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.put('/api/doctors/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows: existing } = await db.query(
      `SELECT id FROM doctors WHERE id = $1 AND tenant_id = $2`, [req.params.id, req.claims.tenantId],
    );
    if (existing.length === 0) return err(res, 404, 'NOT_FOUND', 'Doctor not found');

    const b = req.body || {};
    const { rows: [row] } = await db.query(
      `UPDATE doctors SET
         first_name     = COALESCE($3, first_name),
         last_name      = COALESCE($4, last_name),
         specialization = COALESCE($5, specialization),
         phone          = COALESCE($6, phone),
         email          = COALESCE($7, email),
         status         = COALESCE($8, status)
       WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [
        req.params.id, req.claims.tenantId,
        b.firstName ?? null, b.lastName ?? null, b.specialization ?? null,
        b.phone ?? null, b.email ?? null, b.status ?? null,
      ],
    );
    res.json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[PUT /doctors/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.delete('/api/doctors/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `DELETE FROM doctors WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, req.claims.tenantId],
    );
    if (rows.length === 0) return err(res, 404, 'NOT_FOUND', 'Doctor not found');
    res.json({ success: true, data: { id: rows[0].id, deleted: true } });
  } catch (e) {
    console.error('[DELETE /doctors/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ── Appointments ──────────────────────────────────────────────────────────

app.get('/api/appointments', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const { date, doctorId, status } = req.query;

    let sql = `
      SELECT a.*,
             p.first_name || ' ' || p.last_name AS patient_name,
             d.first_name || ' ' || d.last_name AS doctor_name,
             d.specialization AS doctor_specialization
      FROM appointments a
      JOIN patients p ON p.id = a.patient_id
      JOIN doctors  d ON d.id = a.doctor_id
      WHERE a.tenant_id = $1`;
    const params = [tid];

    if (date) {
      params.push(date);
      sql += ` AND a.scheduled_at::date = $${params.length}::date`;
    }
    if (doctorId) {
      params.push(doctorId);
      sql += ` AND a.doctor_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND a.status = $${params.length}`;
    }
    sql += ' ORDER BY a.scheduled_at ASC';

    const { rows } = await db.query(sql, params);
    res.json({ success: true, data: rowsToCamel(rows) });
  } catch (e) {
    console.error('[GET /appointments]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.post('/api/appointments', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const { patientId, doctorId, scheduledAt, reason, notes } = req.body || {};

    if (!patientId || !doctorId || !scheduledAt || !reason) {
      return err(res, 400, 'INVALID_INPUT', 'patientId, doctorId, scheduledAt, reason are required');
    }
    // Verify patient + doctor belong to this tenant
    const { rows: pRows } = await db.query(
      `SELECT id FROM patients WHERE id = $1 AND tenant_id = $2`, [patientId, tid],
    );
    if (pRows.length === 0) return err(res, 404, 'NOT_FOUND', 'Patient not found');

    const { rows: dRows } = await db.query(
      `SELECT id FROM doctors WHERE id = $1 AND tenant_id = $2`, [doctorId, tid],
    );
    if (dRows.length === 0) return err(res, 404, 'NOT_FOUND', 'Doctor not found');

    const { rows: [row] } = await db.query(
      `INSERT INTO appointments (tenant_id, patient_id, doctor_id, scheduled_at, reason, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [tid, patientId, doctorId, scheduledAt, reason, notes ?? null],
    );
    res.status(201).json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[POST /appointments]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.put('/api/appointments/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows: existing } = await db.query(
      `SELECT id FROM appointments WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, req.claims.tenantId],
    );
    if (existing.length === 0) return err(res, 404, 'NOT_FOUND', 'Appointment not found');

    const b = req.body || {};
    const VALID_STATUSES = ['scheduled', 'completed', 'cancelled'];
    if (b.status && !VALID_STATUSES.includes(b.status)) {
      return err(res, 400, 'INVALID_INPUT', `status must be one of: ${VALID_STATUSES.join(', ')}`);
    }

    const { rows: [row] } = await db.query(
      `UPDATE appointments SET
         status       = COALESCE($3, status),
         notes        = COALESCE($4, notes),
         scheduled_at = COALESCE($5, scheduled_at),
         reason       = COALESCE($6, reason)
       WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [
        req.params.id, req.claims.tenantId,
        b.status ?? null, b.notes ?? null, b.scheduledAt ?? null, b.reason ?? null,
      ],
    );
    res.json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[PUT /appointments/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.delete('/api/appointments/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `DELETE FROM appointments WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, req.claims.tenantId],
    );
    if (rows.length === 0) return err(res, 404, 'NOT_FOUND', 'Appointment not found');
    res.json({ success: true, data: { id: rows[0].id, deleted: true } });
  } catch (e) {
    console.error('[DELETE /appointments/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ── Wards + Beds ──────────────────────────────────────────────────────────

app.get('/api/wards', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    // Compute totals + available via subqueries (avoids FILTER clause incompatibility)
    const { rows } = await db.query(
      `SELECT w.*,
              (SELECT COUNT(*) FROM beds b WHERE b.ward_id = w.id) AS total_beds,
              (SELECT COUNT(*) FROM beds b WHERE b.ward_id = w.id AND b.is_occupied = FALSE) AS available_beds
       FROM wards w
       WHERE w.tenant_id = $1
       ORDER BY w.name`,
      [tid],
    );
    res.json({ success: true, data: rowsToCamel(rows) });
  } catch (e) {
    console.error('[GET /wards]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.get('/api/wards/:id/beds', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;

    // Verify ward belongs to tenant
    const { rows: wRows } = await db.query(
      `SELECT id FROM wards WHERE id = $1 AND tenant_id = $2`, [req.params.id, tid],
    );
    if (wRows.length === 0) return err(res, 404, 'NOT_FOUND', 'Ward not found');

    const { rows } = await db.query(
      `SELECT b.*,
              p.first_name || ' ' || p.last_name AS patient_name
       FROM beds b
       LEFT JOIN patients p ON p.id = b.patient_id
       WHERE b.ward_id = $1 AND b.tenant_id = $2
       ORDER BY b.bed_number`,
      [req.params.id, tid],
    );
    res.json({ success: true, data: rowsToCamel(rows) });
  } catch (e) {
    console.error('[GET /wards/:id/beds]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.put('/api/beds/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const { patientId } = req.body || {};

    // Fetch the bed
    const { rows: bedRows } = await db.query(
      `SELECT * FROM beds WHERE id = $1 AND tenant_id = $2`, [req.params.id, tid],
    );
    if (bedRows.length === 0) return err(res, 404, 'NOT_FOUND', 'Bed not found');

    if (patientId !== undefined && patientId !== null) {
      // Verify patient is in this tenant
      const { rows: pRows } = await db.query(
        `SELECT id FROM patients WHERE id = $1 AND tenant_id = $2`, [patientId, tid],
      );
      if (pRows.length === 0) return err(res, 404, 'NOT_FOUND', 'Patient not found');

      // Conflict: patient already occupying another bed
      const { rows: conflict } = await db.query(
        `SELECT id FROM beds WHERE patient_id = $1 AND id != $2`, [patientId, req.params.id],
      );
      if (conflict.length > 0) {
        return err(res, 409, 'CONFLICT', 'Patient is already assigned to another bed');
      }
    }

    const newOccupied = patientId !== undefined ? (patientId !== null) : bedRows[0].is_occupied;
    const newPatient  = patientId !== undefined ? (patientId || null) : bedRows[0].patient_id;

    const { rows: [row] } = await db.query(
      `UPDATE beds SET is_occupied = $3, patient_id = $4 WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [req.params.id, tid, newOccupied, newPatient],
    );
    res.json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[PUT /beds/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ── Bills ─────────────────────────────────────────────────────────────────

app.get('/api/bills', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const { status } = req.query;

    let sql = `
      SELECT b.*,
             p.first_name || ' ' || p.last_name AS patient_name
      FROM bills b
      JOIN patients p ON p.id = b.patient_id
      WHERE b.tenant_id = $1`;
    const params = [tid];

    if (status) {
      params.push(status);
      sql += ` AND b.status = $${params.length}`;
    }
    sql += ' ORDER BY b.created_at DESC';

    const { rows } = await db.query(sql, params);
    res.json({ success: true, data: rowsToCamel(rows) });
  } catch (e) {
    console.error('[GET /bills]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.post('/api/bills', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const { patientId, items } = req.body || {};

    if (!patientId || !Array.isArray(items) || items.length === 0) {
      return err(res, 400, 'INVALID_INPUT', 'patientId and non-empty items array are required');
    }
    for (const item of items) {
      if (!item.description || item.amount === undefined || Number(item.amount) < 0) {
        return err(res, 400, 'INVALID_INPUT', 'Each item must have a description and a non-negative amount');
      }
    }
    const { rows: pRows } = await db.query(
      `SELECT id FROM patients WHERE id = $1 AND tenant_id = $2`, [patientId, tid],
    );
    if (pRows.length === 0) return err(res, 404, 'NOT_FOUND', 'Patient not found');

    const total = items.reduce((s, i) => s + Number(i.amount), 0);
    const { rows: [row] } = await db.query(
      `INSERT INTO bills (tenant_id, patient_id, total_amount, items)
       VALUES ($1, $2, $3, $4::jsonb) RETURNING *`,
      [tid, patientId, total, JSON.stringify(items)],
    );
    res.status(201).json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[POST /bills]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.get('/api/bills/:id', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT b.*, p.first_name || ' ' || p.last_name AS patient_name
       FROM bills b
       JOIN patients p ON p.id = b.patient_id
       WHERE b.id = $1 AND b.tenant_id = $2`,
      [req.params.id, req.claims.tenantId],
    );
    if (rows.length === 0) return err(res, 404, 'NOT_FOUND', 'Bill not found');
    res.json({ success: true, data: toCamel(rows[0]) });
  } catch (e) {
    console.error('[GET /bills/:id]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.put('/api/bills/:id/pay', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const { rows: existing } = await db.query(
      `SELECT id, status FROM bills WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, req.claims.tenantId],
    );
    if (existing.length === 0) return err(res, 404, 'NOT_FOUND', 'Bill not found');
    if (existing[0].status === 'paid') {
      return err(res, 400, 'ALREADY_PAID', 'Bill is already paid');
    }
    const { rows: [row] } = await db.query(
      `UPDATE bills SET status = 'paid', paid_at = NOW()
       WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [req.params.id, req.claims.tenantId],
    );
    res.json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[PUT /bills/:id/pay]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ── Admin: users ──────────────────────────────────────────────────────────

function requireAdmin(req, res, next) {
  if (!['admin', 'super_admin'].includes(req.claims.role)) {
    return err(res, 403, 'FORBIDDEN', 'Admin access required');
  }
  next();
}

app.get('/api/admin/users', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT id, tenant_id, email, first_name, last_name, role, is_active, created_at
       FROM users WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [req.claims.tenantId],
    );
    res.json({ success: true, data: rowsToCamel(rows) });
  } catch (e) {
    console.error('[GET /admin/users]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

app.post('/api/admin/users', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const db = await getDb();
    const tid = req.claims.tenantId;
    const { email, password, firstName, lastName, role = 'staff' } = req.body || {};

    if (!email || !password || !firstName || !lastName) {
      return err(res, 400, 'INVALID_INPUT', 'email, password, firstName, lastName are required');
    }
    if (password.length < 6) {
      return err(res, 400, 'INVALID_INPUT', 'Password must be at least 6 characters');
    }
    // Check unique within tenant
    const { rows: dup } = await db.query(
      `SELECT id FROM users WHERE tenant_id = $1 AND email = $2`, [tid, email],
    );
    if (dup.length > 0) return err(res, 409, 'CONFLICT', 'Email already in use');

    const hash = await bcrypt.hash(password, 10);
    const { rows: [row] } = await db.query(
      `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, tenant_id, email, first_name, last_name, role, is_active, created_at`,
      [tid, email, hash, firstName, lastName, role],
    );
    res.status(201).json({ success: true, data: toCamel(row) });
  } catch (e) {
    console.error('[POST /admin/users]', e);
    return err(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Startup
// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  try {
    const db = await initDb();
    await seedDemoTenant(db);

    const PORT = parseInt(process.env.PORT || '3000', 10);
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`[server] Hospital backend listening on http://0.0.0.0:${PORT}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('[server] SIGTERM received — shutting down gracefully…');
      server.close(() => {
        console.log('[server] HTTP server closed');
        process.exit(0);
      });
    });
  } catch (e) {
    console.error('[server] Fatal startup error:', e);
    process.exit(1);
  }
}

main();
