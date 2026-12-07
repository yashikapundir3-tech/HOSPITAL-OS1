import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { BedStatus, AdmissionStatus } from '@prisma/client';

@Injectable()
export class BedsService {
  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {}

  async findAllRooms(departmentId?: string) {
    const where: any = {};
    if (departmentId) where.departmentId = departmentId;

    return this.prisma.room.findMany({
      where,
      include: {
        department: true,
        beds: {
          include: {
            admissions: {
              where: { status: AdmissionStatus.ACTIVE },
              include: {
                patient: { select: { id: true, mrn: true, firstName: true, lastName: true } },
                doctor: {
                  select: {
                    id: true,
                    user: { select: { firstName: true, lastName: true } },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
    });
  }

  async getBedOccupancyStats() {
    const totalBeds = await this.prisma.bed.count();
    const occupiedBeds = await this.prisma.bed.count({ where: { status: BedStatus.OCCUPIED } });
    const availableBeds = await this.prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });
    const maintenanceBeds = await this.prisma.bed.count({ where: { status: BedStatus.MAINTENANCE } });

    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    return {
      totalBeds,
      occupiedBeds,
      availableBeds,
      maintenanceBeds,
      occupancyRate,
    };
  }

  async admitPatient(data: {
    patientId: string;
    doctorId: string;
    departmentId: string;
    bedId: string;
    reason: string;
  }) {
    const bed = await this.prisma.bed.findUnique({
      where: { id: data.bedId },
      include: { room: true },
    });

    if (!bed) throw new NotFoundException('Bed not found');
    if (bed.status !== BedStatus.AVAILABLE) {
      throw new BadRequestException(`Bed ${bed.bedNumber} is not available (Current status: ${bed.status}).`);
    }

    // Check if patient is already admitted actively
    const activePatientAdm = await this.prisma.admission.findFirst({
      where: { patientId: data.patientId, status: AdmissionStatus.ACTIVE },
    });
    if (activePatientAdm) {
      throw new BadRequestException('Patient is already actively admitted in a bed.');
    }

    // Mark bed OCCUPIED
    await this.prisma.bed.update({
      where: { id: data.bedId },
      data: { status: BedStatus.OCCUPIED },
    });

    const admCount = await this.prisma.admission.count();
    const admNum = `ADM-2026-${String(admCount + 1).padStart(5, '0')}`;

    const admission = await this.prisma.admission.create({
      data: {
        admissionNumber: admNum,
        patientId: data.patientId,
        doctorId: data.doctorId,
        departmentId: data.departmentId,
        bedId: data.bedId,
        reason: data.reason,
        status: AdmissionStatus.ACTIVE,
      },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        bed: { include: { room: true } },
        department: true,
      },
    });

    this.eventsGateway.broadcastBedStatusChange({
      bedId: data.bedId,
      bedNumber: bed.bedNumber,
      status: BedStatus.OCCUPIED,
      admissionId: admission.id,
      patientName: `${admission.patient.firstName} ${admission.patient.lastName}`,
    });

    return admission;
  }

  async transferBed(admissionId: string, newBedId: string) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: admissionId },
      include: { bed: true },
    });
    if (!admission || admission.status !== AdmissionStatus.ACTIVE) {
      throw new NotFoundException('Active admission not found');
    }

    const newBed = await this.prisma.bed.findUnique({ where: { id: newBedId } });
    if (!newBed || newBed.status !== BedStatus.AVAILABLE) {
      throw new BadRequestException('Target bed is not available.');
    }

    // Release old bed
    await this.prisma.bed.update({
      where: { id: admission.bedId },
      data: { status: BedStatus.AVAILABLE },
    });

    // Occupy new bed
    await this.prisma.bed.update({
      where: { id: newBedId },
      data: { status: BedStatus.OCCUPIED },
    });

    const updated = await this.prisma.admission.update({
      where: { id: admissionId },
      data: { bedId: newBedId },
      include: { bed: { include: { room: true } }, patient: true },
    });

    this.eventsGateway.broadcastBedStatusChange({
      oldBedId: admission.bedId,
      newBedId,
      newBedNumber: newBed.bedNumber,
      action: 'TRANSFERRED',
    });

    return updated;
  }

