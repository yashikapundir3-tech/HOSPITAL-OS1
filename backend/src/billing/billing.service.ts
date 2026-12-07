import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BillStatus, PaymentMethod, PaymentStatus } from '@prisma/client';

@Injectable()
export class BillingService {
  constructor(private prisma: PrismaService) {}

  async findAll(query?: { patientId?: string; status?: BillStatus }) {
    const where: any = {};
    if (query?.patientId) where.patientId = query.patientId;
    if (query?.status) where.status = query.status;

    return this.prisma.bill.findMany({
      where,
      include: {
        patient: { select: { id: true, mrn: true, firstName: true, lastName: true, phone: true } },
        payments: true,
      },
      orderBy: { generatedAt: 'desc' },
      take: 50,
    });
  }

  async findOne(id: string) {
    const bill = await this.prisma.bill.findUnique({
      where: { id },
      include: {
        patient: true,
        payments: {
          include: { receivedByStaff: { include: { user: true } } },
          orderBy: { paidAt: 'desc' },
        },
        encounter: {
          include: { doctor: { include: { user: true } }, department: true },
        },
        admission: {
          include: { bed: { include: { room: true } }, department: true },
        },
      },
    });
    if (!bill) throw new NotFoundException('Bill not found');
    return bill;
  }

  async createBill(data: {
    patientId: string;
    encounterId?: string;
    admissionId?: string;
    items: Array<{ description: string; amount: number; category: string }>;
    discountAmount?: number;
    taxRatePercent?: number;
    dueDate?: string;
  }) {
    const totalAmount = data.items.reduce((sum, item) => sum + Number(item.amount), 0);
    const discountAmount = Number(data.discountAmount) || 0;
    const taxRate = Number(data.taxRatePercent) || 5; // standard 5% healthcare GST
    const taxableAmount = Math.max(0, totalAmount - discountAmount);
    const taxAmount = Math.round(taxableAmount * (taxRate / 100) * 100) / 100;
    const netAmount = Math.round((totalAmount - discountAmount + taxAmount) * 100) / 100;

    const count = await this.prisma.bill.count();
    const billNumber = `INV-2026-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.bill.create({
      data: {
        billNumber,
        patientId: data.patientId,
        encounterId: data.encounterId,
        admissionId: data.admissionId,
        items: data.items,
        totalAmount,
        discountAmount,
        taxAmount,
        netAmount,
        paidAmount: 0,
        status: BillStatus.PENDING,
        dueDate: data.dueDate ? new Date(data.dueDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      include: { patient: true },
    });
  }

  async recordPayment(data: {
    billId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    transactionRef?: string;
    receivedByStaffId?: string;
  }) {
    const bill = await this.prisma.bill.findUnique({ where: { id: data.billId } });
    if (!bill) throw new NotFoundException('Bill not found');

    const currentPaid = Number(bill.paidAmount);
    const net = Number(bill.netAmount);
    const remainingBalance = net - currentPaid;

    if (data.amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than zero.');
    }

    if (data.amount > remainingBalance + 0.01) {
      throw new BadRequestException(
        `Payment exceeds remaining balance! Remaining: ₹${remainingBalance.toFixed(2)}, Provided: ₹${data.amount}`,
      );
    }

    const payCount = await this.prisma.payment.count();
    const paymentNumber = `PAY-2026-${String(payCount + 1).padStart(5, '0')}`;

    const payment = await this.prisma.payment.create({
      data: {
        paymentNumber,
        billId: data.billId,
        patientId: bill.patientId,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        transactionRef: data.transactionRef || `TXN-${Date.now()}`,
        status: PaymentStatus.SUCCESS,
        receivedByStaffId: data.receivedByStaffId,
      },
    });

    const newPaidAmount = Math.round((currentPaid + data.amount) * 100) / 100;
    const newStatus = newPaidAmount >= net - 0.01 ? BillStatus.PAID : BillStatus.PARTIALLY_PAID;

    const updatedBill = await this.prisma.bill.update({
      where: { id: data.billId },
      data: {
        paidAmount: newPaidAmount,
        status: newStatus,
      },
      include: { payments: true, patient: true },
    });

    return { payment, bill: updatedBill };
  }

  async getRevenueSummary() {
    const bills = await this.prisma.bill.findMany();
    const payments = await this.prisma.payment.findMany({ where: { status: PaymentStatus.SUCCESS } });

    const totalBilled = bills.reduce((acc, b) => acc + Number(b.netAmount), 0);
    const totalCollected = payments.reduce((acc, p) => acc + Number(p.amount), 0);
    const totalPending = totalBilled - totalCollected;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const collectedToday = payments
      .filter((p) => new Date(p.paidAt) >= today)
      .reduce((acc, p) => acc + Number(p.amount), 0);

    return {
      totalBilled: Math.round(totalBilled * 100) / 100,
      totalCollected: Math.round(totalCollected * 100) / 100,
      totalPending: Math.round(totalPending * 100) / 100,
      collectedToday: Math.round(collectedToday * 100) / 100,
      totalInvoices: bills.length,
      paidInvoices: bills.filter((b) => b.status === BillStatus.PAID).length,
      pendingInvoices: bills.filter((b) => b.status === BillStatus.PENDING || b.status === BillStatus.PARTIALLY_PAID).length,
    };
  }

  async updateBill(id: string, data: any) {
    const bill = await this.prisma.bill.findUnique({ where: { id } });
    if (!bill) throw new NotFoundException('Bill not found');

    const items = Array.isArray(data.items) ? data.items : (bill.items as any[]);
    const totalAmount = items.reduce((sum, item) => sum + Number(item.amount), 0);
    const discountAmount = data.discountAmount !== undefined ? Number(data.discountAmount) : Number(bill.discountAmount);
    const taxRate = data.taxRatePercent !== undefined ? Number(data.taxRatePercent) : 5;
    const taxableAmount = Math.max(0, totalAmount - discountAmount);
    const taxAmount = Math.round(taxableAmount * (taxRate / 100) * 100) / 100;
    const netAmount = Math.round((totalAmount - discountAmount + taxAmount) * 100) / 100;

    return this.prisma.bill.update({
      where: { id },
      data: {
        ...(data.items && { items: data.items, totalAmount, taxAmount, netAmount }),
        ...(data.discountAmount !== undefined && { discountAmount, taxAmount, netAmount }),
        ...(data.status && { status: data.status }),
      },
      include: { patient: true, payments: true },
    });
  }

  async removeBill(id: string) {
    const bill = await this.prisma.bill.findUnique({
      where: { id },
      include: { payments: true },
    });
    if (!bill) throw new NotFoundException('Bill not found');

    if (bill.payments.length > 0) {
      return this.prisma.bill.update({
        where: { id },
        data: { status: BillStatus.CANCELLED },
      });
    }

    return this.prisma.bill.delete({ where: { id } });
  }
}
