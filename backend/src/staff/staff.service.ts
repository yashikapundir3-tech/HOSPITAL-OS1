import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { StaffType, UserRole, Shift } from '@prisma/client';

@Injectable()
export class StaffService {
  constructor(private prisma: PrismaService) {}

  async findAll(staffType?: StaffType) {
    const where: any = {};
    if (staffType) where.staffType = staffType;

    return this.prisma.staff.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, role: true, isActive: true } },
        department: { select: { id: true, name: true, code: true } },
      },
      orderBy: { employeeId: 'asc' },
    });
  }

  async findOne(id: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      include: { user: true, department: true },
    });
    if (!staff) throw new NotFoundException('Staff member not found');
    return staff;
  }

  async create(data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password?: string;
    departmentId?: string;
    staffType: StaffType;
    designation: string;
    shift?: Shift;
  }) {
    const existingUser = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      throw new ConflictException(`User with email "${data.email}" already exists.`);
    }

    let role: UserRole = UserRole.RECEPTIONIST;
    if (data.staffType === StaffType.LAB) role = UserRole.LAB_STAFF;
    else if (data.staffType === StaffType.PHARMACY) role = UserRole.PHARMACY_STAFF;
    else if (data.staffType === StaffType.BILLING) role = UserRole.BILLING_STAFF;
    else if (data.staffType === StaffType.RECEPTION) role = UserRole.RECEPTIONIST;
    else role = UserRole.ADMIN;

    const count = await this.prisma.staff.count();
    const employeeId = `STF-${String(count + 1).padStart(3, '0')}`;
    const passwordHash = await bcrypt.hash(data.password || 'Staff@123', 10);

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        isActive: true,
      },
    });

    return this.prisma.staff.create({
      data: {
        userId: user.id,
        employeeId,
        departmentId: data.departmentId || null,
        staffType: data.staffType,
        designation: data.designation,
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
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!staff) throw new NotFoundException('Staff member not found');

    if (data.firstName || data.lastName || data.phone || data.email) {
      await this.prisma.user.update({
        where: { id: staff.userId },
        data: {
          ...(data.firstName && { firstName: data.firstName }),
          ...(data.lastName && { lastName: data.lastName }),
          ...(data.phone !== undefined && { phone: data.phone }),
          ...(data.email && { email: data.email }),
        },
      });
    }

    return this.prisma.staff.update({
      where: { id },
      data: {
        ...(data.departmentId !== undefined && { departmentId: data.departmentId || null }),
        ...(data.staffType && { staffType: data.staffType }),
        ...(data.designation && { designation: data.designation }),
        ...(data.shift && { shift: data.shift }),
        ...(data.isAvailable !== undefined && { isAvailable: Boolean(data.isAvailable) }),
      },
      include: {
        user: true,
        department: true,
      },
    });
  }

  async remove(id: string) {
    const staff = await this.prisma.staff.findUnique({ where: { id } });
    if (!staff) throw new NotFoundException('Staff member not found');

    await this.prisma.staff.delete({ where: { id } });
    return this.prisma.user.delete({ where: { id: staff.userId } });
  }
}
