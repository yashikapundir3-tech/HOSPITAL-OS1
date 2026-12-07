# HospitalOS — Real-Time Hospital Operations & Patient Journey Management Platform

[![CI/CD Pipeline](https://github.com/hospitalos/hospitalos/actions/workflows/ci.yml/badge.svg)](https://github.com/hospitalos/hospitalos/actions/workflows/ci.yml)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-blue.svg)](https://www.postgresql.org/)
[![Prisma ORM](https://img.shields.io/badge/Prisma-5.22.0-indigo.svg)](https://www.prisma.io/)
[![NestJS](https://img.shields.io/badge/NestJS-10-red.svg)](https://nestjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 1. Project Overview

**HospitalOS** is a comprehensive, production-grade, centralized Hospital Operating System that connects patients, doctors, nurses, receptionists, laboratory technicians, pharmacy staff, billing officers, and healthcare executives.

The platform manages the complete patient journey from end to end:
```
Patient Registration → Appointment Booking → Check-In → Live Queue Token → Doctor Consultation 
  → Diagnostics & Laboratory Accessioning → Verified Lab Reports → E-Prescriptions 
  → Pharmacy Stock Dispensing → Inpatient Bed Allocation / Admission → Itemized Billing & UPI Payments 
  → Clinical Discharge Summary → Post-Discharge Follow-up
```

---

## 2. Technology Stack

- **Primary Source of Truth**: PostgreSQL 18.x (`hospital_analytics`)
- **Object-Relational Mapping (ORM)**: Prisma ORM 5.22
- **Backend API Server**: NestJS 10, TypeScript, REST, Swagger/OpenAPI, Passport JWT, bcrypt
- **Real-Time Gateway**: Socket.IO / WebSockets (token calls, bed census, alarms)
- **Frontend Web Application**: Next.js 14, React 18, TypeScript, Tailwind CSS, Recharts, Lucide React
- **DevOps & Containerization**: Multi-stage Dockerfiles, Docker Compose, GitHub Actions CI/CD

---

## 3. Database Architecture & Demonstration Data

The PostgreSQL database `hospital_analytics` is 100% normalized and seeded with synthetic Indian demonstration records using a deterministic PRNG:

| Entity | Seed Count | Verification Status | Business Rule Details |
| :--- | :--- | :--- | :--- |
| **Departments** | **10** | **PASS** | Cardiology, Neurology, Orthopedics, Pediatrics, Gynecology, General Medicine, Dermatology, ENT, Ophthalmology, General Surgery |
| **Doctors** | **50** | **PASS** | Exactly 5 senior consultant doctors per department |
| **Nurses** | **150** | **PASS** | 15 nurses per department across Morning, Evening, and Night shifts |
| **Patients** | **600** | **PASS** | Unique synthetic records with MRN, blood groups, contacts, insurance details |
| **Lab Staff** | **15** | **PASS** | Licensed laboratory technologists |
| **Pharmacy Staff** | **15** | **PASS** | Registered hospital pharmacists |
| **Billing Staff** | **15** | **PASS** | Medical billing and TPA claims executives |
| **Reception Staff** | **15** | **PASS** | Front desk triage & registration officers |
| **General Staff** | **15** | **PASS** | Operations coordinators & facilities staff |
| **Rooms & Beds** | **30 / 72** | **PASS** | ICU, General Ward, Private, Semi-Private, Emergency beds |
| **Medicines** | **15** | **PASS** | 15 essential drug lines with batch numbers, unit costs, and reorder levels |
| **Appointments** | **200** | **PASS** | Doctor schedule validation with unique `(doctorId, appointmentDate, timeSlot)` |
| **Queue Tickets** | **116** | **PASS** | Normal, Urgent, and Emergency priorities with wait time estimations |
| **Encounters** | **101** | **PASS** | Clinical encounter sessions with physical examination notes |
| **Medical Records** | **101** | **PASS** | Electronic medical records with structured JSON vital signs (BP, Pulse, Temp, SpO2, Weight) |
| **Lab Orders & Reports**| **34** | **PASS** | Barcode-accessioned samples and verified clinical reports |
| **Prescriptions** | **101** | **PASS** | Electronic prescriptions linked to clinical encounters |
| **Inpatient Admissions**| **35** | **PASS** | 20 active admissions with **strictly zero conflicting active bed allocations** |
| **Discharges** | **15** | **PASS** | Completed discharges with bed release back to AVAILABLE |
| **Bills & Invoices** | **101** | **PASS** | Strict net amount verification: `net = total - discount + tax` |
| **Payments** | **101** | **PASS** | Reconciled multi-modal payments (Cash, UPI, Cards, Insurance) |

---

## 4. Test Demo User Credentials

All demonstration accounts use the standardized development password:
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

## 5. Application Modules Overview

1. **Hospital Command Center (`/`)**: Executive operational dashboard featuring live KPIs, active emergency triage counters, department patient load bar charts, and real-time hospital telemetry feeds.
2. **Hospital Digital Twin (`/digital-twin`)**: Non-AI operational replica of the 5-story facility displaying real-time ward rooms, individual bed status (Available in emerald, Occupied in rose), biomedical equipment (MRI, CT, Ventilator, Defibrillator), and campus resources (Liquid Oxygen Plant, Ambulances).
3. **Operational Analytics (`/analytics`)**: Bottleneck detection, average consultation waiting times, clinical throughput, bed occupancy by room category, and revenue distribution charts.
4. **Patient Management (`/patients`)**: Search across 600 records by name/MRN/phone, pagination, comprehensive patient profiles, and new patient registration.
5. **Patient Journey (`/patient-journey`)**: Interactive chronological timeline showing a patient's complete lifecycle with expandable clinical notes, prescriptions, and verified lab values.
6. **Appointment Scheduling (`/appointments`)**: Slot booking with conflict prevention, rescheduling, cancellation, and one-click patient check-in.
7. **Queue Management (`/queues`)**: Live token displays, doctor patient calling with audio announcement simulation, and walk-in ticket issuing.
8. **Doctor Management (`/doctors`)**: Directory of 50 doctors across 10 clinical specialties with operational duty toggling.
9. **Nurse Management (`/nurses`)**: Roster of 150 nurses with shift filtering (Morning, Evening, Night) and shift reassignments.
10. **Support Staff (`/staff`)**: Technical personnel directory for Laboratory, Pharmacy, Billing, and Reception.
11. **Bed & Admission Management (`/beds`)**: Ward map, patient admission with conflict protection, bed transfers, and clinical discharge with automatic bed release.
12. **Laboratory & Diagnostics (`/laboratory`)**: Diagnostic catalog, specimen accessioning with barcodes, and pathologist report verification.
13. **Pharmacy & Stock Ledger (`/pharmacy`)**: Drug catalog, FIFO inventory deduction, low-stock warnings, and batch restocking.
14. **Billing & Payments (`/billing`)**: Invoice generation, itemized charges, and payment recording against outstanding balances.
15. **Clinical Departments (`/departments`)**: 10 clinical specialties overview with staff distribution and room allocations.
16. **Security & Audit Logs (`/audit-logs`)**: Immutable audit trail of operational actions recorded in PostgreSQL.

---

## 6. How to Run HospitalOS Locally

### Prerequisites
- **Node.js**: v20 or higher
- **PostgreSQL**: 16+ running on port `5432` with database `hospital_analytics`

### Step 1: Environment Configuration
Check the `.env` file at the root:
```env
DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/hospital_analytics?schema=public"
JWT_SECRET="hospitalos_super_secret_jwt_key_2026_secure_key"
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

## 8. Docker & Docker Compose Deployment

To run the entire system (PostgreSQL + NestJS Backend + Next.js Frontend) in Docker:
```bash
docker compose up --build -d
```
- Frontend: `http://localhost:3000`
- Backend Swagger: `http://localhost:4000/api/docs`
- PostgreSQL: `localhost:5432`
