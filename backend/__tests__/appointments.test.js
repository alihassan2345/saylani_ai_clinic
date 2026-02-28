import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';

describe('Appointment Controller', () => {
  let token;
  let doctorId;
  let patientId;
  let appointmentId;

  const testDoctor = {
    name: 'Dr. Test',
    email: 'doctor@clinic.com',
    password: 'password123',
    role: 'doctor',
  };

  const testPatient = {
    name: 'John Doe',
    age: 35,
    gender: 'male',
    phone: '+1234567890',
  };

  const testAppointment = {
    appointmentDate: '2024-12-15',
    appointmentTime: '10:00',
    reason: 'Regular checkup',
    appointmentType: 'consultation',
  };

  beforeAll(async () => {
    // Create doctor
    const doctorRes = await request(app)
      .post('/api/auth/register')
      .send(testDoctor);
    doctorId = doctorRes.body.data.user._id;
    token = doctorRes.body.data.token;

    // Create patient
    const patientRes = await request(app)
      .post('/api/patients')
      .set('Authorization', `Bearer ${token}`)
      .send(testPatient);
    patientId = patientRes.body.data._id;
  });

  beforeEach(async () => {
    await Appointment.deleteMany({});
  });

  describe('POST /api/appointments', () => {
    it('should create a new appointment', async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testAppointment,
          patient: patientId,
          doctor: doctorId,
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.patient).toBe(patientId);
      expect(res.body.data.doctor).toBe(doctorId);
      appointmentId = res.body.data._id;
    });

    it('should fail with missing required fields', async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({ patient: patientId });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail with non-existent patient', async () => {
      const fakePatientId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testAppointment,
          patient: fakePatientId,
          doctor: doctorId,
        });

      expect(res.statusCode).toBe(404);
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .post('/api/appointments')
        .send({
          ...testAppointment,
          patient: patientId,
          doctor: doctorId,
        });

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/appointments', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testAppointment,
          patient: patientId,
          doctor: doctorId,
        });
    });

    it('should get all appointments', async () => {
      const res = await request(app)
        .get('/api/appointments')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.appointments.length).toBeGreaterThan(0);
    });

    it('should filter by status', async () => {
      const res = await request(app)
        .get('/api/appointments?status=pending')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.appointments).toBeDefined();
    });

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/api/appointments?page=1&limit=10')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.pagination).toBeDefined();
    });
  });

  describe('DELETE /api/appointments/:id', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testAppointment,
          patient: patientId,
          doctor: doctorId,
        });
      appointmentId = res.body.data._id;
    });

    it('should cancel appointment', async () => {
      const res = await request(app)
        .delete(`/api/appointments/${appointmentId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Patient requested' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should fail without authentication', async () => {
      const res = await request(app).delete(`/api/appointments/${appointmentId}`);

      expect(res.statusCode).toBe(401);
    });
  });

  describe('POST /api/appointments/:id/complete', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testAppointment,
          patient: patientId,
          doctor: doctorId,
        });
      appointmentId = res.body.data._id;
    });

    it('should complete appointment', async () => {
      const res = await request(app)
        .post(`/api/appointments/${appointmentId}/complete`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          diagnosis: 'Viral fever',
          treatment: 'Rest and hydration',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('completed');
    });
  });

  describe('GET /api/appointments/schedule/:doctorId', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testAppointment,
          patient: patientId,
          doctor: doctorId,
        });
    });

    it('should get doctor schedule for date', async () => {
      const res = await request(app)
        .get(`/api/appointments/schedule/${doctorId}?date=2024-12-15`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.date).toBe('2024-12-15');
    });

    it('should fail without date parameter', async () => {
      const res = await request(app)
        .get(`/api/appointments/schedule/${doctorId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(400);
    });
  });
});
