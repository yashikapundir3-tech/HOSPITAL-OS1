import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PatientsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query?: { search?: string; page?: number; limit?: number }) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { mrn: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search } },
      ];
    }

    const [total, patients] = await Promise.all([
      this.prisma.patient.count({ where }),
      this.prisma.patient.findMany({
        where,
        skip,
        take: limit,
        include: {
          assignedDepartment: { select: { id: true, name: true, code: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data: patients,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        assignedDepartment: true,
        appointments: {
          orderBy: { appointmentDate: 'desc' },
          include: { doctor: { include: { user: true } }, department: true },
        },
        encounters: {
          orderBy: { createdAt: 'desc' },
          include: { doctor: { include: { user: true } }, department: true },
        },
        medicalRecords: {
          orderBy: { createdAt: 'desc' },
          include: { doctor: { include: { user: true } } },
        },
        labOrders: {
          orderBy: { createdAt: 'desc' },
          include: {
            doctor: { include: { user: true } },
            samples: true,
            reports: true,
          },
        },
        prescriptions: {
          orderBy: { createdAt: 'desc' },
          include: { doctor: { include: { user: true } } },
        },
        admissions: {
          orderBy: { admissionDate: 'desc' },
          include: { bed: { include: { room: true } }, department: true, discharge: true },
        },
        bills: {
          orderBy: { generatedAt: 'desc' },
          include: { payments: true },
        },
        queueTickets: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!patient) throw new NotFoundException('Patient not found');
    return patient;
  }

  async create(data: {
    firstName: string;
    lastName: string;
    dateOfBirth: string | Date;
    gender: string;
    bloodGroup?: string;
    phone: string;
    email?: string;
    address?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    insuranceProvider?: string;
    insuranceNumber?: string;
    medicalHistory?: string;
    assignedDepartmentId?: string;
  }) {
    const count = await this.prisma.patient.count();
    const mrn = `MRN-2026-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.patient.create({
      data: {
        mrn,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: new Date(data.dateOfBirth),
        gender: data.gender,
        bloodGroup: data.bloodGroup,
        phone: data.phone,
        email: data.email,
        address: data.address,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        insuranceProvider: data.insuranceProvider,
        insuranceNumber: data.insuranceNumber,
        medicalHistory: data.medicalHistory,
        assignedDepartmentId: data.assignedDepartmentId || null,
        status: 'ACTIVE',
      },
      include: {
        assignedDepartment: true,
      },
    });
  }

  async update(id: string, data: any) {
    if (data.dateOfBirth) {
      data.dateOfBirth = new Date(data.dateOfBirth);
    }
    return this.prisma.patient.update({
      where: { id },
      data,
      include: {
        assignedDepartment: true,
      },
    });
  }

  async remove(id: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        _count: {
          select: { appointments: true, admissions: true, encounters: true },
        },
      },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    if (patient._count.appointments > 0 || patient._count.admissions > 0 || patient._count.encounters > 0) {
      return this.prisma.patient.update({
        where: { id },
        data: { status: 'INACTIVE' },
      });
    }

    return this.prisma.patient.delete({ where: { id } });
  }
}
