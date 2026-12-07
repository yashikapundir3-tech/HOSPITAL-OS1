-- ============================================================================
-- HOSPITALOS DATABASE VERIFICATION SCRIPT
-- Verifies schema integrity, required entity counts, and business rules
-- ============================================================================

-- 1. Verify Entity Counts
SELECT 'Departments' AS entity, COUNT(*) AS actual_count, 10 AS expected_count, 
  CASE WHEN COUNT(*) = 10 THEN 'PASS' ELSE 'FAIL' END AS status 
FROM "Department";

SELECT 'Doctors' AS entity, COUNT(*) AS actual_count, 50 AS expected_count, 
  CASE WHEN COUNT(*) = 50 THEN 'PASS' ELSE 'FAIL' END AS status 
FROM "Doctor";

-- Verify Exactly 5 doctors per department
SELECT d.name AS department, COUNT(doc.id) AS doctor_count,
  CASE WHEN COUNT(doc.id) = 5 THEN 'PASS' ELSE 'FAIL' END AS status
FROM "Department" d
LEFT JOIN "Doctor" doc ON d.id = doc."departmentId"
GROUP BY d.id, d.name
ORDER BY d.name;

SELECT 'Nurses' AS entity, COUNT(*) AS actual_count, 150 AS expected_count, 
  CASE WHEN COUNT(*) = 150 THEN 'PASS' ELSE 'FAIL' END AS status 
FROM "Nurse";

SELECT 'Patients' AS entity, COUNT(*) AS actual_count, 600 AS expected_count, 
  CASE WHEN COUNT(*) = 600 THEN 'PASS' ELSE 'FAIL' END AS status 
FROM "Patient";

-- Staff counts by type
SELECT "staffType", COUNT(*) AS staff_count,
  CASE WHEN COUNT(*) BETWEEN 10 AND 20 THEN 'PASS' ELSE 'FAIL' END AS status
FROM "Staff"
GROUP BY "staffType"
ORDER BY "staffType";

-- 2. Verify Additional Operational Data
SELECT 'Rooms' AS entity, COUNT(*) AS actual_count FROM "Room";
SELECT 'Beds' AS entity, COUNT(*) AS actual_count FROM "Bed";
SELECT 'Medicines' AS entity, COUNT(*) AS actual_count FROM "Medicine";
SELECT 'Inventory Batches' AS entity, COUNT(*) AS actual_count FROM "Inventory";
SELECT 'Appointments' AS entity, COUNT(*) AS actual_count FROM "Appointment";
SELECT 'Queue Tickets' AS entity, COUNT(*) AS actual_count FROM "QueueTicket";
SELECT 'Encounters' AS entity, COUNT(*) AS actual_count FROM "Encounter";
SELECT 'Medical Records' AS entity, COUNT(*) AS actual_count FROM "MedicalRecord";
SELECT 'Lab Orders' AS entity, COUNT(*) AS actual_count FROM "LabOrder";
SELECT 'Lab Samples' AS entity, COUNT(*) AS actual_count FROM "LabSample";
SELECT 'Lab Reports' AS entity, COUNT(*) AS actual_count FROM "LabReport";
SELECT 'Prescriptions' AS entity, COUNT(*) AS actual_count FROM "Prescription";
SELECT 'Admissions' AS entity, COUNT(*) AS actual_count FROM "Admission";
SELECT 'Discharges' AS entity, COUNT(*) AS actual_count FROM "Discharge";
SELECT 'Bills' AS entity, COUNT(*) AS actual_count FROM "Bill";
SELECT 'Payments' AS entity, COUNT(*) AS actual_count FROM "Payment";
SELECT 'Pharmacy Transactions' AS entity, COUNT(*) AS actual_count FROM "PharmacyTransaction";
SELECT 'Resources' AS entity, COUNT(*) AS actual_count FROM "Resource";
SELECT 'Equipment' AS entity, COUNT(*) AS actual_count FROM "Equipment";
SELECT 'Audit Logs' AS entity, COUNT(*) AS actual_count FROM "AuditLog";
SELECT 'Notifications' AS entity, COUNT(*) AS actual_count FROM "Notification";

-- 3. Integrity Checks: Orphan records
SELECT 'Orphan Doctors' AS check_name, COUNT(*) AS violations
FROM "Doctor" doc
LEFT JOIN "Department" dept ON doc."departmentId" = dept.id
LEFT JOIN "User" u ON doc."userId" = u.id
WHERE dept.id IS NULL OR u.id IS NULL;

SELECT 'Orphan Nurses' AS check_name, COUNT(*) AS violations
FROM "Nurse" n
LEFT JOIN "Department" dept ON n."departmentId" = dept.id
LEFT JOIN "User" u ON n."userId" = u.id
WHERE dept.id IS NULL OR u.id IS NULL;

SELECT 'Orphan Staff' AS check_name, COUNT(*) AS violations
FROM "Staff" s
LEFT JOIN "User" u ON s."userId" = u.id
WHERE u.id IS NULL;

SELECT 'Orphan Appointments' AS check_name, COUNT(*) AS violations
FROM "Appointment" a
LEFT JOIN "Patient" p ON a."patientId" = p.id
LEFT JOIN "Doctor" d ON a."doctorId" = d.id
LEFT JOIN "Department" dept ON a."departmentId" = dept.id
WHERE p.id IS NULL OR d.id IS NULL OR dept.id IS NULL;

-- 4. Negative Inventory Check
SELECT 'Negative Inventory' AS check_name, COUNT(*) AS violations
FROM "Inventory"
WHERE quantity < 0;

-- 5. Conflicting Active Bed Allocation Check
SELECT 'Conflicting Bed Allocations' AS check_name, COUNT(*) AS violations
FROM (
  SELECT "bedId", COUNT(*) AS active_count
  FROM "Admission"
  WHERE status = 'ACTIVE'
  GROUP BY "bedId"
  HAVING COUNT(*) > 1
) sub;

-- 6. Financial Integrity Check (Bill Net Amount vs Total - Discount + Tax)
SELECT 'Invalid Bill Calculations' AS check_name, COUNT(*) AS violations
FROM "Bill"
WHERE "netAmount" != ("totalAmount" - "discountAmount" + "taxAmount");

-- 7. Payment Consistency Check (Paid Amount vs Sum of Successful Payments)
SELECT 'Inconsistent Bill Payments' AS check_name, COUNT(*) AS violations
FROM (
  SELECT b.id, b."paidAmount", COALESCE(SUM(p.amount), 0) AS actual_paid
  FROM "Bill" b
  LEFT JOIN "Payment" p ON b.id = p."billId" AND p.status = 'SUCCESS'
  GROUP BY b.id, b."paidAmount"
  HAVING b."paidAmount" != COALESCE(SUM(p.amount), 0)
) sub;

-- 8. Duplicate IDs or Unique Constraint Violations
SELECT 'Duplicate MRN' AS check_name, COUNT(*) - COUNT(DISTINCT mrn) AS violations FROM "Patient";
SELECT 'Duplicate Doctor Lic' AS check_name, COUNT(*) - COUNT(DISTINCT "licenseNumber") AS violations FROM "Doctor";
SELECT 'Duplicate User Email' AS check_name, COUNT(*) - COUNT(DISTINCT email) AS violations FROM "User";
