import bcrypt from 'bcryptjs';

// ── Ward config: prefix, name, type, bed count ──────────────────────────────
const WARDS = [
  { name: 'General Ward A',  type: 'general',    prefix: 'GEN', count: 8 },
  { name: 'ICU',             type: 'icu',         prefix: 'ICU', count: 8 },
  { name: 'Pediatric Ward',  type: 'pediatric',   prefix: 'PED', count: 8 },
  { name: 'Maternity Ward',  type: 'maternity',   prefix: 'MAT', count: 8 },
  { name: 'Surgical Ward',   type: 'surgical',    prefix: 'SUR', count: 8 },
];

const DOCTORS = [
  { firstName: 'James',   lastName: 'Carter',   specialization: 'Cardiology',       phone: '555-0101', email: 'j.carter@demo.com'   },
  { firstName: 'Maria',   lastName: 'Santos',   specialization: 'Pediatrics',        phone: '555-0102', email: 'm.santos@demo.com'    },
  { firstName: 'David',   lastName: 'Kim',      specialization: 'Orthopedics',       phone: '555-0103', email: 'd.kim@demo.com'       },
  { firstName: 'Priya',   lastName: 'Nair',     specialization: 'Neurology',         phone: '555-0104', email: 'p.nair@demo.com'      },
  { firstName: 'Thomas',  lastName: 'Walsh',    specialization: 'General Medicine',  phone: '555-0105', email: 't.walsh@demo.com'     },
  { firstName: 'Aisha',   lastName: 'Okonkwo',  specialization: 'Obstetrics',        phone: '555-0106', email: 'a.okonkwo@demo.com'   },
];

const PATIENTS = [
  { firstName: 'Robert',   lastName: 'Johnson',  dob: '1978-04-12', gender: 'male',   phone: '555-1001', email: 'r.johnson@email.com', blood: 'A+',  status: 'admitted'    },
  { firstName: 'Emily',    lastName: 'Chen',     dob: '1992-08-23', gender: 'female', phone: '555-1002', email: 'e.chen@email.com',    blood: 'O-',  status: 'outpatient'  },
  { firstName: 'Marcus',   lastName: 'Williams', dob: '1965-11-05', gender: 'male',   phone: '555-1003', email: null,                  blood: 'B+',  status: 'admitted'    },
  { firstName: 'Sophia',   lastName: 'Garcia',   dob: '2001-02-17', gender: 'female', phone: '555-1004', email: 's.garcia@email.com',  blood: 'AB+', status: 'outpatient'  },
  { firstName: 'Leon',     lastName: 'Müller',   dob: '1955-07-30', gender: 'male',   phone: '555-1005', email: 'l.muller@email.com',  blood: 'A-',  status: 'discharged'  },
  { firstName: 'Fatima',   lastName: 'Al-Hassan',dob: '1988-03-14', gender: 'female', phone: '555-1006', email: null,                  blood: 'O+',  status: 'admitted'    },
  { firstName: 'Yuki',     lastName: 'Tanaka',   dob: '2010-09-01', gender: 'female', phone: '555-1007', email: null,                  blood: 'B-',  status: 'outpatient'  },
  { firstName: 'Carlos',   lastName: 'Reyes',    dob: '1943-12-25', gender: 'male',   phone: '555-1008', email: 'c.reyes@email.com',   blood: 'AB-', status: 'admitted'    },
];

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(9 + n, 0, 0, 0);
  return d.toISOString();
}

