import * as dotenv from 'dotenv';
dotenv.config();
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('HospitalOS End-to-End Integration Tests (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let testPatientId: string;
  let testDoctorId: string;
  let testDeptId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // 1. Authentication & Demo Accounts
  it('GET /api/auth/demo-accounts should return preconfigured demo roles', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/demo-accounts')
      .expect(200);

    expect(res.body.accounts).toBeDefined();
    expect(res.body.accounts.length).toBeGreaterThanOrEqual(8);
  });

  it('POST /api/auth/login should authenticate Admin user and return JWT', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@hospitalos.local', pass: 'HospitalOS@2026' })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.role).toBe('ADMIN');
    adminToken = res.body.accessToken;
  });

  // 2. Departments API
  it('GET /api/departments should return exactly 10 departments', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/departments')
      .expect(200);

    expect(res.body.length).toBe(10);
    testDeptId = res.body[0].id;
  });

  // 3. Doctors API
  it('GET /api/doctors should return exactly 50 doctors', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/doctors')
      .expect(200);

    expect(res.body.length).toBe(50);
    testDoctorId = res.body[0].id;
  });

  // 4. Patients API
  it('GET /api/patients should return paginated list of patients with total 600', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/patients?limit=5')
      .expect(200);

    expect(res.body.meta.total).toBe(600);
    expect(res.body.data.length).toBe(5);
    testPatientId = res.body.data[0].id;
  });

  // 5. Patient Journey API
  it('GET /api/encounters/patient-journey/:patientId should aggregate complete patient journey milestones', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/encounters/patient-journey/${testPatientId}`)
      .expect(200);

    expect(res.body.patient).toBeDefined();
    expect(res.body.journeyMilestones.length).toBeGreaterThanOrEqual(1);
    expect(res.body.journeyMilestones[0].stage).toBe('REGISTRATION');
  });

  // 6. Beds & Occupancy
  it('GET /api/beds/occupancy-stats should return non-zero operational bed stats', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/beds/occupancy-stats')
      .expect(200);

    expect(res.body.totalBeds).toBeGreaterThan(0);
    expect(res.body.occupiedBeds).toBeGreaterThan(0);
    expect(res.body.availableBeds).toBeGreaterThan(0);
  });

  // 7. Hospital Digital Twin
  it('GET /api/digital-twin should return complete hierarchical hospital model', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/digital-twin')
      .expect(200);

    expect(res.body.floors.length).toBe(5);
    expect(res.body.resources.length).toBeGreaterThan(0);
    expect(res.body.metadata.totalDepartments).toBe(10);
  });

  // 8. Hospital Command Center
  it('GET /api/command-center should return live operational KPIs and alerts', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/command-center')
      .expect(200);

    expect(res.body.kpis.totalPatients).toBe(600);
    expect(res.body.kpis.totalDoctors).toBe(50);
    expect(res.body.kpis.totalNurses).toBe(150);
    expect(res.body.departmentWorkload.length).toBe(10);
  });

  // 9. Operational Analytics
  it('GET /api/analytics should return calculated turnaround times and department metrics', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/analytics')
      .expect(200);

    expect(res.body.departmentPerformance.length).toBe(10);
    expect(res.body.revenueBreakdown.length).toBe(4);
  });

  // 10. Billing Summary
  it('GET /api/billing/summary should return revenue totals', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/billing/summary')
      .expect(200);

    expect(res.body.totalBilled).toBeGreaterThan(0);
    expect(res.body.totalCollected).toBeGreaterThan(0);
  });
});
