import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { QueueTicketStatus, Priority } from '@prisma/client';

@Injectable()
export class QueuesService {
  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {}

  async getDepartmentQueue(departmentId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tickets = await this.prisma.queueTicket.findMany({
      where: {
        departmentId,
        createdAt: { gte: today },
      },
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
      },
      orderBy: [
        { priority: 'desc' },
        { tokenNumber: 'asc' },
      ],
    });

    const waiting = tickets.filter(t => t.status === QueueTicketStatus.WAITING);
    const called = tickets.filter(t => t.status === QueueTicketStatus.CALLED);
    const inProgress = tickets.filter(t => t.status === QueueTicketStatus.IN_PROGRESS);
    const completed = tickets.filter(t => t.status === QueueTicketStatus.COMPLETED);

    return {
      total: tickets.length,
      waitingCount: waiting.length,
      calledCount: called.length,
      inProgressCount: inProgress.length,
      completedCount: completed.length,
      currentTicket: called[0] || inProgress[0] || null,
      tickets,
    };
  }

  async getAllActiveQueues() {
    const departments = await this.prisma.department.findMany({
      include: {
        _count: {
          select: { queueTickets: true },
        },
      },
    });

    const results = await Promise.all(
      departments.map(async (d) => {
        const queueData = await this.getDepartmentQueue(d.id);
        return {
          department: d,
          ...queueData,
        };
      }),
    );

    return results;
  }

  async issueWalkInTicket(data: {
    patientId: string;
    departmentId: string;
    doctorId?: string;
    priority?: Priority;
  }) {
    const dept = await this.prisma.department.findUnique({ where: { id: data.departmentId } });
    if (!dept) throw new NotFoundException('Department not found');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let queue = await this.prisma.queue.findFirst({
      where: { departmentId: data.departmentId, date: today },
    });

    if (!queue) {
      queue = await this.prisma.queue.create({
        data: { departmentId: data.departmentId, date: today },
      });
    }

    const ticketCount = await this.prisma.queueTicket.count({
      where: { departmentId: data.departmentId, createdAt: { gte: today } },
    });

    const ticket = await this.prisma.queueTicket.create({
      data: {
        ticketNumber: `TK-${dept.code}-${String(ticketCount + 1).padStart(4, '0')}`,
        tokenNumber: ticketCount + 1,
        queueId: queue.id,
        patientId: data.patientId,
        departmentId: data.departmentId,
        doctorId: data.doctorId,
        priority: data.priority || Priority.NORMAL,
        status: QueueTicketStatus.WAITING,
        estimatedWaitMinutes: (ticketCount + 1) * 10,
      },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        department: true,
      },
    });

    this.eventsGateway.broadcastQueueUpdate({
      departmentId: data.departmentId,
      action: 'TICKET_ISSUED',
      ticket,
    });

    return ticket;
  }

  async callNext(id: string, doctorId: string) {
    const ticket = await this.prisma.queueTicket.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        department: true,
      },
    });

    if (!ticket) throw new NotFoundException('Ticket not found');

    const updated = await this.prisma.queueTicket.update({
      where: { id },
      data: {
        status: QueueTicketStatus.CALLED,
        doctorId,
        calledAt: new Date(),
      },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        department: true,
      },
    });

    // Real-time broadcast for live TV display / audio announcements
    this.eventsGateway.broadcastDoctorCall({
      ticketNumber: updated.ticketNumber,
      tokenNumber: updated.tokenNumber,
      patientName: `${updated.patient.firstName} ${updated.patient.lastName}`,
      doctorName: updated.doctor?.user ? `Dr. ${updated.doctor.user.firstName} ${updated.doctor.user.lastName}` : 'Doctor',
      roomNumber: updated.doctor?.roomNumber || 'Consultation Room',
      department: updated.department.name,
      calledAt: updated.calledAt,
    });

    this.eventsGateway.broadcastQueueUpdate({
      departmentId: updated.departmentId,
      action: 'TICKET_CALLED',
      ticket: updated,
    });

    return updated;
  }

  async updateTicketStatus(id: string, status: QueueTicketStatus) {
    const data: any = { status };
    if (status === QueueTicketStatus.COMPLETED) {
      data.completedAt = new Date();
    }

    const updated = await this.prisma.queueTicket.update({
      where: { id },
      data,
      include: { patient: true, doctor: { include: { user: true } }, department: true },
    });

    this.eventsGateway.broadcastQueueUpdate({
      departmentId: updated.departmentId,
      action: 'STATUS_CHANGED',
      ticket: updated,
    });

    return updated;
  }

  async updateTicket(id: string, data: any) {
    const existing = await this.prisma.queueTicket.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Queue ticket not found');

    const updated = await this.prisma.queueTicket.update({
      where: { id },
      data: {
        ...(data.priority && { priority: data.priority }),
        ...(data.doctorId !== undefined && { doctorId: data.doctorId || null }),
        ...(data.status && { status: data.status }),
      },
      include: { patient: true, doctor: { include: { user: true } }, department: true },
    });

    this.eventsGateway.broadcastQueueUpdate({
      departmentId: updated.departmentId,
      action: 'TICKET_UPDATED',
      ticket: updated,
    });

    return updated;
  }

  async deleteTicket(id: string) {
    const existing = await this.prisma.queueTicket.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Queue ticket not found');

    const deleted = await this.prisma.queueTicket.delete({ where: { id } });
    this.eventsGateway.broadcastQueueUpdate({
      departmentId: existing.departmentId,
      action: 'TICKET_DELETED',
      ticketId: id,
    });
    return deleted;
  }
}
