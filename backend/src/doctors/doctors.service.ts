import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { Shift, UserRole } from '@prisma/client';

@Injectable()
export class DoctorsService {
  constructor(private prisma: PrismaService) {}

  async findAll(departmentId?: string) {
    const where: any = {};
    if (departmentId) where.departmentId = departmentId;

    return this.prisma.doctor.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true, floor: true } },
        _count: { select: { appointments: true, encounters: true } },
      },
      orderBy: { employeeId: 'asc' },
    });
  }

  async findOne(id: string) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id },
      include: {
        user: true,
        department: true,
        appointments: {
          take: 10,
          orderBy: { appointmentDate: 'desc' },
          include: { patient: true },
        },
        encounters: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { patient: true },
        },
      },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');
    return doctor;
  }

  async create(data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password?: string;
    departmentId: string;
    specialization: string;
    qualification: string;
    consultationFee?: number;
    roomNumber?: string;
    experienceYears?: number;
    shift?: Shift;
    licenseNumber?: string;
  }) {
    const existingUser = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      throw new ConflictException(`User with email "${data.email}" already exists.`);
    }

    const docCount = await this.prisma.doctor.count();
    const employeeId = `DOC-${String(docCount + 1).padStart(3, '0')}`;
    const licenseNumber = data.licenseNumber || `MCI-REG-${String(docCount + 1).padStart(5, '0')}`;

    const passwordHash = await bcrypt.hash(data.password || 'Doctor@123', 10);

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: UserRole.DOCTOR,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        isActive: true,
      },
    });

    return this.prisma.doctor.create({
      data: {
        userId: user.id,
        employeeId,
        departmentId: data.departmentId,
        specialization: data.specialization,
        qualification: data.qualification,
        licenseNumber,
        consultationFee: data.consultationFee || 500.0,
        roomNumber: data.roomNumber || 'OPD-101',
        experienceYears: Number(data.experienceYears) || 5,
        shift: data.shift || Shift.MORNING,
        isAvailable: true,
      },
      include: {
        user: true,
        department: true,
      },
    });
  }

  async update(id: string, data: any) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');

    if (data.firstName || data.lastName || data.phone || data.email) {
      await this.prisma.user.update({
        where: { id: doctor.userId },
        data: {
          ...(data.firstName && { firstName: data.firstName }),
          ...(data.lastName && { lastName: data.lastName }),
          ...(data.phone !== undefined && { phone: data.phone }),
          ...(data.email && { email: data.email }),
        },
      });
    }

    return this.prisma.doctor.update({
      where: { id },
      data: {
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.specialization && { specialization: data.specialization }),
        ...(data.qualification && { qualification: data.qualification }),
        ...(data.consultationFee !== undefined && { consultationFee: data.consultationFee }),
        ...(data.roomNumber && { roomNumber: data.roomNumber }),
        ...(data.experienceYears !== undefined && { experienceYears: Number(data.experienceYears) }),
        ...(data.shift && { shift: data.shift }),
        ...(data.isAvailable !== undefined && { isAvailable: Boolean(data.isAvailable) }),
      },
      include: {
        user: true,
        department: true,
      },
    });
  }

  async updateAvailability(id: string, isAvailable: boolean) {
    return this.prisma.doctor.update({
      where: { id },
      data: { isAvailable },
    });
  }

  async remove(id: string) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id },
      include: {
        _count: { select: { appointments: true, encounters: true } },
      },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');

    if (doctor._count.appointments > 0 || doctor._count.encounters > 0) {
      await this.prisma.user.update({
        where: { id: doctor.userId },
        data: { isActive: false },
      });
      return this.prisma.doctor.update({
        where: { id },
        data: { isAvailable: false },
      });
    }

    await this.prisma.doctor.delete({ where: { id } });
    return this.prisma.user.delete({ where: { id: doctor.userId } });
  }
}
