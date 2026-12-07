import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DigitalTwinService {
  constructor(private prisma: PrismaService) {}

  async getHospitalDigitalTwin() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      departments,
      rooms,
      doctors,
      nurses,
      activeAdmissions,
      activeQueues,
      resources,
      equipment,
    ] = await Promise.all([
      this.prisma.department.findMany({
        orderBy: { floor: 'asc' },
      }),
      this.prisma.room.findMany({
        include: {
          beds: {
            include: {
              admissions: {
                where: { status: 'ACTIVE' },
                include: { patient: { select: { mrn: true, firstName: true, lastName: true } } },
              },
            },
          },
          equipment: true,
        },
      }),
      this.prisma.doctor.findMany({
        include: { user: { select: { firstName: true, lastName: true } } },
      }),
      this.prisma.nurse.findMany({
        include: { user: { select: { firstName: true, lastName: true } } },
      }),
      this.prisma.admission.findMany({
        where: { status: 'ACTIVE' },
      }),
      this.prisma.queueTicket.findMany({
        where: { createdAt: { gte: today }, status: { in: ['WAITING', 'CALLED', 'IN_PROGRESS'] } },
      }),
      this.prisma.resource.findMany(),
      this.prisma.equipment.findMany({
        include: { department: true },
      }),
    ]);

    // Group facilities by floor (1 to 5)
    const floors = [1, 2, 3, 4, 5].map((floorNumber) => {
      const floorDepts = departments.filter((d) => d.floor === floorNumber);
      const floorRooms = rooms.filter((r) => r.floor === floorNumber);

      const totalBedsOnFloor = floorRooms.reduce((acc, r) => acc + r.beds.length, 0);
      const occupiedBedsOnFloor = floorRooms.reduce(
        (acc, r) => acc + r.beds.filter((b) => b.status === 'OCCUPIED').length,
        0,
      );

      const floorEquip = equipment.filter((eq) =>
        floorDepts.some((d) => d.id === eq.departmentId),
      );

      const floorQueues = activeQueues.filter((q) =>
        floorDepts.some((d) => d.id === q.departmentId),
      );

      return {
        floor: floorNumber,
        floorName: `Level ${floorNumber} - ${floorDepts.map((d) => d.name).join(' & ')}`,
        departments: floorDepts.map((dept) => {
          const deptDocs = doctors.filter((d) => d.departmentId === dept.id);
          const deptNurses = nurses.filter((n) => n.departmentId === dept.id);
          const deptWaitingTickets = activeQueues.filter((q) => q.departmentId === dept.id);

          return {
            id: dept.id,
            name: dept.name,
            code: dept.code,
            availableDoctors: deptDocs.filter((d) => d.isAvailable).length,
            totalDoctors: deptDocs.length,
            availableNurses: deptNurses.filter((n) => n.isAvailable).length,
            totalNurses: deptNurses.length,
            patientQueueLoad: deptWaitingTickets.length,
            activeTriageTickets: deptWaitingTickets.filter((t) => t.priority === 'EMERGENCY' || t.priority === 'URGENT').length,
          };
        }),
        rooms: floorRooms.map((room) => ({
          id: room.id,
          roomNumber: room.roomNumber,
          departmentId: room.departmentId,
          type: room.type,
          beds: room.beds.map((b) => ({
            id: b.id,
            bedNumber: b.bedNumber,
            status: b.status,
            activeAdmission: b.admissions[0] || null,
          })),
          equipment: room.equipment,
        })),
        equipment: floorEquip,
        totalBeds: totalBedsOnFloor,
        occupiedBeds: occupiedBedsOnFloor,
        occupancyRate: totalBedsOnFloor > 0 ? Math.round((occupiedBedsOnFloor / totalBedsOnFloor) * 100) : 0,
      };
    });

    const totalHospitalBeds = rooms.reduce((acc, r) => acc + r.beds.length, 0);
    const totalHospitalOccupiedBeds = activeAdmissions.length;

    return {
      metadata: {
        timestamp: new Date(),
        facilityName: 'HospitalOS Central Medical Center',
        totalFloors: 5,
        totalDepartments: departments.length,
        totalHospitalBeds,
        totalHospitalOccupiedBeds,
        hospitalOccupancyRate: totalHospitalBeds > 0 ? Math.round((totalHospitalOccupiedBeds / totalHospitalBeds) * 100) : 0,
        activeOutpatientQueue: activeQueues.length,
        totalOperationalEquipment: equipment.filter((e) => e.status === 'OPERATIONAL').length,
      },
      floors,
      resources,
    };
  }

  async createEquipment(data: {
    code?: string;
    name: string;
    category: string;
    departmentId: string;
    roomId?: string;
    serialNumber?: string;
    status?: any;
  }) {
    const count = await this.prisma.equipment.count();
    const code = data.code || `EQP-${String(count + 1).padStart(4, '0')}`;
    const serialNumber = data.serialNumber || `SN-2026-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.equipment.create({
      data: {
        code,
        name: data.name,
        category: data.category,
        departmentId: data.departmentId,
        roomId: data.roomId || null,
        serialNumber,
        status: data.status || 'OPERATIONAL',
      },
      include: { department: true, room: true },
    });
  }

  async updateEquipment(id: string, data: any) {
    return this.prisma.equipment.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.category && { category: data.category }),
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.roomId !== undefined && { roomId: data.roomId || null }),
        ...(data.status && { status: data.status }),
        ...(data.lastMaintenanceDate && { lastMaintenanceDate: new Date(data.lastMaintenanceDate) }),
        ...(data.nextMaintenanceDate && { nextMaintenanceDate: new Date(data.nextMaintenanceDate) }),
      },
      include: { department: true, room: true },
    });
  }

  async deleteEquipment(id: string) {
    return this.prisma.equipment.delete({ where: { id } });
  }

  async createResource(data: {
    name: string;
    type: string;
    departmentId?: string;
    capacity?: number;
    currentUsage?: number;
    status?: any;
  }) {
    return this.prisma.resource.create({
      data: {
        name: data.name,
        type: data.type,
        departmentId: data.departmentId || null,
        capacity: Number(data.capacity) || 100,
        currentUsage: Number(data.currentUsage) || 0,
        status: data.status || 'OPERATIONAL',
      },
      include: { department: true },
    });
  }

  async updateResource(id: string, data: any) {
    return this.prisma.resource.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.type && { type: data.type }),
        ...(data.departmentId !== undefined && { departmentId: data.departmentId || null }),
        ...(data.capacity !== undefined && { capacity: Number(data.capacity) }),
        ...(data.currentUsage !== undefined && { currentUsage: Number(data.currentUsage) }),
        ...(data.status && { status: data.status }),
      },
      include: { department: true },
    });
  }

  async deleteResource(id: string) {
    return this.prisma.resource.delete({ where: { id } });
  }
}