export async function seedDemoTenant(db) {
  // ── Guard: only seed if no tenants exist ───────────────────────────────
  const { rows: existing } = await db.query('SELECT id FROM tenants LIMIT 1');
  if (existing.length > 0) return;

  console.log('[seed] No tenants found — seeding demo hospital…');

  // ── Tenant ─────────────────────────────────────────────────────────────
  const { rows: [tenant] } = await db.query(
    `INSERT INTO tenants (name, slug, plan) VALUES ($1, $2, $3) RETURNING id`,
    ['Demo General Hospital', 'demo-general', 'standard'],
  );
  const tenantId = tenant.id;

  // ── Admin user ─────────────────────────────────────────────────────────
  const hash = await bcrypt.hash('demo1234', 10);
  await db.query(
    `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [tenantId, 'admin@demo.com', hash, 'Demo', 'Admin', 'admin'],
  );

  // ── Wards + Beds ────────────────────────────────────────────────────────
  for (const ward of WARDS) {
    const { rows: [w] } = await db.query(
      `INSERT INTO wards (tenant_id, name, ward_type) VALUES ($1, $2, $3) RETURNING id`,
      [tenantId, ward.name, ward.type],
    );
    for (let i = 1; i <= ward.count; i++) {
      const num = String(i).padStart(2, '0');
      await db.query(
        `INSERT INTO beds (tenant_id, ward_id, bed_number) VALUES ($1, $2, $3)`,
        [tenantId, w.id, `${ward.prefix}-${num}`],
      );
    }
  }

  // ── Doctors ────────────────────────────────────────────────────────────
  const doctorIds = [];
  for (const d of DOCTORS) {
    const { rows: [doc] } = await db.query(
      `INSERT INTO doctors (tenant_id, first_name, last_name, specialization, phone, email)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [tenantId, d.firstName, d.lastName, d.specialization, d.phone, d.email],
    );
    doctorIds.push(doc.id);
  }

  // ── Patients ───────────────────────────────────────────────────────────
  const patientIds = [];
  for (const p of PATIENTS) {
    const { rows: [pat] } = await db.query(
      `INSERT INTO patients (tenant_id, first_name, last_name, date_of_birth, gender, phone, email, blood_type, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [tenantId, p.firstName, p.lastName, p.dob, p.gender, p.phone, p.email ?? null, p.blood, p.status],
    );
    patientIds.push(pat.id);
  }

  // ── Assign admitted patients to beds ───────────────────────────────────
  // Patients 0, 2, 5, 7 are 'admitted' — put them in first 4 beds of General Ward A
  const admittedIndices = [0, 2, 5, 7];
  const { rows: genBeds } = await db.query(
    `SELECT id FROM beds WHERE tenant_id = $1 ORDER BY bed_number LIMIT 4`,
    [tenantId],
  );
  for (let i = 0; i < admittedIndices.length && i < genBeds.length; i++) {
    await db.query(
      `UPDATE beds SET is_occupied = TRUE, patient_id = $1 WHERE id = $2`,
      [patientIds[admittedIndices[i]], genBeds[i].id],
    );
  }

  // ── Appointments ───────────────────────────────────────────────────────
  const appts = [
    { patIdx: 0, docIdx: 0, offset: 0, reason: 'Cardiac check-up',          status: 'scheduled'  },
    { patIdx: 1, docIdx: 4, offset: 0, reason: 'Routine physical',           status: 'scheduled'  },
    { patIdx: 2, docIdx: 3, offset: 1, reason: 'Follow-up neurological exam', status: 'scheduled' },
    { patIdx: 3, docIdx: 1, offset: 1, reason: 'Pediatric annual review',    status: 'scheduled'  },
    { patIdx: 4, docIdx: 2, offset: -1, reason: 'Post-op ortho review',      status: 'completed'  },
    { patIdx: 5, docIdx: 5, offset: 2, reason: 'Obstetric consultation',     status: 'scheduled'  },
  ];
  for (const a of appts) {
    await db.query(
      `INSERT INTO appointments (tenant_id, patient_id, doctor_id, scheduled_at, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [tenantId, patientIds[a.patIdx], doctorIds[a.docIdx], daysFromNow(a.offset), a.reason, a.status],
    );
  }

  // ── Bills ──────────────────────────────────────────────────────────────
  const billData = [
    { patIdx: 0, status: 'pending', items: [{ description: 'Consultation', amount: 150 }, { description: 'ECG', amount: 80 }]                     },
    { patIdx: 1, status: 'paid',    items: [{ description: 'Lab tests', amount: 120 }]                                                            },
    { patIdx: 2, status: 'pending', items: [{ description: 'MRI Scan', amount: 650 }, { description: 'Consultation', amount: 200 }]               },
    { patIdx: 5, status: 'pending', items: [{ description: 'Ultrasound', amount: 200 }, { description: 'Consultation', amount: 150 }]              },
    { patIdx: 4, status: 'paid',    items: [{ description: 'Surgery', amount: 3200 }, { description: 'Anaesthesia', amount: 450 }, { description: 'Room charge', amount: 800 }] },
  ];
  for (const b of billData) {
    const total = b.items.reduce((s, i) => s + i.amount, 0);
    const paidAt = b.status === 'paid' ? 'NOW()' : 'NULL';
    await db.query(
      `INSERT INTO bills (tenant_id, patient_id, total_amount, status, items, paid_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, ${paidAt})`,
      [tenantId, patientIds[b.patIdx], total, b.status, JSON.stringify(b.items)],
    );
  }

  console.log('[seed] ✅  Seeded demo hospital — login: admin@demo.com / demo1234');
}
