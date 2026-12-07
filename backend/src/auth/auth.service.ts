import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        doctor: { include: { department: true } },
        nurse: { include: { department: true } },
        staff: { include: { department: true } },
        patient: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { passwordHash, ...result } = user;
    return result;
  }

  async login(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: `${user.firstName} ${user.lastName}`,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        doctor: user.doctor,
        nurse: user.nurse,
        staff: user.staff,
        patient: user.patient,
      },
    };
  }

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: UserRole;
  }) {
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      throw new BadRequestException('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role || UserRole.PATIENT,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        isActive: true,
      },
    });

    return this.login(user);
  }

  getDemoAccounts() {
    return [
      { role: 'ADMIN', email: 'admin@hospitalos.local', description: 'Hospital Administrator - Full Operations Access' },
      { role: 'DOCTOR', email: 'doctor@hospitalos.local', description: 'Consultant Cardiologist - Consultations & Rx' },
      { role: 'NURSE', email: 'nurse@hospitalos.local', description: 'Senior Ward Nurse - Inpatient & Vitals' },
      { role: 'RECEPTIONIST', email: 'receptionist@hospitalos.local', description: 'Front Desk - Registration & Queuing' },
      { role: 'LAB_STAFF', email: 'lab@hospitalos.local', description: 'Laboratory Technologist - Tests & Reports' },
      { role: 'PHARMACY_STAFF', email: 'pharmacy@hospitalos.local', description: 'Pharmacist - Stock & Dispensing' },
      { role: 'BILLING_STAFF', email: 'billing@hospitalos.local', description: 'Billing Executive - Invoicing & Payments' },
      { role: 'PATIENT', email: 'patient@hospitalos.local', description: 'Registered Patient - Records & Appointments' },
    ];
  }
}
