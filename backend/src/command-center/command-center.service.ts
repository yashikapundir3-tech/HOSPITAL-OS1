import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CommandCenterService {
  constructor(private prisma: PrismaService) {}

  async getCommandCenterData() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalPatients,
      totalDoctors,
      totalNurses,
      totalBeds,
      occupiedBeds,
      todayAppointments,
      activeQueueTickets,
      pendingLabOrders,
      lowStockCount,
      recentEvents,
      departments,
    ] = await Promise.all([
      this.prisma.patient.count(),
      this.prisma.doctor.count(),
      this.prisma.nurse.count(),
      this.prisma.bed.count(),
      this.prisma.bed.count({ where: { status: 'OCCUPIED' } }),
      this.prisma.appointment.count({
        where: { appointmentDate: { gte: today, lt: tomorrow } },
      }),
      this.prisma.queueTicket.findMany({
        where: {
          createdAt: { gte: today },
          status: { in: ['WAITING', 'CALLED', 'IN_PROGRESS'] },
        },
        include: { department: true, patient: true },
      }),
      this.prisma.labOrder.count({ where: { status: { in: ['PENDING', 'SAMPLE_COLLECTED', 'IN_PROGRESS'] } } }),
      this.prisma.medicine.count({
        where: {
          inventory: {
            some: { quantity: { lte: 25 } },
          },
        },
      }),
      this.prisma.hospitalEvent.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.department.findMany({
        include: {
          _count: {
            select: { doctors: true, queueTickets: true, admissions: true },
          },
        },
      }),
    ]);

    const bedOccupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    const waitingPatients = activeQueueTickets.filter((q) => q.status === 'WAITING').length;
    const emergencyQueue = activeQueueTickets.filter((q) => q.priority === 'EMERGENCY').length;

    // Critical Operational Alerts
    const alerts: Array<{ id: string; type: string; level: 'CRITICAL' | 'WARNING' | 'INFO'; message: string; timestamp: Date }> = [];

    if (bedOccupancyRate >= 75) {
      alerts.push({
        id: 'alt-bed',
        type: 'CAPACITY',
        level: bedOccupancyRate >= 90 ? 'CRITICAL' : 'WARNING',
        message: `High Inpatient Occupancy: ${bedOccupancyRate}% (${occupiedBeds}/${totalBeds} beds occupied).`,
        timestamp: new Date(),
      });
    }

    if (emergencyQueue > 0) {
      alerts.push({
        id: 'alt-er',
        type: 'TRIAGE',
        level: 'CRITICAL',
        message: `${emergencyQueue} emergency priority triage ticket(s) currently awaiting consultation.`,
        timestamp: new Date(),
      });
    }

    if (waitingPatients >= 15) {
      alerts.push({
        id: 'alt-queue',
        type: 'BOTTLENECK',
        level: 'WARNING',
        message: `High outpatient waiting volume: ${waitingPatients} patients currently queued across departments.`,
        timestamp: new Date(),
      });
    }

    if (lowStockCount > 0) {
      alerts.push({
        id: 'alt-pharma',
        type: 'SUPPLY_CHAIN',
        level: 'WARNING',
        message: `${lowStockCount} essential pharmaceutical line item(s) below reorder threshold.`,
        timestamp: new Date(),
      });
    }

    return {
      kpis: {
        totalPatients,
        totalDoctors,
        totalNurses,
        totalBeds,
        occupiedBeds,
        availableBeds: totalBeds - occupiedBeds,
        bedOccupancyRate,
        todayAppointments,
        waitingPatients,
        emergencyTriageCount: emergencyQueue,
        pendingLabOrders,
        lowStockItems: lowStockCount,
      },
      departmentWorkload: departments.map((d) => ({
        id: d.id,
        name: d.name,
        code: d.code,
        doctors: d._count.doctors,
        activeQueue: activeQueueTickets.filter((t) => t.departmentId === d.id).length,
        totalAdmissions: d._count.admissions,
      })),
      activeQueueTickets: activeQueueTickets.slice(0, 10),
      alerts,
      recentEvents,
    };
  }
}
