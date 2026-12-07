import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { EventsModule } from './events/events.module';
import { AuthModule } from './auth/auth.module';
import { DepartmentsModule } from './departments/departments.module';
import { DoctorsModule } from './doctors/doctors.module';
import { NursesModule } from './nurses/nurses.module';
import { StaffModule } from './staff/staff.module';
import { PatientsModule } from './patients/patients.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { QueuesModule } from './queues/queues.module';
import { EncountersModule } from './encounters/encounters.module';
import { MedicalRecordsModule } from './medical-records/medical-records.module';
import { LaboratoryModule } from './laboratory/laboratory.module';
import { PharmacyModule } from './pharmacy/pharmacy.module';
import { BillingModule } from './billing/billing.module';
import { BedsModule } from './beds/beds.module';
import { DigitalTwinModule } from './digital-twin/digital-twin.module';
import { CommandCenterModule } from './command-center/command-center.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';

@Module({
  imports: [
    PrismaModule,
    EventsModule,
    AuthModule,
    DepartmentsModule,
    DoctorsModule,
    NursesModule,
    StaffModule,
    PatientsModule,
    AppointmentsModule,
    QueuesModule,
    EncountersModule,
    MedicalRecordsModule,
    LaboratoryModule,
    PharmacyModule,
    BillingModule,
    BedsModule,
    DigitalTwinModule,
    CommandCenterModule,
    AnalyticsModule,
    NotificationsModule,
    AuditLogsModule,
  ],
})
export class AppModule {}
