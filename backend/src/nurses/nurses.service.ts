import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { Shift, UserRole } from '@prisma/client';

@Injectable()
export class NursesService {
  constructor(private prisma: PrismaService) {}

  async findAll(departmentId?: string, shift?: Shift) {
    const where: any = {};
    if (departmentId) where.departmentId = departmentId;
    if (shift) where.shift = shift;

    return this.prisma.nurse.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true, floor: true } },
      },
      orderBy: { employeeId: 'asc' },
    });
  }

  async findOne(id: string) {
    const nurse = await this.prisma.nurse.findUnique({
      where: { id },
      include: {
        user: true,
        department: true,
      },
    });
    if (!nurse) throw new NotFoundException('Nurse not found');
    return nurse;
  }

  async create(data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password?: string;
    departmentId: string;
    qualification: string;
    assignedWard?: string;
    shift?: Shift;
  }) {
    const existingUser = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      throw new ConflictException(`User with email "${data.email}" already exists.`);
    }

    const count = await this.prisma.nurse.count();
    const employeeId = `NUR-${String(count + 1).padStart(3, '0')}`;
    const passwordHash = await bcrypt.hash(data.password || 'Nurse@123', 10);

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: UserRole.NURSE,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        isActive: true,
      },
    });

    return this.prisma.nurse.create({
      data: {
        userId: user.id,
        employeeId,
        departmentId: data.departmentId,
        qualification: data.qualification,
        assignedWard: data.assignedWard || 'General Ward Floor 1',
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
    const nurse = await this.prisma.nurse.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!nurse) throw new NotFoundException('Nurse not found');

    if (data.firstName || data.lastName || data.phone || data.email) {
      await this.prisma.user.update({
        where: { id: nurse.userId },
        data: {
          ...(data.firstName && { firstName: data.firstName }),
          ...(data.lastName && { lastName: data.lastName }),
          ...(data.phone !== undefined && { phone: data.phone }),
          ...(data.email && { email: data.email }),
        },
      });
    }

    return this.prisma.nurse.update({
      where: { id },
      data: {
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.qualification && { qualification: data.qualification }),
        ...(data.assignedWard !== undefined && { assignedWard: data.assignedWard }),
        ...(data.shift && { shift: data.shift }),
        ...(data.isAvailable !== undefined && { isAvailable: Boolean(data.isAvailable) }),
      },
      include: {
        user: true,
        department: true,
      },
    });
  }

  async updateShift(id: string, shift: Shift) {
    return this.prisma.nurse.update({
      where: { id },
      data: { shift },
    });
  }

  async remove(id: string) {
    const nurse = await this.prisma.nurse.findUnique({ where: { id } });
    if (!nurse) throw new NotFoundException('Nurse not found');

    await this.prisma.nurse.delete({ where: { id } });
    return this.prisma.user.delete({ where: { id: nurse.userId } });
  }
}
