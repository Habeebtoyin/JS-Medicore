# 🏥 Hospital Management System — REST API

A production-quality Hospital Management backend built with **Rust + Axum 0.7**, **PostgreSQL**, and **sqlx**.

---

## Tech Stack

| Layer        | Technology                         |
|--------------|------------------------------------|
| Language     | Rust (edition 2021)                |
| Framework    | Axum 0.7                           |
| Database     | PostgreSQL 14+                     |
| ORM/Query    | sqlx 0.7 (async, compile-checked)  |
| Runtime      | Tokio (full async)                 |
| Serialization| serde + serde_json                 |
| IDs          | UUID v4                            |
| Timestamps   | chrono (ISO 8601 / UTC)            |
| HTTP Layers  | tower-http (CORS, tracing)         |
| Env Vars     | dotenvy                            |

---

## Prerequisites

- Rust 1.75+ — [install via rustup](https://rustup.rs/)
- PostgreSQL 14+ running locally (or via Docker)
- `psql` CLI (for running migrations)

---

## Quick Start

### 1. Clone & enter the backend directory

```bash
cd backend
```

### 2. Set up environment variables

```bash
cp .env.example .env
# Edit .env and set your DATABASE_URL
```

Example `.env`:
```env
DATABASE_URL=postgres://postgres:password@localhost:5432/hospital
PORT=3000
RUST_LOG=hospital_backend=debug,tower_http=info
```

### 3. Create the database

```bash
psql -U postgres -c "CREATE DATABASE hospital;"
```

### 4. Run migrations

```bash
psql -U postgres -d hospital -f migrations/001_init.sql
```

This creates all tables, indexes, and seeds:
- 6 wards with 50 beds total
- 8 doctors across all specializations
- 8 sample patients

### 5. Start the server

```bash
cargo run
```

For release builds (recommended for benchmarks/production):
```bash
cargo run --release
```

The server starts on `http://0.0.0.0:3000` (or `$PORT`).

---

## Running with Docker

### Build and run

```bash
# From the backend directory
docker build -t hospital-api .

docker run -p 3000:3000 \
  -e DATABASE_URL="postgres://postgres:password@host.docker.internal:5432/hospital" \
  hospital-api
```

### Docker Compose (recommended)

```yaml
version: "3.9"
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: hospital
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./migrations:/docker-entrypoint-initdb.d

  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgres://postgres:password@postgres:5432/hospital
      PORT: 3000
    depends_on:
      - postgres

volumes:
  pgdata:
```

---

## API Reference

All responses use the envelope format:
```json
{ "success": true, "data": { ... } }
{ "success": false, "error": { "code": "NOT_FOUND", "message": "Patient not found" } }
```

### Health

| Method | Path      | Description        |
|--------|-----------|--------------------|
| GET    | `/health` | Service health     |

```bash
curl http://localhost:3000/health
# {"status":"ok","service":"hospital-management-api","version":"1.0.0"}
```

---

### Dashboard

| Method | Path                    | Description        |
|--------|-------------------------|--------------------|
| GET    | `/api/dashboard/stats`  | Aggregate counts   |

```bash
curl http://localhost:3000/api/dashboard/stats
```
```json
{
  "success": true,
  "data": {
    "totalPatients": 8,
    "todayAppointments": 2,
    "availableBeds": 50,
    "occupiedBeds": 0,
    "pendingBills": 0,
    "admittedPatients": 3,
    "activeDoctors": 8
  }
}
```

---

### Patients

| Method | Path                   | Description                     |
|--------|------------------------|---------------------------------|
| GET    | `/api/patients`        | List (paginated, searchable)    |
| POST   | `/api/patients`        | Create patient                  |
| GET    | `/api/patients/:id`    | Get patient by ID               |
| PUT    | `/api/patients/:id`    | Update patient                  |
| DELETE | `/api/patients/:id`    | Delete patient                  |

**Query params:** `?page=1&limit=20&search=johnson`

**Create patient:**
```bash
curl -X POST http://localhost:3000/api/patients \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "1990-06-15",
    "gender": "male",
    "phone": "+1-555-9999",
    "email": "john.doe@email.com",
    "bloodType": "A+"
  }'
```

**Update patient status:**
```bash
curl -X PUT http://localhost:3000/api/patients/<uuid> \
  -H "Content-Type: application/json" \
  -d '{"status": "admitted"}'
```

---

### Doctors

| Method | Path                | Description           |
|--------|---------------------|-----------------------|
| GET    | `/api/doctors`      | List all doctors      |
| POST   | `/api/doctors`      | Create doctor         |
| GET    | `/api/doctors/:id`  | Get doctor by ID      |
| PUT    | `/api/doctors/:id`  | Update doctor         |
| DELETE | `/api/doctors/:id`  | Delete doctor         |

```bash
curl -X POST http://localhost:3000/api/doctors \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Anna",
    "lastName": "Liu",
    "specialization": "Radiology",
    "phone": "+1-555-2200",
    "email": "anna.liu@hospital.dev"
  }'
```

---

### Appointments

| Method | Path                        | Description                     |
|--------|-----------------------------|---------------------------------|
| GET    | `/api/appointments`         | List (filter by date/doctor/status) |
| POST   | `/api/appointments`         | Create appointment              |
| PUT    | `/api/appointments/:id`     | Update status / notes           |
| DELETE | `/api/appointments/:id`     | Cancel/delete appointment       |

**Query params:** `?date=2024-07-15&doctorId=<uuid>&status=scheduled`

```bash
# Book an appointment
curl -X POST http://localhost:3000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "<patient-uuid>",
    "doctorId": "<doctor-uuid>",
    "scheduledAt": "2024-07-15T10:30:00Z",
    "reason": "Annual cardiac checkup"
  }'

# Mark as completed
curl -X PUT http://localhost:3000/api/appointments/<uuid> \
  -H "Content-Type: application/json" \
  -d '{"status": "completed"}'
```

---

### Wards & Beds

| Method | Path                     | Description              |
|--------|--------------------------|--------------------------|
| GET    | `/api/wards`             | List wards with bed counts |
| GET    | `/api/wards/:id/beds`    | List beds in a ward      |
| PUT    | `/api/beds/:id`          | Assign/unassign patient  |

```bash
# List wards
curl http://localhost:3000/api/wards

# Assign patient to bed
curl -X PUT http://localhost:3000/api/beds/<bed-uuid> \
  -H "Content-Type: application/json" \
  -d '{"patientId": "<patient-uuid>"}'

# Free a bed
curl -X PUT http://localhost:3000/api/beds/<bed-uuid> \
  -H "Content-Type: application/json" \
  -d '{"patientId": null}'
```

---

### Billing

| Method | Path                   | Description                |
|--------|------------------------|----------------------------|
| GET    | `/api/bills`           | List bills (filter by status) |
| POST   | `/api/bills`           | Create bill                |
| GET    | `/api/bills/:id`       | Get bill by ID             |
| PUT    | `/api/bills/:id/pay`   | Mark bill as paid          |

**Query params:** `?status=pending`

```bash
# Create a bill
curl -X POST http://localhost:3000/api/bills \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "<patient-uuid>",
    "items": [
      {"description": "Consultation fee", "amount": 150.00},
      {"description": "Blood panel", "amount": 85.50},
      {"description": "X-Ray", "amount": 200.00}
    ]
  }'

# Mark as paid
curl -X PUT http://localhost:3000/api/bills/<bill-uuid>/pay
```

---

## Data Models

### Patient
```json
{
  "id": "uuid",
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-06-15",
  "gender": "male",
  "phone": "+1-555-9999",
  "email": "john@email.com",
  "bloodType": "A+",
  "address": "123 Main St",
  "status": "outpatient",
  "registeredAt": "2024-07-01T12:00:00Z"
}
```

### Doctor
```json
{
  "id": "uuid",
  "firstName": "Sarah",
  "lastName": "Mitchell",
  "specialization": "Cardiology",
  "phone": "+1-555-0101",
  "email": "sarah.mitchell@hospital.dev",
  "status": "active",
  "joinedAt": "2024-01-01T08:00:00Z"
}
```

### Appointment (with names)
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "doctorId": "uuid",
  "scheduledAt": "2024-07-15T10:30:00Z",
  "reason": "Annual checkup",
  "notes": null,
  "status": "scheduled",
  "createdAt": "2024-07-01T09:00:00Z",
  "patientName": "John Doe",
  "doctorName": "Sarah Mitchell"
}
```

### Ward
```json
{
  "id": "uuid",
  "name": "General Ward A",
  "wardType": "general",
  "totalBeds": 10,
  "availableBeds": 8
}
```

### Bill
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "totalAmount": 435.50,
  "status": "pending",
  "items": [
    { "description": "Consultation fee", "amount": 150.00 },
    { "description": "Blood panel", "amount": 85.50 }
  ],
  "createdAt": "2024-07-01T12:00:00Z",
  "paidAt": null
}
```