  async dischargePatient(data: {
    admissionId: string;
    dischargeSummary: string;
    conditionAtDischarge: string;
    followUpInstructions?: string;
    followUpDate?: string;
  }) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: data.admissionId },
      include: { bed: true, patient: true, doctor: true },
    });
    if (!admission || admission.status !== AdmissionStatus.ACTIVE) {
      throw new NotFoundException('Active admission not found');
    }

    const dischDate = new Date();

    // Release the bed to AVAILABLE
    await this.prisma.bed.update({
      where: { id: admission.bedId },
      data: { status: BedStatus.AVAILABLE },
    });

    // Mark admission DISCHARGED
    await this.prisma.admission.update({
      where: { id: data.admissionId },
      data: {
        status: AdmissionStatus.DISCHARGED,
        dischargeDate: dischDate,
      },
    });

    // Create Discharge summary
    const dischCount = await this.prisma.discharge.count();
    const dischNum = `DIS-2026-${String(dischCount + 1).padStart(5, '0')}`;

    const discharge = await this.prisma.discharge.create({
      data: {
        dischargeNumber: dischNum,
        admissionId: data.admissionId,
        patientId: admission.patientId,
        doctorId: admission.doctorId,
        dischargeDate: dischDate,
        dischargeSummary: data.dischargeSummary,
        conditionAtDischarge: data.conditionAtDischarge,
        followUpInstructions: data.followUpInstructions,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      },
    });

    this.eventsGateway.broadcastBedStatusChange({
      bedId: admission.bedId,
      bedNumber: admission.bed.bedNumber,
      status: BedStatus.AVAILABLE,
      action: 'DISCHARGED',
      patientName: `${admission.patient.firstName} ${admission.patient.lastName}`,
    });

    return discharge;
  }

  async getActiveAdmissions() {
    return this.prisma.admission.findMany({
      where: { status: AdmissionStatus.ACTIVE },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        bed: { include: { room: true } },
        department: true,
      },
      orderBy: { admissionDate: 'desc' },
    });
  }

  async createRoom(data: {
    roomNumber: string;
    departmentId: string;
    type?: any;
    floor?: number;
    dailyRate?: number;
  }) {
    const existing = await this.prisma.room.findUnique({ where: { roomNumber: data.roomNumber } });
    if (existing) {
      throw new BadRequestException(`Room with number "${data.roomNumber}" already exists.`);
    }

    return this.prisma.room.create({
      data: {
        roomNumber: data.roomNumber,
        departmentId: data.departmentId,
        type: data.type || 'GENERAL_WARD',
        floor: Number(data.floor) || 1,
        dailyRate: data.dailyRate || 1000.0,
      },
      include: { department: true, beds: true },
    });
  }

  async updateRoom(id: string, data: any) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) throw new NotFoundException('Room not found');

    return this.prisma.room.update({
      where: { id },
      data: {
        ...(data.roomNumber && { roomNumber: data.roomNumber }),
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.type && { type: data.type }),
        ...(data.floor !== undefined && { floor: Number(data.floor) }),
        ...(data.dailyRate !== undefined && { dailyRate: data.dailyRate }),
      },
      include: { department: true, beds: true },
    });
  }

  async deleteRoom(id: string) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: { beds: { include: { admissions: { where: { status: AdmissionStatus.ACTIVE } } } } },
    });
    if (!room) throw new NotFoundException('Room not found');

    const activeAdmissions = room.beds.some(b => b.admissions.length > 0);
    if (activeAdmissions) {
      throw new BadRequestException('Cannot delete room with currently occupied beds.');
    }

    return this.prisma.room.delete({ where: { id } });
  }

  async createBed(data: { bedNumber: string; roomId: string; status?: BedStatus }) {
    const existing = await this.prisma.bed.findUnique({ where: { bedNumber: data.bedNumber } });
    if (existing) {
      throw new BadRequestException(`Bed "${data.bedNumber}" already exists.`);
    }

    return this.prisma.bed.create({
      data: {
        bedNumber: data.bedNumber,
        roomId: data.roomId,
        status: data.status || BedStatus.AVAILABLE,
      },
      include: { room: { include: { department: true } } },
    });
  }

  async updateBed(id: string, data: any) {
    const bed = await this.prisma.bed.findUnique({ where: { id } });
    if (!bed) throw new NotFoundException('Bed not found');

    const updated = await this.prisma.bed.update({
      where: { id },
      data: {
        ...(data.bedNumber && { bedNumber: data.bedNumber }),
        ...(data.roomId && { roomId: data.roomId }),
        ...(data.status && { status: data.status }),
      },
      include: { room: true },
    });

    if (data.status) {
      this.eventsGateway.broadcastBedStatusChange({
        bedId: id,
        bedNumber: updated.bedNumber,
        status: updated.status,
        action: 'STATUS_UPDATED',
      });
    }

    return updated;
  }

  async deleteBed(id: string) {
    const bed = await this.prisma.bed.findUnique({
      where: { id },
      include: { admissions: { where: { status: AdmissionStatus.ACTIVE } } },
    });
    if (!bed) throw new NotFoundException('Bed not found');

    if (bed.admissions.length > 0) {
      throw new BadRequestException('Cannot delete a bed that currently has an active patient admission.');
    }

    return this.prisma.bed.delete({ where: { id } });
  }
}
