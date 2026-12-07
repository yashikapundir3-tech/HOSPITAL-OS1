import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { AppointmentStatus, Priority, QueueTicketStatus } from '@prisma/client';

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {}

  async findAll(query?: { patientId?: string; doctorId?: string; departmentId?: string; date?: string; status?: AppointmentStatus }) {
    const where: any = {};
    if (query?.patientId) where.patientId = query.patientId;
    if (query?.doctorId) where.doctorId = query.doctorId;
    if (query?.departmentId) where.departmentId = query.departmentId;
    if (query?.status) where.status = query.status;
    if (query?.date) {
      const start = new Date(query.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(query.date);
      end.setHours(23, 59, 59, 999);
      where.appointmentDate = { gte: start, lte: end };
    }

    return this.prisma.appointment.findMany({
      where,
      include: {
        patient: { select: { id: true, mrn: true, firstName: true, lastName: true, phone: true } },
        doctor: {
          select: {
            id: true,
            employeeId: true,
            roomNumber: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
        department: { select: { id: true, name: true, code: true, floor: true } },
      },
      orderBy: { appointmentDate: 'desc' },
      take: 100,
    });
  }

  async findOne(id: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: { include: { user: true, department: true } },
        department: true,
        queueTickets: true,
        encounters: true,
      },
    });
    if (!appointment) throw new NotFoundException('Appointment not found');
    return appointment;
  }

  async book(data: {
    patientId: string;
    doctorId: string;
    departmentId: string;
    appointmentDate: string;
    timeSlot: string;
    reason?: string;
    notes?: string;
  }) {
    const dateObj = new Date(data.appointmentDate);

    // Prevent conflicting appointment slots
    const conflict = await this.prisma.appointment.findFirst({
      where: {
        doctorId: data.doctorId,
        appointmentDate: dateObj,
        timeSlot: data.timeSlot,
        status: { not: AppointmentStatus.CANCELLED },
      },
    });

    if (conflict) {
      throw new BadRequestException('This appointment time slot is already booked for this doctor.');
    }

    const count = await this.prisma.appointment.count();
    const apptNum = `APT-2026-${String(count + 1).padStart(5, '0')}`;

    const appointment = await this.prisma.appointment.create({
      data: {
        appointmentNumber: apptNum,
        patientId: data.patientId,
        doctorId: data.doctorId,
        departmentId: data.departmentId,
        appointmentDate: dateObj,
        timeSlot: data.timeSlot,
        status: AppointmentStatus.SCHEDULED,
        reason: data.reason,
        notes: data.notes,
      },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        department: true,
      },
    });

    // Notify patient
    if (appointment.patient.userId) {
      await this.prisma.notification.create({
        data: {
          userId: appointment.patient.userId,
          title: 'Appointment Booked',
          message: `Your appointment with Dr. ${appointment.doctor.user.lastName} is confirmed for ${data.appointmentDate} at ${data.timeSlot}.`,
          type: 'APPOINTMENT',
        },
      });
      this.eventsGateway.broadcastNotification(appointment.patient.userId, {
        title: 'Appointment Booked',
        appointmentId: appointment.id,
      });
    }

    return appointment;
  }

  async checkIn(id: string) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id },
      include: { department: true, doctor: true, patient: true },
    });
    if (!appt) throw new NotFoundException('Appointment not found');

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.CHECKED_IN },
    });

    // Create or find daily queue
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let queue = await this.prisma.queue.findFirst({
      where: { departmentId: appt.departmentId, date: today },
    });

    if (!queue) {
      queue = await this.prisma.queue.create({
        data: { departmentId: appt.departmentId, date: today },
      });
    }

    // Generate Queue Ticket
    const ticketCount = await this.prisma.queueTicket.count({
      where: { departmentId: appt.departmentId },
    });
    const ticket = await this.prisma.queueTicket.create({
      data: {
        ticketNumber: `TK-${appt.department.code}-${String(ticketCount + 1).padStart(4, '0')}`,
        tokenNumber: ticketCount + 1,
        queueId: queue.id,
        patientId: appt.patientId,
        departmentId: appt.departmentId,
        doctorId: appt.doctorId,
        appointmentId: appt.id,
        status: QueueTicketStatus.WAITING,
        priority: Priority.NORMAL,
        estimatedWaitMinutes: 15,
      },
      include: { patient: true, doctor: { include: { user: true } } },
    });

    // Broadcast live queue update
    this.eventsGateway.broadcastQueueUpdate({
      departmentId: appt.departmentId,
      ticket,
      action: 'CHECKED_IN',
    });

    return { appointment: updated, ticket };
  }

  async reschedule(id: string, data: { appointmentDate: string; timeSlot: string }) {
    const dateObj = new Date(data.appointmentDate);
    const appt = await this.prisma.appointment.findUnique({ where: { id } });
    if (!appt) throw new NotFoundException('Appointment not found');

    const conflict = await this.prisma.appointment.findFirst({
      where: {
        doctorId: appt.doctorId,
        appointmentDate: dateObj,
        timeSlot: data.timeSlot,
        id: { not: id },
        status: { not: AppointmentStatus.CANCELLED },
      },
    });

    if (conflict) {
      throw new BadRequestException('Selected time slot is unavailable.');
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        appointmentDate: dateObj,
        timeSlot: data.timeSlot,
      },
    });
  }

  async cancel(id: string, reason?: string) {
    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.CANCELLED,
        notes: reason ? `Cancelled: ${reason}` : 'Cancelled by user',
      },
    });
  }

  async update(id: string, data: any) {
    const appt = await this.prisma.appointment.findUnique({ where: { id } });
    if (!appt) throw new NotFoundException('Appointment not found');

    return this.prisma.appointment.update({
      where: { id },
      data: {
        ...(data.appointmentDate && { appointmentDate: new Date(data.appointmentDate) }),
        ...(data.timeSlot && { timeSlot: data.timeSlot }),
        ...(data.doctorId && { doctorId: data.doctorId }),
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.patientId && { patientId: data.patientId }),
        ...(data.reason !== undefined && { reason: data.reason }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.status && { status: data.status }),
      },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        department: true,
      },
    });
  }

  async remove(id: string) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id },
      include: { queueTickets: true, encounters: true },
    });
    if (!appt) throw new NotFoundException('Appointment not found');

    if (appt.encounters.length > 0) {
      return this.prisma.appointment.update({
        where: { id },
        data: { status: AppointmentStatus.CANCELLED },
      });
    }

    if (appt.queueTickets.length > 0) {
      await this.prisma.queueTicket.deleteMany({ where: { appointmentId: id } });
    }

    return this.prisma.appointment.delete({ where: { id } });
  }
}
