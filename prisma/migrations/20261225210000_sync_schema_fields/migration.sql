-- Synchronize the initial database migration with the current Prisma schema.
ALTER TABLE "Department"
  ADD COLUMN "headDoctorName" TEXT,
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "location" TEXT,
  ADD COLUMN "contactPhone" TEXT,
  ADD COLUMN "services" TEXT;

ALTER TABLE "Patient"
  ADD COLUMN "medicalHistory" TEXT,
  ADD COLUMN "assignedDepartmentId" TEXT,
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'ACTIVE';

ALTER TABLE "Doctor" ADD COLUMN "experienceYears" INTEGER DEFAULT 5;
ALTER TABLE "Nurse" ADD COLUMN "assignedWard" TEXT;

CREATE INDEX "Department_status_idx" ON "Department"("status");
CREATE INDEX "Patient_status_idx" ON "Patient"("status");
CREATE INDEX "Patient_assignedDepartmentId_idx" ON "Patient"("assignedDepartmentId");

ALTER TABLE "Patient" ADD CONSTRAINT "Patient_assignedDepartmentId_fkey"
  FOREIGN KEY ("assignedDepartmentId") REFERENCES "Department"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
