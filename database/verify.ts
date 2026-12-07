import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyDatabase() {
  console.log('=====================================================');
  console.log('--- HOSPITALOS DATABASE RIGOROUS VERIFICATION ---');
  console.log('=====================================================\n');

  let allPassed = true;

  function report(name: string, condition: boolean, detail: string) {
    if (condition) {
      console.log(`[PASS] ${name}: ${detail}`);
    } else {
      console.error(`[FAIL] ${name}: ${detail}`);
      allPassed = false;
    }
  }

  // 1. Department Count
  const deptCount = await prisma.department.count();
  report('Departments Count', deptCount === 10, `Found ${deptCount} (Expected: 10)`);

  // 2. Doctor Count
  const doctorCount = await prisma.doctor.count();
  report('Total Doctors Count', doctorCount === 50, `Found ${doctorCount} (Expected: 50)`);

  // 3. Doctors Per Department
  const depts = await prisma.department.findMany({
    include: {
      _count: { select: { doctors: true, nurses: true } }
    }
  });

  const allDeptsHave5Docs = depts.every(d => d._count.doctors === 5);
  report(
    'Doctors Per Department',
    allDeptsHave5Docs,
    allDeptsHave5Docs
      ? 'Every department has exactly 5 doctors'
      : depts.map(d => `${d.name}: ${d._count.doctors}`).join(', ')
  );

  // 4. Nurses Count
  const nurseCount = await prisma.nurse.count();
  report('Nurses Count', nurseCount === 150, `Found ${nurseCount} (Expected: 150)`);

  // 5. Patients Count
  const patientCount = await prisma.patient.count();
  report('Patients Count', patientCount === 600, `Found ${patientCount} (Expected: 600)`);

  // 6. Staff Counts by Category
  const staffCounts = await prisma.staff.groupBy({
    by: ['staffType'],
    _count: true
  });
  console.log('\n--- Staff Breakdown ---');
  for (const s of staffCounts) {
    const isWithinRange = s._count >= 10 && s._count <= 20;
    report(`Staff Type ${s.staffType}`, isWithinRange, `Count: ${s._count} (Expected: 10-20)`);
  }

  // 7. Negative Inventory Check
  const negativeInventory = await prisma.inventory.count({
    where: { quantity: { lt: 0 } }
  });
  report('Negative Inventory Check', negativeInventory === 0, `Violations: ${negativeInventory}`);

  // 8. Conflicting Active Bed Allocation Check
  const activeAdmissions = await prisma.admission.findMany({
    where: { status: 'ACTIVE' },
    select: { bedId: true }
  });
  const bedIdSet = new Set<string>();
  let conflictingBeds = 0;
  for (const adm of activeAdmissions) {
    if (bedIdSet.has(adm.bedId)) conflictingBeds++;
    bedIdSet.add(adm.bedId);
  }
  report(
    'Conflicting Bed Allocations',
    conflictingBeds === 0,
    `Active Admissions: ${activeAdmissions.length}, Conflicting: ${conflictingBeds}`
  );

  // 9. Financial Calculation Integrity (netAmount = totalAmount - discountAmount + taxAmount)
  const bills = await prisma.bill.findMany();
  let billCalculationErrors = 0;
  for (const b of bills) {
    const calculatedNet = Number(b.totalAmount) - Number(b.discountAmount) + Number(b.taxAmount);
    if (Math.abs(calculatedNet - Number(b.netAmount)) > 0.01) {
      billCalculationErrors++;
    }
  }
  report('Bill Calculation Integrity', billCalculationErrors === 0, `Violations: ${billCalculationErrors} / ${bills.length} bills`);

  // 10. Payment Consistency Check
  const payments = await prisma.payment.findMany({
    where: { status: 'SUCCESS' }
  });
  const paymentByBill: Record<string, number> = {};
  for (const p of payments) {
    paymentByBill[p.billId] = (paymentByBill[p.billId] || 0) + Number(p.amount);
  }
  let paymentInconsistencies = 0;
  for (const b of bills) {
    const totalPaid = paymentByBill[b.id] || 0;
    if (Math.abs(totalPaid - Number(b.paidAmount)) > 0.01) {
      paymentInconsistencies++;
    }
  }
  report('Payment Consistency Check', paymentInconsistencies === 0, `Violations: ${paymentInconsistencies}`);

  // 11. Duplicate Checks
  const duplicateMRN = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*) - COUNT(DISTINCT mrn) as count FROM "Patient";
  `;
  report('Unique MRN Check', Number(duplicateMRN[0].count) === 0, `Duplicates: ${duplicateMRN[0].count}`);

  const duplicateDoctorLic = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*) - COUNT(DISTINCT "licenseNumber") as count FROM "Doctor";
  `;
  report('Unique Doctor License Check', Number(duplicateDoctorLic[0].count) === 0, `Duplicates: ${duplicateDoctorLic[0].count}`);

  // Summary counts of other entities
  console.log('\n--- Additional Operational Entity Counts ---');
  console.log(`Rooms: ${await prisma.room.count()}`);
  console.log(`Beds: ${await prisma.bed.count()}`);
  console.log(`Medicines: ${await prisma.medicine.count()}`);
  console.log(`Inventory records: ${await prisma.inventory.count()}`);
  console.log(`Appointments: ${await prisma.appointment.count()}`);
  console.log(`Queue tickets: ${await prisma.queueTicket.count()}`);
  console.log(`Encounters: ${await prisma.encounter.count()}`);
  console.log(`Medical records: ${await prisma.medicalRecord.count()}`);
  console.log(`Lab orders: ${await prisma.labOrder.count()}`);
  console.log(`Lab samples: ${await prisma.labSample.count()}`);
  console.log(`Lab reports: ${await prisma.labReport.count()}`);
  console.log(`Prescriptions: ${await prisma.prescription.count()}`);
  console.log(`Admissions: ${await prisma.admission.count()}`);
  console.log(`Discharges: ${await prisma.discharge.count()}`);
  console.log(`Bills: ${await prisma.bill.count()}`);
  console.log(`Payments: ${await prisma.payment.count()}`);
  console.log(`Pharmacy transactions: ${await prisma.pharmacyTransaction.count()}`);
  console.log(`Resources: ${await prisma.resource.count()}`);
  console.log(`Equipment: ${await prisma.equipment.count()}`);
  console.log(`Audit logs: ${await prisma.auditLog.count()}`);
  console.log(`Notifications: ${await prisma.notification.count()}`);

  console.log('\n=====================================================');
  if (allPassed) {
    console.log('✅ ALL DATABASE VERIFICATIONS PASSED 100% PERFECTLY!');
  } else {
    console.error('❌ SOME DATABASE VERIFICATIONS FAILED.');
    process.exit(1);
  }
  console.log('=====================================================\n');
}

verifyDatabase()
  .catch(e => {
    console.error('Error during verification:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
