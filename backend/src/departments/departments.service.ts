import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DepartmentsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.department.findMany({
      include: {
        _count: {
          select: {
            doctors: true,
            nurses: true,
            rooms: true,
            appointments: true,
            equipment: true,
          },
        },
      },
      orderBy: { floor: 'asc' },
    });
  }

  async findOne(id: string) {
    const dept = await this.prisma.department.findUnique({
      where: { id },
      include: {
        doctors: { include: { user: true } },
        nurses: { include: { user: true } },
        rooms: { include: { beds: true } },
        equipment: true,
        resources: true,
        queues: {
          take: 1,
          orderBy: { date: 'desc' },
          include: { queueTickets: { take: 10 } },
        },
      },
    });
    if (!dept) throw new NotFoundException('Department not found');
    return dept;
  }

  async create(data: {
    name: string;
    code: string;
    description?: string;
    floor?: number;
    headDoctorName?: string;
    location?: string;
    contactPhone?: string;
    services?: string;
    status?: string;
  }) {
    const existing = await this.prisma.department.findFirst({
      where: {
        OR: [{ code: data.code.toUpperCase() }, { name: data.name }],
      },
    });
    if (existing) {
      throw new ConflictException(`Department with code "${data.code}" or name "${data.name}" already exists.`);
    }

    return this.prisma.department.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        description: data.description,
        floor: Number(data.floor) || 1,
        headDoctorName: data.headDoctorName,
        location: data.location,
        contactPhone: data.contactPhone,
        services: data.services,
        status: data.status || 'ACTIVE',
      },
    });
  }

  async update(id: string, data: any) {
    const dept = await this.prisma.department.findUnique({ where: { id } });
    if (!dept) throw new NotFoundException('Department not found');

    return this.prisma.department.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.code && { code: data.code.toUpperCase() }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.floor !== undefined && { floor: Number(data.floor) }),
        ...(data.headDoctorName !== undefined && { headDoctorName: data.headDoctorName }),
        ...(data.location !== undefined && { location: data.location }),
        ...(data.contactPhone !== undefined && { contactPhone: data.contactPhone }),
        ...(data.services !== undefined && { services: data.services }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });
  }

  async remove(id: string) {
    const dept = await this.prisma.department.findUnique({
      where: { id },
      include: {
        _count: {
          select: { doctors: true, nurses: true, rooms: true, appointments: true },
        },
      },
    });
    if (!dept) throw new NotFoundException('Department not found');

    if (dept._count.doctors > 0 || dept._count.nurses > 0 || dept._count.rooms > 0 || dept._count.appointments > 0) {
      return this.prisma.department.update({
        where: { id },
        data: { status: 'INACTIVE' },
      });
    }

    return this.prisma.department.delete({ where: { id } });
  }
}
