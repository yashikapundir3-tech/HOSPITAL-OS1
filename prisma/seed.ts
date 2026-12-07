import { PrismaClient, UserRole, Shift, StaffType, AppointmentStatus, QueueTicketStatus, Priority, EncounterType, EncounterStatus, LabOrderStatus, SampleStatus, LabReportStatus, PrescriptionStatus, TransactionType, RoomType, BedStatus, AdmissionStatus, BillStatus, PaymentMethod, PaymentStatus, NotificationType, EventSeverity, ResourceStatus, EquipmentStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Seeded PRNG for exact reproducibility
let seed = 42;
function random(): number {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

function randInt(min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(random() * arr.length)];
}

// Indian Demonstration Names
const firstNamesMale = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Reyansh', 'Muhammad', 'Sai', 'Arnav', 'Aayan',
  'Krishna', 'Ishaan', 'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Advaith', 'Aaryan', 'Dhruv', 'Kabir',
  'Ritvik', 'Darsh', 'Kian', 'Rudra', 'Aarush', 'Ayush', 'Rishi', 'Devansh', 'Harsh', 'Manish',
  'Rajesh', 'Suresh', 'Ramesh', 'Amit', 'Sunil', 'Anil', 'Vikram', 'Sanjay', 'Deepak', 'Alok',
  'Gaurav', 'Naveen', 'Pankaj', 'Sachin', 'Rahul', 'Rohit', 'Karan', 'Mohit', 'Vivek', 'Nikhil'
];

const firstNamesFemale = [
  'Aanya', 'Aadhya', 'Aaradhya', 'Ananya', 'Pari', 'Anika', 'Navya', 'Angel', 'Diya', 'Myra',
  'Sara', 'Iraa', 'Ahana', 'Anvi', 'Prisha', 'Riya', 'Siya', 'Pooja', 'Priya', 'Neha',
  'Kavita', 'Sunita', 'Anita', 'Meena', 'Geeta', 'Sangeeta', 'Rekha', 'Shweta', 'Divya', 'Sneha',
  'Tanvi', 'Isha', 'Simran', 'Komal', 'Deepika', 'Ritu', 'Swati', 'Preeti', 'Nisha', 'Rashmi',
  'Jyoti', 'Megha', 'Payal', 'Shilpa', 'Vandana', 'Monika', 'Bhavna', 'Archana', 'Suman', 'Reena'
];

const lastNames = [
  'Sharma', 'Verma', 'Gupta', 'Singh', 'Kumar', 'Patel', 'Shah', 'Mehta', 'Joshi', 'Mishra',
  'Yadav', 'Trivedi', 'Pandey', 'Shukla', 'Bose', 'Chatterjee', 'Banerjee', 'Mukherjee', 'Dutta', 'Sengupta',
  'Nair', 'Menon', 'Pillai', 'Rao', 'Reddy', 'Choudhury', 'Iyer', 'Iyengar', 'Kulkarni', 'Deshmukh',
  'Patil', 'Pawar', 'Chauhan', 'Thakur', 'Rathore', 'Saxena', 'Bhatnagar', 'Mathur', 'Kapoor', 'Malhotra',
  'Khanna', 'Arora', 'Bhatia', 'Sethi', 'Chawla', 'Bansal', 'Agarwal', 'Goel', 'Mittal', 'Garg'
];

const indianCities = [
  'New Delhi', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow',
  'Chandigarh', 'Indore', 'Bhopal', 'Nagpur', 'Patna', 'Varanasi', 'Kochi', 'Coimbatore', 'Surat', 'Dehradun'
];

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

