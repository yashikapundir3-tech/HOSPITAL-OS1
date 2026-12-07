import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { TransactionType, PrescriptionStatus } from '@prisma/client';

@Injectable()
export class PharmacyService {
  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {}

  async findAllMedicines(search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { genericName: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    const medicines = await this.prisma.medicine.findMany({
      where,
      include: {
        inventory: true,
      },
      orderBy: { name: 'asc' },
    });

    return medicines.map((m) => {
      const totalStock = m.inventory.reduce((sum, inv) => sum + inv.quantity, 0);
      return {
        ...m,
        totalStock,
        isLowStock: totalStock <= m.reorderLevel,
      };
    });
  }

  async getInventoryBatches() {
    return this.prisma.inventory.findMany({
      include: {
        medicine: true,
      },
      orderBy: { expiryDate: 'asc' },
    });
  }

  async getStockAlerts() {
    const medicines = await this.findAllMedicines();
    const lowStock = medicines.filter((m) => m.totalStock <= m.reorderLevel);

    const now = new Date();
    const ninetyDaysAhead = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const expiringBatches = await this.prisma.inventory.findMany({
      where: {
        expiryDate: { lte: ninetyDaysAhead },
      },
      include: { medicine: true },
    });

    return {
      lowStockAlerts: lowStock,
      expiringBatches,
    };
  }

  async dispenseMedicine(data: {
    medicineId: string;
    quantity: number;
    prescriptionId?: string;
    patientId?: string;
    dispensedByStaffId?: string;
  }) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id: data.medicineId },
      include: { inventory: { orderBy: { expiryDate: 'asc' } } },
    });

    if (!medicine) throw new NotFoundException('Medicine not found');

    const totalAvailable = medicine.inventory.reduce((acc, inv) => acc + inv.quantity, 0);
    if (totalAvailable < data.quantity) {
      throw new BadRequestException(
        `Insufficient stock! Requested: ${data.quantity}, Available: ${totalAvailable}`,
      );
    }

    // Deduct stock FIFO across available batches
    let remainingToDeduct = data.quantity;
    for (const batch of medicine.inventory) {
      if (remainingToDeduct <= 0) break;
      if (batch.quantity <= 0) continue;

      const deductFromBatch = Math.min(batch.quantity, remainingToDeduct);
      await this.prisma.inventory.update({
        where: { id: batch.id },
        data: { quantity: batch.quantity - deductFromBatch },
      });
      remainingToDeduct -= deductFromBatch;
    }

    // Record pharmacy transaction
    const txCount = await this.prisma.pharmacyTransaction.count();
    const tx = await this.prisma.pharmacyTransaction.create({
      data: {
        transactionNumber: `PTX-2026-${String(txCount + 1).padStart(5, '0')}`,
        medicineId: data.medicineId,
        prescriptionId: data.prescriptionId,
        patientId: data.patientId,
        quantity: data.quantity,
        unitPrice: medicine.unitPrice,
        totalPrice: Number(medicine.unitPrice) * data.quantity,
        type: TransactionType.DISPENSE,
        dispensedByStaffId: data.dispensedByStaffId,
      },
    });

    // If prescription linked, update its status
    if (data.prescriptionId) {
      await this.prisma.prescription.update({
        where: { id: data.prescriptionId },
        data: { status: PrescriptionStatus.DISPENSED },
      });
    }

    // Check if total stock is now below threshold, emit alert
    const newStock = totalAvailable - data.quantity;
    if (newStock <= medicine.reorderLevel) {
      this.eventsGateway.broadcastCommandCenterAlert({
        type: 'LOW_STOCK',
        medicine: medicine.name,
        remainingStock: newStock,
        threshold: medicine.reorderLevel,
      });
    }

    return tx;
  }

  async restock(data: {
    medicineId: string;
    batchNumber: string;
    quantity: number;
    unitCost: number;
    location?: string;
    expiryDate: string;
  }) {
    const batch = await this.prisma.inventory.upsert({
      where: {
        medicineId_batchNumber: {
          medicineId: data.medicineId,
          batchNumber: data.batchNumber,
        },
      },
      update: {
        quantity: { increment: data.quantity },
      },
      create: {
        medicineId: data.medicineId,
        batchNumber: data.batchNumber,
        quantity: data.quantity,
        unitCost: data.unitCost,
        location: data.location || 'Central Pharmacy - Shelf A',
        expiryDate: new Date(data.expiryDate),
      },
      include: { medicine: true },
    });

    const txCount = await this.prisma.pharmacyTransaction.count();
    await this.prisma.pharmacyTransaction.create({
      data: {
        transactionNumber: `PTX-2026-${String(txCount + 1).padStart(5, '0')}`,
        medicineId: data.medicineId,
        quantity: data.quantity,
        unitPrice: batch.medicine.unitPrice,
        totalPrice: Number(batch.medicine.unitPrice) * data.quantity,
        type: TransactionType.RESTOCK,
      },
    });

    return batch;
  }

  async getTransactions() {
    return this.prisma.pharmacyTransaction.findMany({
      include: {
        medicine: true,
        patient: { select: { mrn: true, firstName: true, lastName: true } },
        dispensedByStaff: { include: { user: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async createMedicine(data: {
    code?: string;
    name: string;
    genericName: string;
    category: string;
    dosageForm: string;
    strength: string;
    unitPrice: number;
    reorderLevel?: number;
    manufacturer: string;
    initialStock?: number;
    batchNumber?: string;
    expiryDate?: string;
  }) {
    const count = await this.prisma.medicine.count();
    const code = data.code || `MED-${String(count + 1).padStart(4, '0')}`;

    const existing = await this.prisma.medicine.findUnique({ where: { code } });
    if (existing) {
      throw new BadRequestException(`Medicine code "${code}" already exists.`);
    }

    const medicine = await this.prisma.medicine.create({
      data: {
        code,
        name: data.name,
        genericName: data.genericName,
        category: data.category,
        dosageForm: data.dosageForm,
        strength: data.strength,
        unitPrice: data.unitPrice,
        reorderLevel: Number(data.reorderLevel) || 20,
        manufacturer: data.manufacturer,
      },
    });

    if (data.initialStock && data.initialStock > 0) {
      const expDate = data.expiryDate ? new Date(data.expiryDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
      await this.prisma.inventory.create({
        data: {
          medicineId: medicine.id,
          batchNumber: data.batchNumber || `BAT-${Date.now().toString().slice(-6)}`,
          quantity: Number(data.initialStock),
          unitCost: Number(data.unitPrice) * 0.7,
          expiryDate: expDate,
          location: 'Central Pharmacy Shelf A',
        },
      });
    }

    return medicine;
  }

  async updateMedicine(id: string, data: any) {
    const med = await this.prisma.medicine.findUnique({ where: { id } });
    if (!med) throw new NotFoundException('Medicine not found');

    return this.prisma.medicine.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.genericName && { genericName: data.genericName }),
        ...(data.category && { category: data.category }),
        ...(data.dosageForm && { dosageForm: data.dosageForm }),
        ...(data.strength && { strength: data.strength }),
        ...(data.unitPrice !== undefined && { unitPrice: data.unitPrice }),
        ...(data.reorderLevel !== undefined && { reorderLevel: Number(data.reorderLevel) }),
        ...(data.manufacturer && { manufacturer: data.manufacturer }),
      },
      include: { inventory: true },
    });
  }

  async deleteMedicine(id: string) {
    const med = await this.prisma.medicine.findUnique({
      where: { id },
      include: { pharmacyTransactions: true },
    });
    if (!med) throw new NotFoundException('Medicine not found');

    if (med.pharmacyTransactions.length > 0) {
      throw new BadRequestException('Cannot delete medicine with recorded dispense history.');
    }

    return this.prisma.medicine.delete({ where: { id } });
  }
}
