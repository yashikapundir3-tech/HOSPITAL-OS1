import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MedicalRecordsService {
  constructor(private prisma: PrismaService) {}

  async findAll(patientId?: string, doctorId?: string) {
    const where: any = {};
    if (patientId) where.patientId = patientId;
    if (doctorId) where.doctorId = doctorId;

    return this.prisma.medicalRecord.findMany({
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
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async findOne(id: string) {
    const record = await this.prisma.medicalRecord.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: { include: { user: true, department: true } },
        encounter: true,
      },
    });
    if (!record) throw new NotFoundException('Medical record not found');
    return record;
  }

  async create(data: {
    patientId: string;
    doctorId: string;
    encounterId?: string;
    diagnosis: string;
    symptoms?: string;
    clinicalNotes?: string;
    treatmentPlan?: string;
    vitalSigns?: any;
  }) {
    const count = await this.prisma.medicalRecord.count();
    const recordNumber = `MR-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.medicalRecord.create({
      data: {
        recordNumber,
        patientId: data.patientId,
        doctorId: data.doctorId,
        encounterId: data.encounterId,
        diagnosis: data.diagnosis,
        symptoms: data.symptoms,
        clinicalNotes: data.clinicalNotes,
        treatmentPlan: data.treatmentPlan,
        vitalSigns: data.vitalSigns,
      },
      include: {
        patient: true,
        doctor: { include: { user: true } },
      },
    });
  }

  async update(id: string, data: any) {
    const existing = await this.prisma.medicalRecord.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Medical record not found');

    return this.prisma.medicalRecord.update({
      where: { id },
      data: {
        ...(data.diagnosis && { diagnosis: data.diagnosis }),
        ...(data.symptoms !== undefined && { symptoms: data.symptoms }),
        ...(data.clinicalNotes !== undefined && { clinicalNotes: data.clinicalNotes }),
        ...(data.treatmentPlan !== undefined && { treatmentPlan: data.treatmentPlan }),
        ...(data.vitalSigns !== undefined && { vitalSigns: data.vitalSigns }),
      },
      include: {
        patient: true,
        doctor: { include: { user: true } },
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.medicalRecord.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Medical record not found');
    return this.prisma.medicalRecord.delete({ where: { id } });
  }
}
