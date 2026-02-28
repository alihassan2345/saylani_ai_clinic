import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';
import User from '../models/User.js';
import Patient from '../models/Patient.js';

describe('Patient Controller', () => {
  let token;
  let doctorId;
  let patientId;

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
    email: 'john@example.com',
  };

  beforeAll(async () => {
    // Create doctor and get token
    const res = await request(app)
      .post('/api/auth/register')
      .send(testDoctor);
    
    doctorId = res.body.data.user._id;
    token = res.body.data.token;
  });

  beforeEach(async () => {
    await Patient.deleteMany({});
  });

  describe('POST /api/patients', () => {
    it('should create a new patient', async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send(testPatient);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe(testPatient.name);
      expect(res.body.data.createdBy).toBe(doctorId);
      patientId = res.body.data._id;
    });

    it('should fail with missing required fields', async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Test Patient' });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail with duplicate phone number', async () => {
      await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send(testPatient);

      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...testPatient, name: 'Another Patient' });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('already exists');
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .post('/api/patients')
        .send(testPatient);

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/patients', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send(testPatient);
    });

    it('should get all patients', async () => {
      const res = await request(app)
        .get('/api/patients')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.patients).toHaveLength(1);
    });

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/api/patients?page=1&limit=10')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.pagination).toHaveProperty('page');
      expect(res.body.data.pagination).toHaveProperty('limit');
      expect(res.body.data.pagination).toHaveProperty('total');
    });

    it('should support search', async () => {
      const res = await request(app)
        .get('/api/patients?search=John')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.patients[0].name).toContain('John');
    });

    it('should fail without authentication', async () => {
      const res = await request(app).get('/api/patients');

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/patients/:id', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send(testPatient);
      patientId = res.body.data._id;
    });

    it('should get single patient by ID', async () => {
      const res = await request(app)
        .get(`/api/patients/${patientId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data._id).toBe(patientId);
      expect(res.body.data.name).toBe(testPatient.name);
    });

    it('should fail with invalid ID', async () => {
      const res = await request(app)
        .get('/api/patients/invalidid')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(400);
    });

    it('should fail with non-existent ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .get(`/api/patients/${fakeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/patients/:id', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send(testPatient);
      patientId = res.body.data._id;
    });

    it('should update patient', async () => {
      const res = await request(app)
        .put(`/api/patients/${patientId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ age: 36, phone: '+9876543210' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.age).toBe(36);
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .put(`/api/patients/${patientId}`)
        .send({ age: 36 });

      expect(res.statusCode).toBe(401);
    });
  });

  describe('DELETE /api/patients/:id', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send(testPatient);
      patientId = res.body.data._id;
    });

    it('should soft delete patient', async () => {
      const res = await request(app)
        .delete(`/api/patients/${patientId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify patient is marked as inactive
      const patientInDb = await Patient.findById(patientId);
      expect(patientInDb.isActive).toBe(false);
    });

    it('should fail without authentication', async () => {
      const res = await request(app).delete(`/api/patients/${patientId}`);

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/patients/:id/timeline', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/patients')
        .set('Authorization', `Bearer ${token}`)
        .send(testPatient);
      patientId = res.body.data._id;
    });

    it('should get patient medical history timeline', async () => {
      const res = await request(app)
        .get(`/api/patients/${patientId}/timeline`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('patient');
      expect(res.body.data).toHaveProperty('timeline');
      expect(res.body.data).toHaveProperty('stats');
    });
  });
});
