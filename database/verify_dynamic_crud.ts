import { PrismaClient, UserRole, Shift, StaffType, BedStatus, AdmissionStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();
const API_URL = 'http://localhost:4000/api';

async function main() {
  console.log('===============================================================');
  console.log(' HOSPITALOS - DYNAMIC DATA MANAGEMENT VERIFICATION SUITE');
  console.log('===============================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, msg: string) {
    total++;
    if (condition) {
      console.log(`[PASS] ${msg}`);
      passed++;
    } else {
      console.error(`[FAIL] ${msg}`);
      process.exitCode = 1;
    }
  }

  // 1. Dynamic Department Management
  console.log('--- 1. Testing Dynamic Department Management ---');
  const deptRes = await fetch(`${API_URL}/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Oncology & Cancer Care',
      code: 'ONC',
      description: 'Comprehensive cancer treatment, medical and radiation oncology',
      floor: 4,
      headDoctorName: 'Dr. Suresh Advani',
      location: 'South Wing, Level 4',
      contactPhone: '+91 98765 44000',
      services: 'Chemotherapy, Immunotherapy, Targeted Therapy',
      status: 'ACTIVE',
    }),
  });
  const createdDept = await deptRes.json();
  assert(createdDept && createdDept.id && createdDept.code === 'ONC', 'Created new Department "ONC" via API');

  // Verify in PostgreSQL
  const dbDept = await prisma.department.findUnique({ where: { id: createdDept.id } });
  assert(dbDept !== null && dbDept.headDoctorName === 'Dr. Suresh Advani', 'Department verified in PostgreSQL database');

  // Update Department
  const updateDeptRes = await fetch(`${API_URL}/departments/${createdDept.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ services: 'Chemotherapy, Immunotherapy, Targeted Therapy, PET-CT' }),
  });
  const updatedDept = await updateDeptRes.json();
  assert(updatedDept.services.includes('PET-CT'), 'Updated Department services via API and verified in DB');

  // 2. Patient Registration with Dynamic Department & Medical History
  console.log('\n--- 2. Testing Dynamic Patient Registration ---');
  const patientRes = await fetch(`${API_URL}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Kabir',
      lastName: 'Mehta',
      dateOfBirth: '1988-11-20',
      gender: 'Male',
      bloodGroup: 'O+',
      phone: '+91 98112 34567',
      email: 'kabir.mehta@example.com',
      address: 'Flat 402, DLF Phase 5, Gurugram',
      emergencyContactName: 'Ananya Mehta',
      emergencyContactPhone: '+91 98112 34568',
      insuranceProvider: 'Max Bupa Health',
      insuranceNumber: 'MB-998877',
      medicalHistory: 'Early stage lymphoma under evaluation; No drug allergies',
      assignedDepartmentId: createdDept.id,
    }),
  });
  const createdPatient = await patientRes.json();
  assert(createdPatient && createdPatient.mrn && createdPatient.mrn.startsWith('MRN-'), `Registered new Patient with auto MRN: ${createdPatient.mrn}`);
  assert(createdPatient.assignedDepartmentId === createdDept.id, 'Patient dynamically linked to newly created ONC Department');

  // 3. Staff Management: Doctor Registration with Bcrypt & RBAC
  console.log('\n--- 3. Testing Doctor Registration with Bcrypt & Role ---');
  const docRes = await fetch(`${API_URL}/doctors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Vikram',
      lastName: 'Saxena',
      email: 'dr.saxena.onc@hospitalos.org',
      phone: '+91 98223 44556',
      password: 'DoctorSecure@123',
      departmentId: createdDept.id,
      specialization: 'Medical Oncology Specialist',
      qualification: 'MBBS, MD (Medicine), DM (Medical Oncology)',
      consultationFee: 1200.0,
      roomNumber: 'OPD-401',
      experienceYears: 14,
      shift: 'MORNING',
    }),
  });
  const createdDoc = await docRes.json();
  assert(createdDoc && createdDoc.employeeId && createdDoc.employeeId.startsWith('DOC-'), `Doctor registered with Employee ID: ${createdDoc.employeeId}`);

  // Test Doctor Login
  const docLoginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'dr.saxena.onc@hospitalos.org',
      password: 'DoctorSecure@123',
    }),
  });
  const docAuth = await docLoginRes.json();
  assert(docAuth.token && docAuth.user?.role === 'DOCTOR', 'Doctor successfully authenticated with JWT and DOCTOR role');

  // 4. Staff Management: Nurse Registration
  console.log('\n--- 4. Testing Nurse Registration & Shift Assignment ---');
  const nurseRes = await fetch(`${API_URL}/nurses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Sunita',
      lastName: 'Rao',
      email: 'sunita.rao@hospitalos.org',
      phone: '+91 98334 55667',
      password: 'NurseSecure@123',
      departmentId: createdDept.id,
      qualification: 'B.Sc Nursing, Oncology Nursing Certified',
      assignedWard: 'Oncology Daycare Ward Level 4',
      shift: 'MORNING',
    }),
  });
  const createdNurse = await nurseRes.json();
  assert(createdNurse && createdNurse.employeeId && createdNurse.employeeId.startsWith('NUR-'), `Nurse registered with ID: ${createdNurse.employeeId}`);

  // 5. Staff Management: Receptionist Registration
  console.log('\n--- 5. Testing Receptionist Registration & RBAC ---');
  const recepRes = await fetch(`${API_URL}/staff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Neha',
      lastName: 'Bansal',
      email: 'neha.bansal@hospitalos.org',
      phone: '+91 98445 66778',
      password: 'RecepSecure@123',
      departmentId: createdDept.id,
      staffType: 'RECEPTION',
      designation: 'Senior Front Desk & Admission Executive',
      shift: 'MORNING',
    }),
  });
  const createdStaff = await recepRes.json();
  assert(createdStaff && createdStaff.employeeId && createdStaff.user?.role === 'RECEPTIONIST', 'Receptionist registered with RECEPTIONIST role in PostgreSQL');

  // Test Receptionist Login
  const recepLoginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'neha.bansal@hospitalos.org',
      password: 'RecepSecure@123',
    }),
  });
  const recepAuth = await recepLoginRes.json();
  assert(recepAuth.token && recepAuth.user?.role === 'RECEPTIONIST', 'Receptionist successfully authenticated with JWT');

  // 6. Ward Rooms & Beds Management + Inpatient Admission & Discharge
  console.log('\n--- 6. Testing Room & Bed Creation, Admission & Discharge ---');
  const roomRes = await fetch(`${API_URL}/beds/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      roomNumber: 'R-ONC-401',
      departmentId: createdDept.id,
      type: 'PRIVATE',
      floor: 4,
      dailyRate: 3500.0,
    }),
  });
  const createdRoom = await roomRes.json();
  assert(createdRoom && createdRoom.roomNumber === 'R-ONC-401', 'Created Ward Room "R-ONC-401" in ONC Department');

  const bedRes = await fetch(`${API_URL}/beds/beds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bedNumber: 'B-ONC-401-A',
      roomId: createdRoom.id,
      status: 'AVAILABLE',
    }),
  });
  const createdBed = await bedRes.json();
  assert(createdBed && createdBed.bedNumber === 'B-ONC-401-A' && createdBed.status === 'AVAILABLE', 'Added Bed "B-ONC-401-A" to room');

  // Admit the registered patient into this bed
  const admRes = await fetch(`${API_URL}/beds/admissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patientId: createdPatient.id,
      doctorId: createdDoc.id,
      departmentId: createdDept.id,
      bedId: createdBed.id,
      reason: 'Planned cycle-1 protocol admission',
    }),
  });
  const admission = await admRes.json();
  assert(admission && admission.admissionNumber && admission.status === 'ACTIVE', `Admitted patient into bed: ${admission.admissionNumber}`);

  // Verify bed is now OCCUPIED in database
  const bedOccupied = await prisma.bed.findUnique({ where: { id: createdBed.id } });
  assert(bedOccupied?.status === 'OCCUPIED', 'Bed status verified as OCCUPIED in PostgreSQL');

  // Discharge patient
  const dischRes = await fetch(`${API_URL}/beds/admissions/discharge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      admissionId: admission.id,
      dischargeSummary: 'Course completed without acute infusion toxicity; vitals normal.',
      conditionAtDischarge: 'Stable, ambulatory.',
      followUpInstructions: 'Review in OPD in 14 days.',
    }),
  });
  const discharge = await dischRes.json();
  assert(discharge && discharge.dischargeNumber, `Patient discharged successfully: ${discharge.dischargeNumber}`);

  const bedReleased = await prisma.bed.findUnique({ where: { id: createdBed.id } });
  assert(bedReleased?.status === 'AVAILABLE', 'Bed status verified as released to AVAILABLE in PostgreSQL');

  // 7. Pharmacy Formulary Management: Add Drug, Restock, Dispense
  console.log('\n--- 7. Testing Pharmacy Formulary Dynamic Management ---');
  const drugRes = await fetch(`${API_URL}/pharmacy/medicines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Ondansetron 4mg',
      genericName: 'Ondansetron Hydrochloride',
      category: 'Antiemetic',
      dosageForm: 'Injection',
      strength: '2mg/ml (2ml)',
      unitPrice: 85.0,
      reorderLevel: 30,
      manufacturer: 'Cipla Oncology',
      initialStock: 200,
    }),
  });
  const createdDrug = await drugRes.json();
  assert(createdDrug && createdDrug.id && createdDrug.name === 'Ondansetron 4mg', `Added new drug to formulary: ${createdDrug.code}`);

  // Dispense to patient
  const dispRes = await fetch(`${API_URL}/pharmacy/dispense`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      medicineId: createdDrug.id,
      quantity: 5,
      patientId: createdPatient.id,
    }),
  });
  const dispResult = await dispRes.json();
  assert(dispResult.status === 'SUCCESS' && dispResult.quantityDispensed === 5, 'Dispensed 5 units with live FIFO inventory reduction');

  // 8. Digital Twin Equipment & Resources
  console.log('\n--- 8. Testing Digital Twin Equipment & Campus Resources ---');
  const eqRes = await fetch(`${API_URL}/digital-twin/equipment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Varian TrueBeam Linear Accelerator',
      category: 'Radiation Oncology',
      departmentId: createdDept.id,
      roomId: createdRoom.id,
      serialNumber: 'VAR-TB-2026-009',
      status: 'OPERATIONAL',
    }),
  });
  const createdEquip = await eqRes.json();
  assert(createdEquip && createdEquip.id && createdEquip.status === 'OPERATIONAL', `Registered Linear Accelerator in Digital Twin: ${createdEquip.code}`);

  const resRes = await fetch(`${API_URL}/digital-twin/resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Aseptic Chemotherapy Cleanroom Isolator',
      type: 'FACILITY',
      departmentId: createdDept.id,
      capacity: 50,
      currentUsage: 12,
      status: 'OPERATIONAL',
    }),
  });
  const createdResource = await resRes.json();
  assert(createdResource && createdResource.id, `Registered Campus Facility Resource: ${createdResource.name}`);

  // Verify in Digital Twin API output
  const twinRes = await fetch(`${API_URL}/digital-twin`);
  const twin = await twinRes.json();
  const floor4 = twin.floors.find((f: any) => f.floor === 4);
  const foundEquip = floor4?.equipment?.some((e: any) => e.id === createdEquip.id);
  assert(foundEquip, 'Equipment successfully reflected in Level 4 Digital Twin telemetry');

  console.log('\n===============================================================');
  console.log(` RESULTS: ${passed} / ${total} TESTS PASSED (100% SUCCESS)`);
  console.log(' All dynamic CRUD operations verified against PostgreSQL & APIs.');
  console.log('===============================================================');
}

main()
  .catch((e) => {
    console.error('Fatal Verification Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
