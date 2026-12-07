import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EncounterType, EncounterStatus } from '@prisma/client';

@Injectable()
export class EncountersService {
  constructor(private prisma: PrismaService) {}

  async findAll(patientId?: string, doctorId?: string) {
    const where: any = {};
    if (patientId) where.patientId = patientId;
    if (doctorId) where.doctorId = doctorId;

    return this.prisma.encounter.findMany({
      where,
      include: {
        patient: { select: { id: true, mrn: true, firstName: true, lastName: true } },
        doctor: {
          select: {
            id: true,
            employeeId: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
        department: true,
        medicalRecords: true,
        prescriptions: true,
        labOrders: { include: { reports: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async findOne(id: string) {
    const encounter = await this.prisma.encounter.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: { include: { user: true, department: true } },
        department: true,
        appointment: true,
        medicalRecords: true,
        labOrders: { include: { samples: true, reports: true } },
        prescriptions: true,
        bills: { include: { payments: true } },
      },
    });
    if (!encounter) throw new NotFoundException('Encounter not found');
    return encounter;
  }

  async create(data: {
    patientId: string;
    doctorId: string;
    departmentId: string;
    appointmentId?: string;
    type?: EncounterType;
    diagnosis?: string;
    chiefComplaint?: string;
    examinationNotes?: string;
  }) {
    const count = await this.prisma.encounter.count();
    const encNum = `ENC-2026-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.encounter.create({
      data: {
        encounterNumber: encNum,
        patientId: data.patientId,
        doctorId: data.doctorId,
        departmentId: data.departmentId,
        appointmentId: data.appointmentId,
        type: data.type || EncounterType.OPD,
        status: EncounterStatus.IN_PROGRESS,
        diagnosis: data.diagnosis,
        chiefComplaint: data.chiefComplaint,
        examinationNotes: data.examinationNotes,
      },
      include: { patient: true, doctor: { include: { user: true } }, department: true },
    });
  }

  // Complete Chronological Patient Journey
  async getPatientJourney(patientId: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
      include: {
        appointments: {
          include: { doctor: { include: { user: true } }, department: true },
          orderBy: { appointmentDate: 'asc' },
        },
        queueTickets: {
          include: { department: true },
          orderBy: { createdAt: 'asc' },
        },
        encounters: {
          include: {
            doctor: { include: { user: true } },
            department: true,
            medicalRecords: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        labOrders: {
          include: {
            doctor: { include: { user: true } },
            samples: true,
            reports: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        prescriptions: {
          include: { doctor: { include: { user: true } } },
          orderBy: { createdAt: 'asc' },
        },
        admissions: {
          include: {
            bed: { include: { room: true } },
            department: true,
            discharge: true,
          },
          orderBy: { admissionDate: 'asc' },
        },
        bills: {
          include: { payments: true },
          orderBy: { generatedAt: 'asc' },
        },
      },
    });

    if (!patient) throw new NotFoundException('Patient not found');

    // Build timeline milestones
    const timeline: Array<{
      id: string;
      stage: string;
      title: string;
      description: string;
      timestamp: Date;
      status: string;
      badgeColor: string;
      metadata?: any;
    }> = [];

    // 1. Patient Registration
    timeline.push({
      id: `reg-${patient.id}`,
      stage: 'REGISTRATION',
      title: 'Patient Registration Completed',
      description: `Registered with MRN ${patient.mrn} (${patient.gender}, Blood Group: ${patient.bloodGroup || 'N/A'})`,
      timestamp: patient.createdAt,
      status: 'COMPLETED',
      badgeColor: 'blue',
      metadata: { mrn: patient.mrn, phone: patient.phone },
    });

    // 2. Appointments & Check-ins
    patient.appointments.forEach((appt) => {
      timeline.push({
        id: `appt-${appt.id}`,
        stage: 'APPOINTMENT',
        title: `Appointment Booked - ${appt.department.name}`,
        description: `With Dr. ${appt.doctor.user.firstName} ${appt.doctor.user.lastName} on ${new Date(appt.appointmentDate).toLocaleDateString()} at ${appt.timeSlot}`,
        timestamp: appt.createdAt,
        status: appt.status,
        badgeColor: 'purple',
        metadata: { appointmentNumber: appt.appointmentNumber, reason: appt.reason },
      });
    });

    // 3. Queue Tickets
    patient.queueTickets.forEach((qt) => {
      timeline.push({
        id: `qt-${qt.id}`,
        stage: 'QUEUE',
        title: `Queue Token #${qt.tokenNumber} (${qt.department.name})`,
        description: `Ticket ${qt.ticketNumber} - Status: ${qt.status}, Priority: ${qt.priority}`,
        timestamp: qt.createdAt,
        status: qt.status,
        badgeColor: 'amber',
        metadata: { calledAt: qt.calledAt, completedAt: qt.completedAt },
      });
    });

    // 4. Clinical Encounters
    patient.encounters.forEach((enc) => {
      timeline.push({
        id: `enc-${enc.id}`,
        stage: 'CONSULTATION',
        title: `Consultation (${enc.type}) - Dr. ${enc.doctor.user.firstName} ${enc.doctor.user.lastName}`,
        description: `Chief Complaint: ${enc.chiefComplaint || 'None'}. Diagnosis: ${enc.diagnosis || 'Pending'}`,
        timestamp: enc.createdAt,
        status: enc.status,
        badgeColor: 'emerald',
        metadata: {
          encounterNumber: enc.encounterNumber,
          notes: enc.examinationNotes,
          records: enc.medicalRecords,
        },
      });
    });

    // 5. Lab Orders & Reports
    patient.labOrders.forEach((lo) => {
      timeline.push({
        id: `lo-${lo.id}`,
        stage: 'LABORATORY',
        title: `Diagnostics Ordered: ${lo.orderNumber}`,
        description: `${lo.clinicalNotes || 'Diagnostic tests requested'}. Samples: ${lo.samples.length}, Reports: ${lo.reports.length}`,
        timestamp: lo.createdAt,
        status: lo.status,
        badgeColor: 'cyan',
        metadata: { reports: lo.reports },
      });
    });

    // 6. Prescriptions
    patient.prescriptions.forEach((rx) => {
      const items = Array.isArray(rx.items) ? rx.items.length : 0;
      timeline.push({
        id: `rx-${rx.id}`,
        stage: 'PRESCRIPTION',
        title: `Rx Issued: ${rx.prescriptionNumber}`,
        description: `${items} item(s) prescribed. Notes: ${rx.notes || 'None'}`,
        timestamp: rx.createdAt,
        status: rx.status,
        badgeColor: 'indigo',
        metadata: { items: rx.items },
      });
    });

    // 7. Admissions & Discharges
    patient.admissions.forEach((adm) => {
      timeline.push({
        id: `adm-${adm.id}`,
        stage: 'ADMISSION',
        title: `Inpatient Admission - Bed ${adm.bed.bedNumber}`,
        description: `Room: ${adm.bed.room.roomNumber} (${adm.department.name}). Reason: ${adm.reason}`,
        timestamp: adm.admissionDate,
        status: adm.status,
        badgeColor: 'rose',
        metadata: { admissionNumber: adm.admissionNumber, discharge: adm.discharge },
      });

      if (adm.discharge) {
        timeline.push({
          id: `dis-${adm.discharge.id}`,
          stage: 'DISCHARGE',
          title: `Patient Discharged: ${adm.discharge.dischargeNumber}`,
          description: adm.discharge.dischargeSummary,
          timestamp: adm.discharge.dischargeDate,
          status: 'COMPLETED',
          badgeColor: 'green',
          metadata: {
            condition: adm.discharge.conditionAtDischarge,
            followUp: adm.discharge.followUpInstructions,
          },
        });
      }
    });

    // 8. Billing & Payments
    patient.bills.forEach((bill) => {
      timeline.push({
        id: `bill-${bill.id}`,
        stage: 'BILLING',
        title: `Invoice Generated: ${bill.billNumber}`,
        description: `Net: ₹${bill.netAmount} (Paid: ₹${bill.paidAmount}) - Status: ${bill.status}`,
        timestamp: bill.generatedAt,
        status: bill.status,
        badgeColor: 'teal',
        metadata: { payments: bill.payments },
      });
    });

    // Sort complete journey chronologically
    timeline.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    return {
      patient: {
        id: patient.id,
        mrn: patient.mrn,
        name: `${patient.firstName} ${patient.lastName}`,
        gender: patient.gender,
        dateOfBirth: patient.dateOfBirth,
        bloodGroup: patient.bloodGroup,
        phone: patient.phone,
        address: patient.address,
        insuranceProvider: patient.insuranceProvider,
      },
      currentStatus: patient.admissions.some(a => a.status === 'ACTIVE')
        ? 'Inpatient (Admitted)'
        : patient.queueTickets.some(q => q.status === 'IN_PROGRESS')
        ? 'In Consultation'
        : patient.queueTickets.some(q => q.status === 'WAITING')
        ? 'In Queue (Waiting)'
        : 'Outpatient / Stable',
      journeyMilestones: timeline,
    };
  }
}