async function main() {
  console.log('--- STARTING HOSPITALOS SYNTHETIC DATABASE SEEDING ---');

  // Clear existing records in proper relational order
  console.log('Clearing existing records...');
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.hospitalEvent.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.bill.deleteMany();
  await prisma.discharge.deleteMany();
  await prisma.admission.deleteMany();
  await prisma.bed.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.room.deleteMany();
  await prisma.pharmacyTransaction.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.medicine.deleteMany();
  await prisma.labReport.deleteMany();
  await prisma.labSample.deleteMany();
  await prisma.labOrder.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.medicalRecord.deleteMany();
  await prisma.encounter.deleteMany();
  await prisma.queueTicket.deleteMany();
  await prisma.queue.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.nurse.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.department.deleteMany();
  await prisma.user.deleteMany();

  const standardPasswordHash = await bcrypt.hash('HospitalOS@2026', 10);

  // 1. Create Core Demo Role Users
  console.log('Creating demo role users...');
  const demoUsersData = [
    { email: 'admin@hospitalos.local', role: UserRole.ADMIN, firstName: 'Rajiv', lastName: 'Menon', phone: '+91 98100 11001' },
    { email: 'doctor@hospitalos.local', role: UserRole.DOCTOR, firstName: 'Vikram', lastName: 'Sengupta', phone: '+91 98100 11002' },
    { email: 'nurse@hospitalos.local', role: UserRole.NURSE, firstName: 'Priya', lastName: 'Nair', phone: '+91 98100 11003' },
    { email: 'receptionist@hospitalos.local', role: UserRole.RECEPTIONIST, firstName: 'Ananya', lastName: 'Sharma', phone: '+91 98100 11004' },
    { email: 'lab@hospitalos.local', role: UserRole.LAB_STAFF, firstName: 'Suresh', lastName: 'Verma', phone: '+91 98100 11005' },
    { email: 'pharmacy@hospitalos.local', role: UserRole.PHARMACY_STAFF, firstName: 'Deepak', lastName: 'Gupta', phone: '+91 98100 11006' },
    { email: 'billing@hospitalos.local', role: UserRole.BILLING_STAFF, firstName: 'Neha', lastName: 'Patel', phone: '+91 98100 11007' },
    { email: 'patient@hospitalos.local', role: UserRole.PATIENT, firstName: 'Aarav', lastName: 'Kapoor', phone: '+91 98100 11008' }
  ];

  const demoUsers: Record<string, any> = {};
  for (const u of demoUsersData) {
    demoUsers[u.role] = await prisma.user.create({
      data: {
        email: u.email,
        passwordHash: standardPasswordHash,
        role: u.role,
        firstName: u.firstName,
        lastName: u.lastName,
        phone: u.phone,
        isActive: true
      }
    });
  }

  // 2. Create Exactly 10 Departments
  console.log('Creating 10 Departments...');
  const deptConfigs = [
    { code: 'CARD', name: 'Cardiology', description: 'Comprehensive heart and cardiovascular care', floor: 2 },
    { code: 'NEUR', name: 'Neurology', description: 'Brain, spine, and nervous system disorders', floor: 3 },
    { code: 'ORTH', name: 'Orthopedics', description: 'Bone, joint, and musculoskeletal trauma care', floor: 1 },
    { code: 'PED', name: 'Pediatrics', description: 'Infant, child, and adolescent healthcare', floor: 2 },
    { code: 'GYN', name: 'Gynecology', description: 'Women health, maternity, and obstetrics', floor: 3 },
    { code: 'MED', name: 'General Medicine', description: 'Primary healthcare and internal medicine', floor: 1 },
    { code: 'DERM', name: 'Dermatology', description: 'Skin, hair, nail diseases and therapies', floor: 4 },
    { code: 'ENT', name: 'ENT', description: 'Ear, nose, throat and head-neck surgeries', floor: 4 },
    { code: 'OPHTH', name: 'Ophthalmology', description: 'Eye examinations, vision care, and microsurgery', floor: 4 },
    { code: 'SURG', name: 'General Surgery', description: 'Laparoscopic and operative surgical interventions', floor: 5 }
  ];

  const departments: any[] = [];
  for (const d of deptConfigs) {
    const dept = await prisma.department.create({ data: d });
    departments.push(dept);
  }

  // 3. Create Exactly 50 Doctors (Exactly 5 per department)
  console.log('Creating 50 Doctors (5 per department)...');
  const doctors: any[] = [];
  let docCount = 0;

  for (let deptIndex = 0; deptIndex < departments.length; deptIndex++) {
    const dept = departments[deptIndex];
    for (let i = 0; i < 5; i++) {
      docCount++;
      const isMale = random() > 0.4;
      const firstName = isMale ? pickRandom(firstNamesMale) : pickRandom(firstNamesFemale);
      const lastName = pickRandom(lastNames);
      const email = `doctor.${dept.code.toLowerCase()}.${i + 1}@hospitalos.local`;
      const empId = `DOC-${String(docCount).padStart(3, '0')}`;
      const licNo = `MCI-${2015 + (docCount % 10)}-${String(10000 + docCount)}`;

      // Attach first doctor to demo doctor user
      let userId: string;
      if (docCount === 1) {
        userId = demoUsers[UserRole.DOCTOR].id;
      } else {
        const u = await prisma.user.create({
          data: {
            email,
            passwordHash: standardPasswordHash,
            role: UserRole.DOCTOR,
            firstName,
            lastName,
            phone: `+91 ${randInt(90000, 99999)} ${randInt(10000, 99999)}`,
            isActive: true
          }
        });
        userId = u.id;
      }

      const doctor = await prisma.doctor.create({
        data: {
          userId,
          employeeId: empId,
          departmentId: dept.id,
          specialization: `Senior Consultant in ${dept.name}`,
          qualification: i % 2 === 0 ? 'MBBS, MD, DM' : 'MBBS, MS, MCh',
          licenseNumber: licNo,
          consultationFee: dept.name === 'Cardiology' || dept.name === 'Neurology' ? 1200.00 : 800.00,
          roomNumber: `OPD-${dept.floor}0${i + 1}`,
          isAvailable: true
        }
      });
      doctors.push(doctor);
    }
  }

  // 4. Create Exactly 150 Nurses (15 per department)
  console.log('Creating 150 Nurses...');
  const nurses: any[] = [];
  let nurseCount = 0;

  for (const dept of departments) {
    for (let i = 0; i < 15; i++) {
      nurseCount++;
      const isMale = random() > 0.8;
      const firstName = isMale ? pickRandom(firstNamesMale) : pickRandom(firstNamesFemale);
      const lastName = pickRandom(lastNames);
      const email = `nurse.${dept.code.toLowerCase()}.${i + 1}@hospitalos.local`;
      const empId = `NUR-${String(nurseCount).padStart(3, '0')}`;

      let userId: string;
      if (nurseCount === 1) {
        userId = demoUsers[UserRole.NURSE].id;
      } else {
        const u = await prisma.user.create({
          data: {
            email,
            passwordHash: standardPasswordHash,
            role: UserRole.NURSE,
            firstName,
            lastName,
            phone: `+91 ${randInt(90000, 99999)} ${randInt(10000, 99999)}`,
            isActive: true
          }
        });
        userId = u.id;
      }

      const nurse = await prisma.nurse.create({
        data: {
          userId,
          employeeId: empId,
          departmentId: dept.id,
          shift: i % 3 === 0 ? Shift.MORNING : i % 3 === 1 ? Shift.EVENING : Shift.NIGHT,
          qualification: i % 2 === 0 ? 'B.Sc. Nursing (Hons)' : 'GNM Certified Staff Nurse',
          isAvailable: true
        }
      });
      nurses.push(nurse);
    }
  }

  // 5. Create Other Staff (15 of each: Lab, Billing, Reception, Pharmacy, General)
  console.log('Creating Other Hospital Staff (75 total)...');
  const staffTypes = [
    { type: StaffType.LAB, role: UserRole.LAB_STAFF, prefix: 'LAB', title: 'Laboratory Technologist', demoRole: UserRole.LAB_STAFF },
    { type: StaffType.BILLING, role: UserRole.BILLING_STAFF, prefix: 'BIL', title: 'Billing & TPA Executive', demoRole: UserRole.BILLING_STAFF },
    { type: StaffType.RECEPTION, role: UserRole.RECEPTIONIST, prefix: 'REC', title: 'Front Desk Officer', demoRole: UserRole.RECEPTIONIST },
    { type: StaffType.PHARMACY, role: UserRole.PHARMACY_STAFF, prefix: 'PHR', title: 'Registered Pharmacist', demoRole: UserRole.PHARMACY_STAFF },
    { type: StaffType.GENERAL, role: UserRole.ADMIN, prefix: 'GEN', title: 'Operations Coordinator', demoRole: null }
  ];

  const allStaff: any[] = [];
  for (const st of staffTypes) {
    for (let i = 0; i < 15; i++) {
      const isMale = random() > 0.5;
      const firstName = isMale ? pickRandom(firstNamesMale) : pickRandom(firstNamesFemale);
      const lastName = pickRandom(lastNames);
      const email = `staff.${st.prefix.toLowerCase()}.${i + 1}@hospitalos.local`;
      const empId = `STF-${st.prefix}-${String(i + 1).padStart(3, '0')}`;

      let userId: string;
      if (i === 0 && st.demoRole) {
        userId = demoUsers[st.demoRole].id;
      } else {
        const u = await prisma.user.create({
          data: {
            email,
            passwordHash: standardPasswordHash,
            role: st.role,
            firstName,
            lastName,
            phone: `+91 ${randInt(90000, 99999)} ${randInt(10000, 99999)}`,
            isActive: true
          }
        });
        userId = u.id;
      }

      const staff = await prisma.staff.create({
        data: {
          userId,
          employeeId: empId,
          departmentId: departments[i % departments.length].id,
          staffType: st.type,
          designation: `${st.title} ${i + 1}`,
          isAvailable: true
        }
      });
      allStaff.push(staff);
    }
  }

  // 6. Create Exactly 600 Unique Synthetic Patients
  console.log('Creating Exactly 600 Patients...');
  const patients: any[] = [];
  const insuranceCompanies = ['Star Health Insurance', 'HDFC ERGO', 'ICICI Lombard', 'Care Health', 'Max Bupa', 'Bajaj Allianz'];

  for (let i = 0; i < 600; i++) {
    const isMale = random() > 0.5;
    const firstName = isMale ? pickRandom(firstNamesMale) : pickRandom(firstNamesFemale);
    const lastName = pickRandom(lastNames);
    const mrn = `MRN-2026-${String(i + 1).padStart(5, '0')}`;
    const age = randInt(5, 80);
    const dob = new Date(2026 - age, randInt(0, 11), randInt(1, 28));
    const city = pickRandom(indianCities);
    const phone = `+91 ${randInt(70000, 99999)} ${randInt(10000, 99999)}`;
    const hasInsurance = random() > 0.4;

    let userId: string | null = null;
    if (i === 0) {
      userId = demoUsers[UserRole.PATIENT].id;
    }

    const patient = await prisma.patient.create({
      data: {
        mrn,
        userId,
        firstName,
        lastName,
        dateOfBirth: dob,
        gender: isMale ? 'Male' : 'Female',
        bloodGroup: pickRandom(bloodGroups),
        phone,
        email: `patient.${i + 1}@example.com`,
        address: `${randInt(10, 999)}, Sector ${randInt(1, 45)}, ${city}`,
        emergencyContactName: `${pickRandom(firstNamesMale)} ${lastName}`,
        emergencyContactPhone: `+91 ${randInt(70000, 99999)} ${randInt(10000, 99999)}`,
        insuranceProvider: hasInsurance ? pickRandom(insuranceCompanies) : null,
        insuranceNumber: hasInsurance ? `INS-${randInt(10000000, 99999999)}` : null
      }
    });
    patients.push(patient);
  }

  // 7. Create Rooms and Beds
  console.log('Creating Rooms and Beds...');
  const rooms: any[] = [];
  const beds: any[] = [];
  const roomTypes = [RoomType.ICU, RoomType.GENERAL_WARD, RoomType.PRIVATE, RoomType.SEMI_PRIVATE, RoomType.EMERGENCY];

  let roomCount = 0;
  for (const dept of departments) {
    for (let r = 0; r < 3; r++) {
      roomCount++;
      const rType = roomTypes[(dept.floor + r) % roomTypes.length];
      const roomNum = `R-${dept.code}-${r + 1}`;
      const dailyRate = rType === RoomType.ICU ? 4500.00 : rType === RoomType.PRIVATE ? 3000.00 : 1200.00;

      const room = await prisma.room.create({
        data: {
          roomNumber: roomNum,
          departmentId: dept.id,
          type: rType,
          floor: dept.floor,
          dailyRate
        }
      });
      rooms.push(room);

      // Create 2-4 beds per room
      const bedsInRoom = rType === RoomType.GENERAL_WARD ? 4 : 2;
      for (let b = 1; b <= bedsInRoom; b++) {
        const bed = await prisma.bed.create({
          data: {
            bedNumber: `BED-${dept.code}-${r + 1}-${String.fromCharCode(64 + b)}`,
            roomId: room.id,
            status: BedStatus.AVAILABLE
          }
        });
        beds.push(bed);
      }
    }
  }

  // 8. Create Medicines and Inventory
  console.log('Creating Medicines and Inventory...');
  const medicineList = [
    { code: 'MED-001', name: 'Paracetamol 650mg', genericName: 'Acetaminophen', category: 'Analgesic', dosageForm: 'Tablet', strength: '650mg', unitPrice: 30.00, reorderLevel: 50, manufacturer: 'Cipla Ltd' },
    { code: 'MED-002', name: 'Amoxicillin + Clavulanate 625mg', genericName: 'Amoxiclav', category: 'Antibiotic', dosageForm: 'Tablet', strength: '625mg', unitPrice: 160.00, reorderLevel: 30, manufacturer: 'Alkem Labs' },
    { code: 'MED-003', name: 'Pantoprazole 40mg', genericName: 'Pantoprazole', category: 'Antacid', dosageForm: 'Tablet', strength: '40mg', unitPrice: 85.00, reorderLevel: 40, manufacturer: 'Sun Pharma' },
    { code: 'MED-004', name: 'Metformin 500mg', genericName: 'Metformin Hydrochloride', category: 'Antidiabetic', dosageForm: 'Tablet', strength: '500mg', unitPrice: 45.00, reorderLevel: 60, manufacturer: 'USV Ltd' },
    { code: 'MED-005', name: 'Atorvastatin 20mg', genericName: 'Atorvastatin Calcium', category: 'Cardiovascular', dosageForm: 'Tablet', strength: '20mg', unitPrice: 110.00, reorderLevel: 25, manufacturer: 'Zydus Cadila' },
    { code: 'MED-006', name: 'Amlodipine 5mg', genericName: 'Amlodipine Besylate', category: 'Cardiovascular', dosageForm: 'Tablet', strength: '5mg', unitPrice: 40.00, reorderLevel: 30, manufacturer: 'Torrent Pharma' },
    { code: 'MED-007', name: 'Azithromycin 500mg', genericName: 'Azithromycin', category: 'Antibiotic', dosageForm: 'Tablet', strength: '500mg', unitPrice: 120.00, reorderLevel: 20, manufacturer: 'Lupin' },
    { code: 'MED-008', name: 'Cetirizine 10mg', genericName: 'Cetirizine Hydrochloride', category: 'Antihistamine', dosageForm: 'Tablet', strength: '10mg', unitPrice: 25.00, reorderLevel: 50, manufacturer: 'Dr. Reddys' },
    { code: 'MED-009', name: 'Ondansetron 4mg', genericName: 'Ondansetron', category: 'Antiemetic', dosageForm: 'Tablet', strength: '4mg', unitPrice: 50.00, reorderLevel: 20, manufacturer: 'Glenmark' },
    { code: 'MED-010', name: 'Salbutamol Inhaler 100mcg', genericName: 'Salbutamol', category: 'Respiratory', dosageForm: 'Inhaler', strength: '100mcg', unitPrice: 180.00, reorderLevel: 15, manufacturer: 'Cipla Ltd' },
    { code: 'MED-011', name: 'Ibuprofen 400mg', genericName: 'Ibuprofen', category: 'NSAID', dosageForm: 'Tablet', strength: '400mg', unitPrice: 35.00, reorderLevel: 40, manufacturer: 'Abbott India' },
    { code: 'MED-012', name: 'Ciprofloxacin 500mg', genericName: 'Ciprofloxacin', category: 'Antibiotic', dosageForm: 'Tablet', strength: '500mg', unitPrice: 95.00, reorderLevel: 25, manufacturer: 'Bayer' },
    { code: 'MED-013', name: 'Losartan 50mg', genericName: 'Losartan Potassium', category: 'Cardiovascular', dosageForm: 'Tablet', strength: '50mg', unitPrice: 75.00, reorderLevel: 30, manufacturer: 'Sun Pharma' },
    { code: 'MED-014', name: 'Insulin Glargine 100IU/ml', genericName: 'Insulin Glargine', category: 'Antidiabetic', dosageForm: 'Injection', strength: '100IU/ml', unitPrice: 650.00, reorderLevel: 10, manufacturer: 'Sanofi' },
    { code: 'MED-015', name: 'Ceftriaxone 1g Injection', genericName: 'Ceftriaxone Sodium', category: 'Antibiotic', dosageForm: 'Injection', strength: '1g', unitPrice: 140.00, reorderLevel: 30, manufacturer: 'Aristo' }
  ];

  const medicines: any[] = [];
  for (const m of medicineList) {
    const med = await prisma.medicine.create({ data: m });
    medicines.push(med);

    // Add 2 inventory batches for each
    await prisma.inventory.create({
      data: {
        medicineId: med.id,
        batchNumber: `BAT-${randInt(1000, 9999)}`,
        quantity: randInt(80, 250),
        location: 'Central Pharmacy - Rack B',
        expiryDate: new Date(2027, randInt(0, 11), randInt(1, 28)),
        unitCost: Number(med.unitPrice) * 0.65
      }
    });
  }

  // 9. Create Daily Queues for Departments
  console.log('Creating Department Queues...');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const deptQueues: Record<string, any> = {};
  for (const dept of departments) {
    const q = await prisma.queue.create({
      data: {
        departmentId: dept.id,
        date: today
      }
    });
    deptQueues[dept.id] = q;
  }

  // 10. Create Appointments, Queue Tickets, Encounters, Medical Records
  console.log('Creating Appointments, Encounters, and Records...');
  const appointments: any[] = [];
  const encounters: any[] = [];
  const timeSlots = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM'];

  // Book 200 realistic appointments across patients & doctors
  for (let i = 0; i < 200; i++) {
    const patient = patients[i % patients.length];
    const doctor = doctors[i % doctors.length];
    const deptId = doctor.departmentId;
    const slot = timeSlots[i % timeSlots.length];
    const apptNum = `APT-2026-${String(i + 1).padStart(5, '0')}`;

    // Stagger dates: some past, some today, some future
    const apptDate = new Date();
    apptDate.setDate(apptDate.getDate() + ((i % 7) - 3)); // -3 to +3 days
    apptDate.setHours(9 + (i % 8), (i % 2) * 30, 0, 0);

    const isToday = apptDate.toDateString() === new Date().toDateString();
    const isPast = apptDate < new Date() && !isToday;

    let status: AppointmentStatus = AppointmentStatus.SCHEDULED;
    if (isPast) status = AppointmentStatus.COMPLETED;
    else if (isToday) status = i % 2 === 0 ? AppointmentStatus.IN_CONSULTATION : AppointmentStatus.CHECKED_IN;

    const appointment = await prisma.appointment.create({
      data: {
        appointmentNumber: apptNum,
        patientId: patient.id,
        doctorId: doctor.id,
        departmentId: deptId,
        appointmentDate: apptDate,
        timeSlot: `${slot}-${i}`,
        status,
        reason: 'Routine consultation and health review',
        notes: 'Patient reports mild symptoms over past 3 days'
      }
    });
    appointments.push(appointment);

    // If today or past, generate queue ticket
    if (isToday || isPast) {
      const q = deptQueues[deptId];
      const ticket = await prisma.queueTicket.create({
        data: {
          ticketNumber: `TK-${deptId.substring(0, 4).toUpperCase()}-${String(i + 1).padStart(4, '0')}`,
          tokenNumber: i + 1,
          queueId: q?.id,
          patientId: patient.id,
          departmentId: deptId,
          doctorId: doctor.id,
          appointmentId: appointment.id,
          status: status === AppointmentStatus.COMPLETED ? QueueTicketStatus.COMPLETED :
                  status === AppointmentStatus.IN_CONSULTATION ? QueueTicketStatus.IN_PROGRESS : QueueTicketStatus.WAITING,
          priority: i % 10 === 0 ? Priority.URGENT : Priority.NORMAL,
          estimatedWaitMinutes: (i % 5) * 15,
          calledAt: isPast || status === AppointmentStatus.IN_CONSULTATION ? new Date() : null,
          completedAt: isPast ? new Date() : null
        }
      });

      // Create Encounter for completed or in-progress
      if (status === AppointmentStatus.COMPLETED || status === AppointmentStatus.IN_CONSULTATION) {
        const encNum = `ENC-2026-${String(i + 1).padStart(5, '0')}`;
        const enc = await prisma.encounter.create({
          data: {
            encounterNumber: encNum,
            patientId: patient.id,
            doctorId: doctor.id,
            departmentId: deptId,
            appointmentId: appointment.id,
            type: EncounterType.OPD,
            status: status === AppointmentStatus.COMPLETED ? EncounterStatus.COMPLETED : EncounterStatus.IN_PROGRESS,
            diagnosis: 'Acute upper respiratory tract infection / Essential hypertension',
            chiefComplaint: 'Mild fever, dry cough, and elevated evening blood pressure',
            examinationNotes: 'Chest clear bilaterally, S1 S2 heard normal, no acute distress.'
          }
        });
        encounters.push(enc);

        // Create Medical Record
        await prisma.medicalRecord.create({
          data: {
            recordNumber: `MR-${String(i + 1).padStart(5, '0')}`,
            patientId: patient.id,
            doctorId: doctor.id,
            encounterId: enc.id,
            diagnosis: 'Grade 1 Essential Hypertension with seasonal viral rhinitis',
            symptoms: 'Cephalea, dry cough, fatigue',
            clinicalNotes: 'Advised lifestyle modification, low sodium diet, and medications.',
            treatmentPlan: 'Prescribed antihypertensives and antihistamines for 14 days.',
            vitalSigns: {
              bp: `${randInt(110, 145)}/${randInt(70, 95)} mmHg`,
              pulse: `${randInt(68, 88)} bpm`,
              temp: `${randInt(978, 995) / 10} °F`,
              spo2: `${randInt(97, 99)}%`,
              weight: `${randInt(55, 88)} kg`
            }
          }
        });

        // Create Lab Order for 40% of encounters
        if (i % 3 === 0) {
          const labStaff = allStaff.find(s => s.staffType === StaffType.LAB);
          const labOrder = await prisma.labOrder.create({
            data: {
              orderNumber: `LBO-2026-${String(i + 1).padStart(5, '0')}`,
              patientId: patient.id,
              doctorId: doctor.id,
              encounterId: enc.id,
              status: LabOrderStatus.COMPLETED,
              clinicalNotes: 'Complete Blood Count (CBC) and Lipid Profile requested.'
            }
          });

          const sample = await prisma.labSample.create({
            data: {
              sampleNumber: `SMP-2026-${String(i + 1).padStart(5, '0')}`,
              labOrderId: labOrder.id,
              sampleType: 'Whole Blood EDTA',
              collectedByStaffId: labStaff?.id,
              collectedAt: new Date(),
              status: SampleStatus.COMPLETED,
              barcode: `BC-${randInt(10000000, 99999999)}`
            }
          });

          await prisma.labReport.create({
            data: {
              reportNumber: `LBR-2026-${String(i + 1).padStart(5, '0')}`,
              labOrderId: labOrder.id,
              labSampleId: sample.id,
              testName: 'Complete Blood Count & Lipid Profile',
              category: 'Biochemistry / Hematology',
              results: [
                { parameter: 'Hemoglobin', value: `${randInt(125, 160) / 10}`, unit: 'g/dL', reference: '13.0 - 17.0', isNormal: true },
                { parameter: 'Total Leucocyte Count (TLC)', value: `${randInt(5500, 9500)}`, unit: '/cumm', reference: '4000 - 11000', isNormal: true },
                { parameter: 'Platelet Count', value: `${randInt(180, 350)}`, unit: '10^3/uL', reference: '150 - 450', isNormal: true },
                { parameter: 'Total Cholesterol', value: `${randInt(160, 220)}`, unit: 'mg/dL', reference: '< 200', isNormal: false }
              ],
              normalRange: 'Refer individual parameters',
              remarks: 'Borderline elevated total cholesterol noted. Rest within normal limits.',
              verifiedByStaffId: labStaff?.id,
              status: LabReportStatus.VERIFIED,
              completedAt: new Date()
            }
          });
        }

        // Create Prescription for encounter
        const med1 = medicines[i % medicines.length];
        const med2 = medicines[(i + 1) % medicines.length];
        const rx = await prisma.prescription.create({
          data: {
            prescriptionNumber: `RX-2026-${String(i + 1).padStart(5, '0')}`,
            patientId: patient.id,
            doctorId: doctor.id,
            encounterId: enc.id,
            items: [
              { medicineId: med1.id, name: med1.name, dosage: '1 tablet', frequency: '1-0-1', days: 5, quantity: 10, instructions: 'After meals' },
              { medicineId: med2.id, name: med2.name, dosage: '1 tablet', frequency: '0-0-1', days: 10, quantity: 10, instructions: 'At bedtime' }
            ],
            notes: 'Take plenty of oral fluids. Follow-up after 1 week if symptoms persist.',
            status: PrescriptionStatus.DISPENSED,
            validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
          }
        });

        // Create Pharmacy Transaction
        const pharmStaff = allStaff.find(s => s.staffType === StaffType.PHARMACY);
        await prisma.pharmacyTransaction.create({
          data: {
            transactionNumber: `PTX-2026-${String(i + 1).padStart(5, '0')}`,
            prescriptionId: rx.id,
            patientId: patient.id,
            medicineId: med1.id,
            quantity: 10,
            unitPrice: med1.unitPrice,
            totalPrice: Number(med1.unitPrice) * 10,
            type: TransactionType.DISPENSE,
            dispensedByStaffId: pharmStaff?.id
          }
        });

        // Create Bill & Payment
        const billStaff = allStaff.find(s => s.staffType === StaffType.BILLING);
        const consultFee = Number(doctor.consultationFee);
        const pharmaFee = Number(med1.unitPrice) * 10;
        const totalAmt = consultFee + pharmaFee;
        const discountAmt = 0.00;
        const taxAmt = Math.round(totalAmt * 0.05 * 100) / 100;
        const netAmt = totalAmt - discountAmt + taxAmt;

        const bill = await prisma.bill.create({
          data: {
            billNumber: `INV-2026-${String(i + 1).padStart(5, '0')}`,
            patientId: patient.id,
            encounterId: enc.id,
            items: [
              { description: `Consultation - Dr. ${doctor.licenseNumber}`, amount: consultFee, category: 'CONSULTATION' },
              { description: `Pharmacy - ${med1.name}`, amount: pharmaFee, category: 'PHARMACY' }
            ],
            totalAmount: totalAmt,
            discountAmount: discountAmt,
            taxAmount: taxAmt,
            netAmount: netAmt,
            paidAmount: netAmt,
            status: BillStatus.PAID,
            generatedAt: new Date()
          }
        });

        await prisma.payment.create({
          data: {
            paymentNumber: `PAY-2026-${String(i + 1).padStart(5, '0')}`,
            billId: bill.id,
            patientId: patient.id,
            amount: netAmt,
            paymentMethod: PaymentMethod.UPI,
            transactionRef: `UPI-${randInt(100000000000, 999999999999)}`,
            status: PaymentStatus.SUCCESS,
            paidAt: new Date(),
            receivedByStaffId: billStaff?.id
          }
        });
      }
    }
  }

  // 11. Create Inpatient Admissions and Discharges (Bed Occupancy)
  console.log('Creating IPD Admissions and Bed Allocations...');
  // Ensure NO conflicting active bed allocations! Exactly 1 active patient per occupied bed!
  const availableBeds = [...beds];
  // Select first 20 beds for active admissions
  for (let a = 0; a < 20; a++) {
    const bed = availableBeds[a];
    const patient = patients[400 + a];
    const doctor = doctors[a % doctors.length];
    const deptId = doctor.departmentId;

    // Mark bed OCCUPIED
    await prisma.bed.update({
      where: { id: bed.id },
      data: { status: BedStatus.OCCUPIED }
    });

    const admission = await prisma.admission.create({
      data: {
        admissionNumber: `ADM-2026-${String(a + 1).padStart(5, '0')}`,
        patientId: patient.id,
        doctorId: doctor.id,
        departmentId: deptId,
        bedId: bed.id,
        admissionDate: new Date(Date.now() - randInt(1, 5) * 24 * 60 * 60 * 1000),
        reason: 'Post-operative monitoring and IV antibiotic therapy',
        status: AdmissionStatus.ACTIVE
      }
    });
  }

  // Create 15 past admissions with completed discharges (beds now AVAILABLE)
  for (let d = 0; d < 15; d++) {
    const bed = availableBeds[25 + d];
    const patient = patients[450 + d];
    const doctor = doctors[(d + 5) % doctors.length];
    const deptId = doctor.departmentId;
    const admDate = new Date(Date.now() - (d + 8) * 24 * 60 * 60 * 1000);
    const dischDate = new Date(admDate.getTime() + 4 * 24 * 60 * 60 * 1000);

    const admission = await prisma.admission.create({
      data: {
        admissionNumber: `ADM-2026-${String(50 + d).padStart(5, '0')}`,
        patientId: patient.id,
        doctorId: doctor.id,
        departmentId: deptId,
        bedId: bed.id,
        admissionDate: admDate,
        dischargeDate: dischDate,
        reason: 'Acute Gastroenteritis with severe dehydration',
        status: AdmissionStatus.DISCHARGED
      }
    });

    await prisma.discharge.create({
      data: {
        dischargeNumber: `DIS-2026-${String(d + 1).padStart(5, '0')}`,
        admissionId: admission.id,
        patientId: patient.id,
        doctorId: doctor.id,
        dischargeDate: dischDate,
        dischargeSummary: 'Patient responded well to IV fluid resuscitation. Vitals stable.',
        conditionAtDischarge: 'Stable, afebrile, tolerating oral diet.',
        followUpInstructions: 'Review in OPD after 7 days or SOS in Emergency.',
        followUpDate: new Date(dischDate.getTime() + 7 * 24 * 60 * 60 * 1000)
      }
    });
  }

  // 12. Create Hospital Resources & Equipment
  console.log('Creating Resources and Equipment...');
  const resourcesList = [
    { name: 'Advanced Life Support Ambulance #1', type: 'AMBULANCE', capacity: 1, currentUsage: 0, status: ResourceStatus.OPERATIONAL },
    { name: 'Advanced Life Support Ambulance #2', type: 'AMBULANCE', capacity: 1, currentUsage: 1, status: ResourceStatus.OPERATIONAL },
    { name: 'Main Liquid Medical Oxygen (LMO) Plant', type: 'OXYGEN_PLANT', capacity: 10000, currentUsage: 4200, status: ResourceStatus.OPERATIONAL },
    { name: '1000kVA Cummins Diesel Generator Backup', type: 'POWER_BACKUP', capacity: 1000, currentUsage: 0, status: ResourceStatus.OPERATIONAL },
    { name: 'Central Sterile Supply Department (CSSD)', type: 'FACILITY', capacity: 500, currentUsage: 180, status: ResourceStatus.OPERATIONAL }
  ];

  for (const r of resourcesList) {
    await prisma.resource.create({ data: r });
  }

  const equipmentList = [
    { code: 'EQ-MRI-01', name: 'Siemens Magnetom 3T MRI', category: 'Diagnostic Imaging', deptCode: 'NEUR' },
    { code: 'EQ-CT-01', name: 'GE Revolution 128-Slice CT Scanner', category: 'Diagnostic Imaging', deptCode: 'NEUR' },
    { code: 'EQ-CATH-01', name: 'Philips Azurion Cardiac Cath Lab', category: 'Interventional', deptCode: 'CARD' },
    { code: 'EQ-ECHO-01', name: 'GE Vivid E95 4D Echocardiography', category: 'Diagnostic Imaging', deptCode: 'CARD' },
    { code: 'EQ-XRAY-01', name: 'Carestream DRX-Evolution Plus Digital X-Ray', category: 'Radiology', deptCode: 'ORTH' },
    { code: 'EQ-VENT-01', name: 'Hamilton C6 High-End ICU Ventilator', category: 'Life Support', deptCode: 'SURG' },
    { code: 'EQ-VENT-02', name: 'Hamilton C6 High-End ICU Ventilator', category: 'Life Support', deptCode: 'SURG' },
    { code: 'EQ-DEFIB-01', name: 'Zoll R-Series Defibrillator & Monitor', category: 'Emergency', deptCode: 'CARD' },
    { code: 'EQ-ANES-01', name: 'Dräger Perseus A500 Anesthesia Workstation', category: 'Surgical', deptCode: 'SURG' },
    { code: 'EQ-USG-01', name: 'Samsung Medison V8 OB/GYN Ultrasound', category: 'Ultrasound', deptCode: 'GYN' }
  ];

  for (const eq of equipmentList) {
    const dept = departments.find(d => d.code === eq.deptCode) || departments[0];
    await prisma.equipment.create({
      data: {
        code: eq.code,
        name: eq.name,
        category: eq.category,
        departmentId: dept.id,
        status: EquipmentStatus.OPERATIONAL,
        serialNumber: `SN-${randInt(100000, 999999)}`,
        lastMaintenanceDate: new Date(2026, 0, 15),
        nextMaintenanceDate: new Date(2026, 6, 15)
      }
    });
  }

  // 13. Create Notifications, Hospital Events, and Audit Logs
  console.log('Creating Notifications, Telemetry Events, and Audit Logs...');
  await prisma.notification.createMany({
    data: [
      { userId: demoUsers[UserRole.ADMIN].id, title: 'ICU Capacity Alert', message: 'ICU Bed occupancy reached 85% capacity.', type: NotificationType.SYSTEM },
      { userId: demoUsers[UserRole.DOCTOR].id, title: 'New Lab Report Ready', message: 'Lipid profile verified for patient MRN-2026-00001.', type: NotificationType.LAB_RESULT },
      { userId: demoUsers[UserRole.PHARMACY_STAFF].id, title: 'Low Stock Warning', message: 'Insulin Glargine inventory is approaching reorder threshold.', type: NotificationType.INVENTORY },
      { userId: demoUsers[UserRole.PATIENT].id, title: 'Appointment Confirmed', message: 'Your Cardiology consultation with Dr. Sengupta is confirmed for today.', type: NotificationType.APPOINTMENT }
    ]
  });

  await prisma.hospitalEvent.createMany({
    data: [
      { eventType: 'QUEUE_TOKEN_CALLED', source: 'OPD_CARD_01', severity: EventSeverity.INFO, payload: { token: 'TK-CARD-0001', room: 'OPD-201' } },
      { eventType: 'BED_STATUS_CHANGED', source: 'IPD_ADMISSION_DESK', severity: EventSeverity.INFO, payload: { bed: 'B-201-A', status: 'OCCUPIED' } },
      { eventType: 'CRITICAL_INVENTORY_ALERT', source: 'PHARMACY_MANAGEMENT', severity: EventSeverity.WARNING, payload: { medicine: 'Insulin Glargine', currentStock: 12, reorderLevel: 10 } }
    ]
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: demoUsers[UserRole.ADMIN].id, action: 'SYSTEM_INITIALIZATION', entity: 'DATABASE', entityId: 'hospital_analytics', ipAddress: '127.0.0.1', details: { message: 'Full hospital database seeded successfully' } },
      { userId: demoUsers[UserRole.DOCTOR].id, action: 'CONSULTATION_COMPLETED', entity: 'ENCOUNTER', entityId: 'ENC-2026-00001', ipAddress: '192.168.1.101', details: { diagnosis: 'Hypertension' } },
      { userId: demoUsers[UserRole.BILLING_STAFF].id, action: 'PAYMENT_RECORDED', entity: 'PAYMENT', entityId: 'PAY-2026-00001', ipAddress: '192.168.1.105', details: { amount: 1365.00, method: 'UPI' } }
    ]
  });

  console.log('--- SEEDING COMPLETED SUCCESSFULLY ---');
  console.log(`Summary:
  - Departments: ${departments.length}
  - Doctors: ${doctors.length} (5 per department)
  - Nurses: ${nurses.length}
  - Patients: ${patients.length}
  - Other Staff: ${allStaff.length}
  - Rooms: ${rooms.length}
  - Beds: ${beds.length}
  - Medicines: ${medicines.length}
  - Appointments: ${appointments.length}
  - Encounters: ${encounters.length}
  `);
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
