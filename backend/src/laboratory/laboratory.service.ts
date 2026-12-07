import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { LabOrderStatus, SampleStatus, LabReportStatus } from '@prisma/client';

@Injectable()
export class LaboratoryService {
  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {}

  async getCatalog() {
    return [
      { code: 'CBC', name: 'Complete Blood Count (CBC)', category: 'Hematology', turnaroundHours: 4, fee: 350 },
      { code: 'LIPID', name: 'Lipid Profile Comprehensive', category: 'Biochemistry', turnaroundHours: 6, fee: 650 },
      { code: 'LFT', name: 'Liver Function Test (LFT)', category: 'Biochemistry', turnaroundHours: 6, fee: 700 },
      { code: 'KFT', name: 'Kidney Function Test (KFT/RFT)', category: 'Biochemistry', turnaroundHours: 6, fee: 600 },
      { code: 'THYROID', name: 'Thyroid Profile (T3, T4, TSH)', category: 'Endocrinology', turnaroundHours: 12, fee: 850 },
      { code: 'HBA1C', name: 'HbA1c Glycated Hemoglobin', category: 'Biochemistry', turnaroundHours: 4, fee: 450 },
      { code: 'URINE-RE', name: 'Urine Routine & Microscopic', category: 'Clinical Pathology', turnaroundHours: 2, fee: 200 },
      { code: 'XRAY-CHEST', name: 'Digital Chest X-Ray PA View', category: 'Radiology', turnaroundHours: 2, fee: 500 },
      { code: 'ECG', name: '12-Lead Electrocardiogram', category: 'Cardiology', turnaroundHours: 1, fee: 300 },
    ];
  }

  async findAllOrders(query?: { patientId?: string; status?: LabOrderStatus }) {
    const where: any = {};
    if (query?.patientId) where.patientId = query.patientId;
    if (query?.status) where.status = query.status;

    return this.prisma.labOrder.findMany({
      where,
      include: {
        patient: { select: { id: true, mrn: true, firstName: true, lastName: true, phone: true } },
        doctor: {
          select: {
            id: true,
            employeeId: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
        samples: true,
        reports: { include: { verifiedByStaff: { include: { user: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async findOneOrder(id: string) {
    const order = await this.prisma.labOrder.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: { include: { user: true } },
        encounter: true,
        samples: { include: { collectedByStaff: { include: { user: true } } } },
        reports: { include: { verifiedByStaff: { include: { user: true } } } },
      },
    });
    if (!order) throw new NotFoundException('Lab order not found');
    return order;
  }

  async createOrder(data: {
    patientId: string;
    doctorId: string;
    encounterId?: string;
    clinicalNotes?: string;
    sampleType?: string;
  }) {
    const count = await this.prisma.labOrder.count();
    const orderNum = `LBO-2026-${String(count + 1).padStart(5, '0')}`;

    const order = await this.prisma.labOrder.create({
      data: {
        orderNumber: orderNum,
        patientId: data.patientId,
        doctorId: data.doctorId,
        encounterId: data.encounterId,
        status: LabOrderStatus.PENDING,
        clinicalNotes: data.clinicalNotes,
      },
      include: { patient: true, doctor: { include: { user: true } } },
    });

    // Auto-create initial pending sample
    const sampleCount = await this.prisma.labSample.count();
    await this.prisma.labSample.create({
      data: {
        sampleNumber: `SMP-2026-${String(sampleCount + 1).padStart(5, '0')}`,
        labOrderId: order.id,
        sampleType: data.sampleType || 'Blood EDTA',
        status: SampleStatus.PENDING,
        barcode: `BC-${Date.now().toString().slice(-8)}`,
      },
    });

    return this.findOneOrder(order.id);
  }

  async collectSample(sampleId: string, staffId: string) {
    const sample = await this.prisma.labSample.update({
      where: { id: sampleId },
      data: {
        status: SampleStatus.COLLECTED,
        collectedByStaffId: staffId,
        collectedAt: new Date(),
      },
    });

    // Update parent order
    await this.prisma.labOrder.update({
      where: { id: sample.labOrderId },
      data: { status: LabOrderStatus.SAMPLE_COLLECTED },
    });

    return sample;
  }

  async submitReport(data: {
    labOrderId: string;
    labSampleId?: string;
    testName: string;
    category: string;
    results: any;
    normalRange?: string;
    remarks?: string;
  }) {
    const count = await this.prisma.labReport.count();
    const reportNum = `LBR-2026-${String(count + 1).padStart(5, '0')}`;

    const report = await this.prisma.labReport.create({
      data: {
        reportNumber: reportNum,
        labOrderId: data.labOrderId,
        labSampleId: data.labSampleId,
        testName: data.testName,
        category: data.category,
        results: data.results,
        normalRange: data.normalRange,
        remarks: data.remarks,
        status: LabReportStatus.DRAFT,
      },
    });

    await this.prisma.labOrder.update({
      where: { id: data.labOrderId },
      data: { status: LabOrderStatus.IN_PROGRESS },
    });

    return report;
  }

  async verifyReport(reportId: string, staffId: string) {
    const report = await this.prisma.labReport.update({
      where: { id: reportId },
      data: {
        status: LabReportStatus.VERIFIED,
        verifiedByStaffId: staffId,
        completedAt: new Date(),
      },
      include: {
        labOrder: {
          include: { patient: true, doctor: { include: { user: true } } },
        },
      },
    });

    // Mark parent lab order COMPLETED
    await this.prisma.labOrder.update({
      where: { id: report.labOrderId },
      data: { status: LabOrderStatus.COMPLETED },
    });

    // Real-time notification to doctor
    if (report.labOrder.doctor.user) {
      await this.prisma.notification.create({
        data: {
          userId: report.labOrder.doctor.userId,
          title: 'Lab Report Verified',
          message: `Report ${report.reportNumber} (${report.testName}) verified for ${report.labOrder.patient.firstName} ${report.labOrder.patient.lastName}.`,
          type: 'LAB_RESULT',
        },
      });
      this.eventsGateway.broadcastNotification(report.labOrder.doctor.userId, {
        title: 'Lab Report Verified',
        reportId: report.id,
      });
    }

    return report;
  }

  async deleteOrder(id: string) {
    const order = await this.prisma.labOrder.findUnique({
      where: { id },
      include: { samples: true, reports: true },
    });
    if (!order) throw new NotFoundException('Lab order not found');

    await this.prisma.labReport.deleteMany({ where: { labOrderId: id } });
    await this.prisma.labSample.deleteMany({ where: { labOrderId: id } });
    return this.prisma.labOrder.delete({ where: { id } });
  }
}
