# API Documentation

## Base URL
```
Development: http://localhost:5000/api
Production: https://your-api-url.com/api
```

## Authentication
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your_token>
```

---

## Authentication Endpoints

### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "patient",
  "phone": "+1234567890"
}
```

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

Response:
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "jwt_token_here",
    "refreshToken": "refresh_token_here"
  }
}
```

### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Update Profile
```http
PUT /api/auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "John Doe Updated",
  "phone": "+1234567890",
  "bio": "Patient bio"
}
```

---

## Patient Endpoints

### Get All Patients
```http
GET /api/patients?page=1&limit=10&search=john
Authorization: Bearer <token>
```

### Get Single Patient
```http
GET /api/patients/:id
Authorization: Bearer <token>
```

### Create Patient
```http
POST /api/patients
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Jane Smith",
  "age": 35,
  "gender": "female",
  "phone": "+1234567890",
  "email": "jane@example.com",
  "bloodGroup": "O+",
  "address": {
    "street": "123 Main St",
    "city": "Karachi",
    "state": "Sindh",
    "country": "Pakistan"
  },
  "emergencyContact": {
    "name": "John Smith",
    "relationship": "Spouse",
    "phone": "+1234567891"
  }
}
```

### Update Patient
```http
PUT /api/patients/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Jane Smith Updated",
  "phone": "+1234567899"
}
```

### Delete Patient
```http
DELETE /api/patients/:id
Authorization: Bearer <token>
```

### Get Medical History
```http
GET /api/patients/:id/medical-history
Authorization: Bearer <token>
```

### Add Medical History Entry
```http
POST /api/patients/:id/medical-history
Authorization: Bearer <token>
Content-Type: application/json

{
  "condition": "Diabetes Type 2",
  "diagnosedDate": "2023-01-15",
  "status": "active",
  "notes": "Well controlled with medication"
}
```

---

## Appointment Endpoints

### Get All Appointments
```http
GET /api/appointments?page=1&status=pending&dateFrom=2024-01-01
Authorization: Bearer <token>
```

### Get Single Appointment
```http
GET /api/appointments/:id
Authorization: Bearer <token>
```

### Create Appointment
```http
POST /api/appointments
Authorization: Bearer <token>
Content-Type: application/json

{
  "patient": "patient_id_here",
  "doctor": "doctor_id_here",
  "appointmentDate": "2024-03-15",
  "appointmentTime": "10:00",
  "duration": 30,
  "appointmentType": "consultation",
  "reason": "Regular checkup",
  "symptoms": ["fever", "headache"]
}
```

### Update Appointment
```http
PUT /api/appointments/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "confirmed",
  "doctorNotes": "Patient recovering well"
}
```

### Cancel Appointment
```http
DELETE /api/appointments/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "cancellationReason": "Patient requested cancellation"
}
```

### Complete Appointment
```http
POST /api/appointments/:id/complete
Authorization: Bearer <token>
Content-Type: application/json

{
  "diagnosis": "Viral fever",
  "treatment": "Rest and hydration",
  "followUpRequired": true,
  "followUpDate": "2024-03-22"
}
```

### Get Doctor Schedule
```http
GET /api/appointments/schedule/:doctorId?date=2024-03-15
Authorization: Bearer <token>
```

---

## Prescription Endpoints

### Get All Prescriptions
```http
GET /api/prescriptions?page=1&status=active
Authorization: Bearer <token>
```

### Get Single Prescription
```http
GET /api/prescriptions/:id
Authorization: Bearer <token>
```

### Create Prescription
```http
POST /api/prescriptions
Authorization: Bearer <token>
Content-Type: application/json

{
  "patient": "patient_id_here",
  "appointment": "appointment_id_here",
  "medicines": [
    {
      "name": "Paracetamol 500mg",
      "dosage": "500mg",
      "frequency": "three times daily",
      "duration": "5 days",
      "instructions": "After meals"
    }
  ],
  "generalInstructions": "Take rest and drink plenty of water",
  "followUpRequired": true,
  "followUpDate": "2024-03-22"
}
```

### Update Prescription
```http
PUT /api/prescriptions/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "completed",
  "generalInstructions": "Updated instructions"
}
```

### Delete Prescription
```http
DELETE /api/prescriptions/:id
Authorization: Bearer <token>
```

### Download Prescription PDF
```http
GET /api/prescriptions/:id/pdf
Authorization: Bearer <token>
```

---

## AI Diagnosis Endpoints

### AI Symptom Checker
```http
POST /api/diagnosis/symptom-checker
Authorization: Bearer <token>
Content-Type: application/json

{
  "symptoms": [
    { "name": "fever", "severity": "moderate", "duration": "3 days" },
    { "name": "headache", "severity": "mild", "duration": "2 days" }
  ],
  "patientAge": 35,
  "patientGender": "male",
  "symptomDescription": "Patient has been experiencing fever since 3 days",
  "medicalHistory": ["diabetes", "hypertension"],
  "vitalSigns": {
    "temperature": { "value": 101, "unit": "F" },
    "bloodPressure": { "systolic": 140, "diastolic": 90 },
    "heartRate": 85
  }
}

Response:
{
  "success": true,
  "data": {
    "possibleConditions": [
      {
        "name": "Viral Fever",
        "probability": 75,
        "description": "Common viral infection",
        "icdCode": "A99.9"
      }
    ],
    "suggestedTests": [
      {
        "testName": "Complete Blood Count",
        "reason": "Check for infection markers",
        "priority": "high"
      }
    ],
    "recommendations": ["Rest", "Hydration", "Antipyretics"],
    "warnings": ["Monitor temperature"],
    "redFlags": [],
    "riskLevel": "medium",
    "riskFactors": ["Diabetes history"],
    "disclaimer": "This AI analysis is for decision support only..."
  }
}
```

### Get Diagnosis History
```http
GET /api/diagnosis/history?patient=:id&riskLevel=high
Authorization: Bearer <token>
```

### Get High-Risk Diagnoses
```http
GET /api/diagnosis/high-risk
Authorization: Bearer <token>
```

### Update Diagnosis Review
```http
PUT /api/diagnosis/:id/review
Authorization: Bearer <token>
Content-Type: application/json

{
  "agreesWithAI": true,
  "doctorNotes": "AI assessment accurate",
  "finalDiagnosis": "Viral Fever"
}
```

---

## Analytics Endpoints

### Get Dashboard Analytics
```http
GET /api/analytics/dashboard?period=30
Authorization: Bearer <token>
```

### Get Trends Data
```http
GET /api/analytics/trends?type=appointments&period=30
Authorization: Bearer <token>

Types: appointments, patients, prescriptions, revenue
```

### Get Disease Statistics
```http
GET /api/analytics/diseases?period=90
Authorization: Bearer <token>
```

### Get Demographics
```http
GET /api/analytics/demographics
Authorization: Bearer <token>
```

### Get Doctor Performance (Admin Only)
```http
GET /api/analytics/doctor-performance?period=30
Authorization: Bearer <token>
```

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "path": "email", "msg": "Invalid email format" }
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Unauthorized",
  "error": "No token provided"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Forbidden",
  "error": "User role 'patient' is not authorized"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Not Found",
  "error": "Patient not found"
}
```

### 500 Server Error
```json
{
  "success": false,
  "message": "Internal Server Error",
  "error": "Error message here"
}
```

---

## Rate Limiting

- General API: 100 requests per 15 minutes
- Auth endpoints: 10 requests per 15 minutes

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1647360000
```
