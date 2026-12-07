# HospitalOS Database Architecture & Verification Guide

## Database Engine
- **RDBMS**: PostgreSQL 18.x
- **ORM**: Prisma ORM 5.x
- **Database Name**: `hospital_analytics`
- **Default Port**: `5432`

## Schema Entities (30 Core Models)
1. **User**: Authentication, roles, contacts.
2. **Department**: 10 clinical & operational departments.
3. **Patient**: Demographics, medical record number (MRN), insurance, emergency contacts.
4. **Doctor**: Medical license, specialization, OPD room, fee, schedule availability.
5. **Nurse**: Ward assignment, shifts, department.
6. **Staff**: Laboratory, pharmacy, billing, reception, and general administration.
7. **Appointment**: Patient-doctor slot scheduling with unique constraint per slot.
8. **Queue**: Department-level daily active queue registers.
9. **QueueTicket**: Real-time patient tokens, priority classification (Normal, Urgent, Emergency), wait estimates.
10. **Encounter**: Outpatient/Inpatient/Emergency clinical interaction sessions.
11. **MedicalRecord**: Diagnoses, symptom records, vital signs (BP, Pulse, SpO2, Temp), treatment plans.
12. **LabOrder**: Diagnostic investigation orders.
13. **LabSample**: Sample barcoding, accessioning, phlebotomy tracking.
14. **LabReport**: Verified analytical findings with reference ranges.
15. **Medicine**: Drug master catalog with dosage, form, manufacturer, pricing.
16. **Inventory**: Batch tracking, storage location, stock quantities, expiry monitoring.
17. **Prescription**: Electronic prescriptions with dosage schedule.
18. **PharmacyTransaction**: Dispensing records, restock audits, stock ledger.
19. **Room**: Inpatient rooms (ICU, Private, General Ward, Emergency).
20. **Bed**: Individual hospital bed capacity with real-time status.
21. **Admission**: Patient IPD admission with single active bed constraints.
22. **Discharge**: Discharge summaries, patient condition, follow-up instructions.
23. **Bill**: Financial ledger, line items, taxes, discounts, net balances.
24. **Payment**: Multi-modal payments (Cash, UPI, Cards, Insurance) and audit trail.
25. **Notification**: User-specific operational alerts and status pings.
26. **HospitalEvent**: System-wide telemetry and operational events.
27. **AuditLog**: Immutability audit logging of critical actions.
28. **Resource**: Infrastructure assets (Ambulances, Oxygen Plants, Power Generators).
29. **Equipment**: Biomedical equipment tracking, serial numbers, maintenance schedules.

## Verification Requirements
- **Departments**: Exactly 10
- **Doctors**: Exactly 50 (5 per department)
- **Nurses**: Exactly 150
- **Patients**: Exactly 600 unique records
- **Staff**: 10–20 per functional department (Lab, Billing, Reception, Pharmacy, Admin)
- **Zero integrity violations**: Zero orphan records, zero negative inventory, zero conflicting active bed assignments, strictly consistent financial tallies.

## How to Verify
Execute the automated TypeScript verification:
```powershell
npm run db:verify
```
Or execute the SQL verification query directly in PostgreSQL:
```powershell
psql -U postgres -d hospital_analytics -f database/verification.sql
```
