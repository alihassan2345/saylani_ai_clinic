import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';
import User from '../models/User.js';

describe('RBAC Middleware', () => {
  let adminToken;
  let doctorToken;
  let patientToken;
  let receptionistToken;

  const users = {
    admin: {
      name: 'Admin User',
      email: 'admin@clinic.com',
      password: 'password123',
      role: 'admin',
    },
    doctor: {
      name: 'Dr. Test',
      email: 'doctor@clinic.com',
      password: 'password123',
      role: 'doctor',
    },
    patient: {
      name: 'Patient User',
      email: 'patient@clinic.com',
      password: 'password123',
      role: 'patient',
    },
    receptionist: {
      name: 'Receptionist User',
      email: 'receptionist@clinic.com',
      password: 'password123',
      role: 'receptionist',
    },
  };

  beforeAll(async () => {
    // Create all user types
    const adminRes = await request(app).post('/api/auth/register').send(users.admin);
    adminToken = adminRes.body.data.token;

    const doctorRes = await request(app).post('/api/auth/register').send(users.doctor);
    doctorToken = doctorRes.body.data.token;

    const patientRes = await request(app).post('/api/auth/register').send(users.patient);
    patientToken = patientRes.body.data.token;

    const receptionistRes = await request(app)
      .post('/api/auth/register')
      .send(users.receptionist);
    receptionistToken = receptionistRes.body.data.token;
  });

  describe('Role-based Access Control', () => {
    describe('Patient Management Routes', () => {
      it('should allow admin to access patients', async () => {
        const res = await request(app)
          .get('/api/patients')
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.statusCode).toBe(200);
      });

      it('should allow doctor to access patients', async () => {
        const res = await request(app)
          .get('/api/patients')
          .set('Authorization', `Bearer ${doctorToken}`);

        expect(res.statusCode).toBe(200);
      });

      it('should allow receptionist to access patients', async () => {
        const res = await request(app)
          .get('/api/patients')
          .set('Authorization', `Bearer ${receptionistToken}`);

        expect(res.statusCode).toBe(200);
      });

      it('should deny patient from accessing all patients', async () => {
        const res = await request(app)
          .get('/api/patients')
          .set('Authorization', `Bearer ${patientToken}`);

        expect(res.statusCode).toBe(403);
      });

      it('should allow admin to create patient', async () => {
        const res = await request(app)
          .post('/api/patients')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Test Patient',
            age: 30,
            gender: 'male',
            phone: '+1234567890',
          });

        expect(res.statusCode).toBe(201);
      });

      it('should allow doctor to create patient', async () => {
        const res = await request(app)
          .post('/api/patients')
          .set('Authorization', `Bearer ${doctorToken}`)
          .send({
            name: 'Test Patient 2',
            age: 25,
            gender: 'female',
            phone: '+0987654321',
          });

        expect(res.statusCode).toBe(201);
      });

      it('should allow receptionist to create patient', async () => {
        const res = await request(app)
          .post('/api/patients')
          .set('Authorization', `Bearer ${receptionistToken}`)
          .send({
            name: 'Test Patient 3',
            age: 40,
            gender: 'male',
            phone: '+1122334455',
          });

        expect(res.statusCode).toBe(201);
      });

      it('should deny patient from creating patient', async () => {
        const res = await request(app)
          .post('/api/patients')
          .set('Authorization', `Bearer ${patientToken}`)
          .send({
            name: 'Test Patient 4',
            age: 35,
            gender: 'female',
            phone: '+5566778899',
          });

        expect(res.statusCode).toBe(403);
      });
    });

    describe('AI Diagnosis Routes', () => {
      it('should allow admin to access AI diagnosis', async () => {
        const res = await request(app)
          .post('/api/diagnosis/symptom-checker')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            symptoms: [{ name: 'fever', severity: 'moderate', duration: '2 days' }],
            patientAge: 30,
            patientGender: 'male',
          });

        expect([200, 503]).toContain(res.statusCode);
      });

      it('should allow doctor to access AI diagnosis', async () => {
        const res = await request(app)
          .post('/api/diagnosis/symptom-checker')
          .set('Authorization', `Bearer ${doctorToken}`)
          .send({
            symptoms: [{ name: 'fever', severity: 'moderate', duration: '2 days' }],
            patientAge: 30,
            patientGender: 'male',
          });

        expect([200, 503]).toContain(res.statusCode);
      });

      it('should deny receptionist from accessing AI diagnosis', async () => {
        const res = await request(app)
          .post('/api/diagnosis/symptom-checker')
          .set('Authorization', `Bearer ${receptionistToken}`)
          .send({
            symptoms: [{ name: 'fever', severity: 'moderate', duration: '2 days' }],
            patientAge: 30,
            patientGender: 'male',
          });

        expect(res.statusCode).toBe(403);
      });

      it('should deny patient from accessing AI diagnosis', async () => {
        const res = await request(app)
          .post('/api/diagnosis/symptom-checker')
          .set('Authorization', `Bearer ${patientToken}`)
          .send({
            symptoms: [{ name: 'fever', severity: 'moderate', duration: '2 days' }],
            patientAge: 30,
            patientGender: 'male',
          });

        expect(res.statusCode).toBe(403);
      });
    });

    describe('Analytics Routes', () => {
      it('should allow admin to access analytics', async () => {
        const res = await request(app)
          .get('/api/analytics/dashboard')
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.statusCode).toBe(200);
      });

      it('should allow doctor to access analytics', async () => {
        const res = await request(app)
          .get('/api/analytics/dashboard')
          .set('Authorization', `Bearer ${doctorToken}`);

        expect(res.statusCode).toBe(200);
      });

      it('should deny receptionist from accessing analytics', async () => {
        const res = await request(app)
          .get('/api/analytics/dashboard')
          .set('Authorization', `Bearer ${receptionistToken}`);

        expect(res.statusCode).toBe(403);
      });

      it('should deny patient from accessing analytics', async () => {
        const res = await request(app)
          .get('/api/analytics/dashboard')
          .set('Authorization', `Bearer ${patientToken}`);

        expect(res.statusCode).toBe(403);
      });
    });
  });

  describe('Admin-only Routes', () => {
    it('should allow admin to access user management', async () => {
      const res = await request(app)
        .get('/api/auth/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
    });

    it('should deny doctor from accessing user management', async () => {
      const res = await request(app)
        .get('/api/auth/users')
        .set('Authorization', `Bearer ${doctorToken}`);

      expect(res.statusCode).toBe(403);
    });

    it('should deny patient from accessing user management', async () => {
      const res = await request(app)
        .get('/api/auth/users')
        .set('Authorization', `Bearer ${patientToken}`);

      expect(res.statusCode).toBe(403);
    });
  });
});
