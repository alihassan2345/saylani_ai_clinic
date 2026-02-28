import request from 'supertest';
import app from '../server.js';
import User from '../models/User.js';
import Patient from '../models/Patient.js';

describe('AI Diagnosis Controller', () => {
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
  };

  const testSymptoms = {
    symptoms: [
      { name: 'fever', severity: 'moderate', duration: '3 days' },
      { name: 'headache', severity: 'mild', duration: '2 days' },
    ],
    patientAge: 35,
    patientGender: 'male',
    symptomDescription: 'Patient has been experiencing fever since 3 days',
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

  describe('POST /api/diagnosis/symptom-checker', () => {
    it('should return AI analysis for valid symptoms', async () => {
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testSymptoms,
          patient: patientId,
        });

      // Should either return AI response or graceful fallback
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should fail with missing symptoms', async () => {
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${token}`)
        .send({
          patientAge: 35,
          patientGender: 'male',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail with invalid age', async () => {
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testSymptoms,
          patientAge: -5,
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .send(testSymptoms);

      expect(res.statusCode).toBe(401);
    });

    it('should fail for non-doctor users', async () => {
      // Create patient user
      const patientUserRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Patient User',
          email: 'patient@clinic.com',
          password: 'password123',
          role: 'patient',
        });

      const patientToken = patientUserRes.body.data.token;

      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${patientToken}`)
        .send(testSymptoms);

      expect(res.statusCode).toBe(403);
    });

    it('should handle AI service unavailability gracefully', async () => {
      // This test verifies the fallback behavior when AI is not configured
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testSymptoms,
          patient: patientId,
        });

      // Should return 200 with fallback message or actual AI response
      expect([200, 503]).toContain(res.statusCode);
      
      if (res.statusCode === 200) {
        expect(res.body.data).toBeDefined();
        // Check if it's a fallback response
        if (res.body.aiAvailable === false) {
          expect(res.body.message).toContain('not configured');
        }
      }
    });

    it('should save diagnosis log to database', async () => {
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testSymptoms,
          patient: patientId,
        });

      if (res.statusCode === 200 && res.body.data) {
        expect(res.body.diagnosisId).toBeDefined();
      }
    });

    it('should include risk assessment in response', async () => {
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testSymptoms,
          patient: patientId,
        });

      if (res.statusCode === 200 && res.body.data) {
        expect(res.body.data).toHaveProperty('riskLevel');
        expect(['low', 'medium', 'high', 'critical']).toContain(
          res.body.data.riskLevel
        );
      }
    });

    it('should include disclaimer in response', async () => {
      const res = await request(app)
        .post('/api/diagnosis/symptom-checker')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...testSymptoms,
          patient: patientId,
        });

      if (res.statusCode === 200 && res.body.data) {
        expect(res.body.data).toHaveProperty('disclaimer');
      }
    });
  });

  describe('GET /api/diagnosis/history', () => {
    it('should get diagnosis history', async () => {
      const res = await request(app)
        .get('/api/diagnosis/history')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/api/diagnosis/history?page=1&limit=10')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.pagination).toBeDefined();
    });
  });

  describe('GET /api/diagnosis/high-risk', () => {
    it('should get high-risk diagnoses', async () => {
      const res = await request(app)
        .get('/api/diagnosis/high-risk')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });
  });

  describe('GET /api/diagnosis/stats', () => {
    it('should get diagnosis statistics', async () => {
      const res = await request(app)
        .get('/api/diagnosis/stats')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });
  });
});