---

## Error Codes

| Code                  | HTTP | Description                          |
|-----------------------|------|--------------------------------------|
| `NOT_FOUND`           | 404  | Resource does not exist              |
| `BAD_REQUEST`         | 400  | Invalid input / validation failure   |
| `CONFLICT`            | 409  | Unique constraint violation           |
| `FOREIGN_KEY_VIOLATION`| 400 | Referenced record doesn't exist      |
| `INTERNAL_ERROR`      | 500  | Unexpected server error              |
| `DATABASE_ERROR`      | 500  | Database-level error                 |

---

## Environment Variables

| Variable       | Default                                              | Description         |
|----------------|------------------------------------------------------|---------------------|
| `DATABASE_URL` | `postgres://postgres:password@localhost:5432/hospital` | Postgres connection |
| `PORT`         | `3000`                                               | HTTP listen port    |
| `RUST_LOG`     | `hospital_backend=debug,tower_http=debug`            | Log filter          |

---

## Project Structure

```
backend/
├── Cargo.toml
├── Dockerfile
├── .env.example
├── migrations/
│   └── 001_init.sql          # Full schema + seed data
└── src/
    ├── main.rs               # Entry point, server setup, graceful shutdown
    ├── db.rs                 # PgPool factory
    ├── error.rs              # AppError → HTTP response mapping
    ├── models/
    │   ├── mod.rs
    │   ├── patient.rs
    │   ├── doctor.rs
    │   ├── appointment.rs
    │   ├── ward.rs
    │   └── bill.rs
    └── routes/
        ├── mod.rs            # Router assembly
        ├── health.rs
        ├── dashboard.rs
        ├── patients.rs
        ├── doctors.rs
        ├── appointments.rs
        ├── wards.rs
        └── billing.rs
```
