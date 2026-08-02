# 🏥 MediCore Hospital Management System

A full-stack Hospital Management System built with:
- **Frontend**: Next.js 15 (App Router + TypeScript)
- **Backend**: Rust + Axum
- **Database**: PostgreSQL (via sqlx)

---

## Architecture Overview

```
Browser (Next.js on :8080)
        │
        │ /api/* proxy
        ▼
Rust Axum API (:3000)
        │
        │ sqlx async queries
        ▼
PostgreSQL Database
```

---

## Modules

| Module | Route | Description |
|--------|-------|-------------|
| Dashboard | `/dashboard` | Live stats, bed occupancy bar |
| Patients | `/patients` | Register, search, view records |
| Doctors | `/doctors` | Staff directory with specializations |
| Appointments | `/appointments` | Book, manage, filter appointments |
| Wards & Beds | `/wards` | Bed availability grid per ward |
| Billing | `/billing` | Invoices, payment status |

---

## Environment Variables

### Backend (`backend/.env`)
```env
DATABASE_URL=postgres://postgres:password@localhost:5432/hospital_db
PORT=3000
```

---

## Database Setup

1. Create the database:
```bash
createdb hospital_db
```

2. Run migrations:
```bash
psql -d hospital_db -f backend/migrations/001_init.sql
```

---

## Running Locally

### Backend (Rust)
```bash
cd backend
cargo run
```

### Frontend (Next.js)
```bash
npm run dev
```

---

## Docker Compose (Recommended)

```yaml
version: "3.9"
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: hospital_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./backend/migrations/001_init.sql:/docker-entrypoint-initdb.d/init.sql

  api:
    build:
      context: .
      target: rust-builder
    command: ./target/release/hospital-backend
    environment:
      DATABASE_URL: postgres://postgres:password@db:5432/hospital_db
      PORT: 3000
    ports:
      - "3000:3000"
    depends_on:
      - db

  web:
    build:
      context: .
      target: next-builder
    command: npm start
    environment:
      PORT: 8080
    ports:
      - "8080:8080"
    depends_on:
      - api

volumes:
  pgdata:
```

---

## API Reference

See `backend/README.md` for full API documentation with curl examples.
