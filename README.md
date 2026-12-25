# HospitalOS — Real-Time Hospital Operations & Patient Journey Management Platform

[![CI/CD Pipeline](https://github.com/yashikapundir3-tech/HOSPITAL-OS1/actions/workflows/ci.yml/badge.svg)](https://github.com/yashikapundir3-tech/HOSPITAL-OS1/actions/workflows/ci.yml)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-blue.svg)](https://www.postgresql.org/)
[![Prisma ORM](https://img.shields.io/badge/Prisma-5.22.0-indigo.svg)](https://www.prisma.io/)
[![NestJS](https://img.shields.io/badge/NestJS-10-red.svg)](https://nestjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org/)

---

## 1. Project Overview

**HospitalOS** is a centralized prototype of a Hospital Operating System that connects patients, doctors, nurses, receptionists, laboratory technicians, pharmacy staff, billing officers, and healthcare executives.

**Project status:** Student portfolio prototype, run locally during development. Not publicly deployed or intended for clinical use. Uses synthetic demonstration data. End-to-end functionality has not been independently verified.

---

## 2. Technology Stack

- **Primary Source of Truth**: PostgreSQL 18.x (`hospital_analytics`)
- **Object-Relational Mapping (ORM)**: Prisma ORM 5.22
- **Backend API Server**: NestJS 10, TypeScript, REST, Swagger/OpenAPI, Passport JWT, bcrypt
- **Real-Time Gateway**: Socket.IO / WebSockets (token calls, bed census, alarms)
- **Frontend Web Application**: Next.js 14, React 18, TypeScript, Tailwind CSS, Recharts, Lucide React
- **DevOps & Containerization**: Multi-stage Dockerfiles, Docker Compose, GitHub Actions CI/CD

---

## 3. Demonstration Data

The project includes a PostgreSQL schema and seed scripts for synthetic hospital records. No real patient data is required for the local demonstration.

## 4. Test Demo User Credentials

Local demonstration accounts use the following development-only password. Do not reuse it in production:
```
Password: HospitalOS@2026
```

| Role | Demo Login Email | Primary Modules & Permissions |
| :--- | :--- | :--- |
| **Hospital Administrator** | `admin@hospitalos.local` | Full access: Command Center, Digital Twin, Analytics, Financials |
| **Consultant Doctor** | `doctor@hospitalos.local` | OPD consultations, clinical notes, lab orders, e-prescriptions |
| **Ward Nurse** | `nurse@hospitalos.local` | Inpatient wards, shift schedules, vital signs monitoring |
| **Front Desk Receptionist** | `receptionist@hospitalos.local` | Patient registration, appointment booking, queue ticket issuance |
| **Laboratory Technologist** | `lab@hospitalos.local` | Specimen collection, barcode accessioning, report verification |
| **Registered Pharmacist** | `pharmacy@hospitalos.local` | Medicine dispensing, FIFO stock deduction, inventory restocking |
| **Billing Executive** | `billing@hospitalos.local` | Invoice generation, payments recording, financial reconciliation |
| **Registered Patient** | `patient@hospitalos.local` | Patient journey tracking, appointments, reports, and bills |

*(Tip: In the frontend top navigation bar, use the **"Switch Role"** dropdown to switch between any of these roles with a single click!)*

---

## 5. Prototype Scope

The repository contains interfaces and backend components for hospital dashboards, patient records, appointments, queues, staff directories, bed management, laboratory, pharmacy and billing workflows. These are prototype modules, not a verified list of fully working features. Payment processing, clinical safety, security and production readiness are not claimed.

---

## 6. How to Run HospitalOS Locally

### Prerequisites
- **Node.js**: v20 or higher
- **PostgreSQL**: 16+ running on port `5432` with database `hospital_analytics`

### Step 1: Environment Configuration
Create a local `.env` file using `.env.example` as a starting point:
```env
DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/hospital_analytics?schema=public"
JWT_SECRET="replace_with_a_unique_random_secret"
PORT=4000
FRONTEND_URL="http://localhost:3000"
NODE_ENV="development"
```

### Step 2: Database Migration & Verification
```powershell
# Generate Prisma Client
npm run prisma:generate

# Execute Migrations
npm run prisma:deploy

# Populate Synthetic Demonstration Data (600 patients, 50 doctors, 150 nurses)
npm run prisma:seed

# Verify Database Integrity
npm run db:verify
```

### Step 3: Start the Backend API Server
```powershell
npm run start:backend
```
- API Base URL: `http://localhost:4000`
- Swagger Documentation: `http://localhost:4000/api/docs`
- WebSocket Real-Time Server: `ws://localhost:4000`

### Step 4: Start the Frontend Web Application
In a separate terminal:
```powershell
npm run start:frontend
```
- Open your browser to: `http://localhost:3000`

---

## 7. Running Automated Tests

Run backend unit and end-to-end integration tests:
```powershell
npm run test:backend
npm run test:e2e
```

---

## 8. Optional Local Docker Setup

To run the entire system (PostgreSQL + NestJS Backend + Next.js Frontend) in Docker:
```bash
docker compose up --build -d
```
- Frontend: `http://localhost:3000`
- Backend Swagger: `http://localhost:4000/api/docs`
- PostgreSQL: `localhost:5432`
