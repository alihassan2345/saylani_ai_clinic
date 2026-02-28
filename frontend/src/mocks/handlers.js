import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

const API_URL = 'http://localhost:5000/api';

// Mock data
const mockUser = {
  _id: 'test-user-id',
  name: 'Test User',
  email: 'test@clinic.com',
  role: 'doctor',
  subscriptionPlan: 'pro',
  isActive: true,
};

const mockPatients = [
  {
    _id: 'patient-1',
    name: 'John Doe',
    age: 35,
    gender: 'male',
    phone: '+1234567890',
    email: 'john@example.com',
    bloodGroup: 'O+',
  },
  {
    _id: 'patient-2',
    name: 'Jane Smith',
    age: 28,
    gender: 'female',
    phone: '+0987654321',
    email: 'jane@example.com',
    bloodGroup: 'A+',
  },
];

const mockAppointments = [
  {
    _id: 'apt-1',
    patient: { _id: 'patient-1', name: 'John Doe' },
    doctor: { _id: 'test-user-id', name: 'Test User' },
    appointmentDate: '2024-03-15',
    appointmentTime: '10:00',
    status: 'confirmed',
    appointmentType: 'consultation',
    reason: 'Regular checkup',
  },
];

const mockPrescriptions = [
  {
    _id: 'rx-1',
    prescriptionNumber: 'RX-20240315-0001',
    patient: { _id: 'patient-1', name: 'John Doe' },
    doctor: { _id: 'test-user-id', name: 'Test User' },
    medicines: [
      { name: 'Paracetamol', dosage: '500mg', frequency: 'twice daily', duration: '5 days' },
    ],
    status: 'active',
    prescriptionDate: '2024-03-15',
  },
];

// API handlers
export const handlers = [
  // Auth endpoints
  http.post(`${API_URL}/auth/login`, async ({ request }) => {
    const { email, password } = await request.json();
    
    if (email === 'test@clinic.com' && password === 'password123') {
      return HttpResponse.json({
        success: true,
        data: {
          user: mockUser,
          token: 'mock-jwt-token',
        },
      });
    }
    
    return HttpResponse.json(
      { success: false, message: 'Invalid credentials' },
      { status: 401 }
    );
  }),

  http.post(`${API_URL}/auth/register`, async ({ request }) => {
    const { name, email, password } = await request.json();
    
    if (!name || !email || !password) {
      return HttpResponse.json(
        { success: false, message: 'All fields are required' },
        { status: 400 }
      );
    }
    
    return HttpResponse.json({
      success: true,
      data: {
        user: { ...mockUser, name, email },
        token: 'mock-jwt-token',
      },
      { status: 201 }
    });
  }),

  http.get(`${API_URL}/auth/me`, () => {
    return HttpResponse.json({
      success: true,
      data: mockUser,
    });
  }),

  // Patient endpoints
  http.get(`${API_URL}/patients`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        patients: mockPatients,
        pagination: {
          page: 1,
          limit: 10,
          total: mockPatients.length,
          pages: 1,
        },
      },
    });
  }),

  http.get(`${API_URL}/patients/:id`, ({ params }) => {
    const patient = mockPatients.find((p) => p._id === params.id);
    
    if (patient) {
      return HttpResponse.json({
        success: true,
        data: patient,
      });
    }
    
    return HttpResponse.json(
      { success: false, message: 'Patient not found' },
      { status: 404 }
    );
  }),

  http.post(`${API_URL}/patients`, async ({ request }) => {
    const patientData = await request.json();
    
    if (!patientData.name || !patientData.age || !patientData.phone) {
      return HttpResponse.json(
        { success: false, message: 'Name, age, and phone are required' },
        { status: 400 }
      );
    }
    
    return HttpResponse.json({
      success: true,
      data: {
        _id: 'new-patient-id',
        ...patientData,
      },
    }, { status: 201 });
  }),

  http.put(`${API_URL}/patients/:id`, ({ params }) => {
    return HttpResponse.json({
      success: true,
      data: {
        _id: params.id,
        ...mockPatients[0],
        updatedAt: new Date().toISOString(),
      },
    });
  }),

  http.delete(`${API_URL}/patients/:id`, () => {
    return HttpResponse.json({
      success: true,
      message: 'Patient deleted successfully',
    });
  }),

  // Appointment endpoints
  http.get(`${API_URL}/appointments`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        appointments: mockAppointments,
        pagination: {
          page: 1,
          limit: 10,
          total: mockAppointments.length,
          pages: 1,
        },
      },
    });
  }),

  http.post(`${API_URL}/appointments`, async ({ request }) => {
    const appointmentData = await request.json();
    
    if (!appointmentData.patient || !appointmentData.doctor) {
      return HttpResponse.json(
        { success: false, message: 'Patient and doctor are required' },
        { status: 400 }
      );
    }
    
    return HttpResponse.json({
      success: true,
      data: {
        _id: 'new-appointment-id',
        ...appointmentData,
      },
    }, { status: 201 });
  }),

  http.delete(`${API_URL}/appointments/:id`, () => {
    return HttpResponse.json({
      success: true,
      message: 'Appointment cancelled successfully',
    });
  }),

  // Prescription endpoints
  http.get(`${API_URL}/prescriptions`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        prescriptions: mockPrescriptions,
        pagination: {
          page: 1,
          limit: 10,
          total: mockPrescriptions.length,
          pages: 1,
        },
      },
    });
  }),

  http.post(`${API_URL}/prescriptions`, async ({ request }) => {
    const prescriptionData = await request.json();
    
    if (!prescriptionData.patient || !prescriptionData.medicines) {
      return HttpResponse.json(
        { success: false, message: 'Patient and medicines are required' },
        { status: 400 }
      );
    }
    
    return HttpResponse.json({
      success: true,
      data: {
        _id: 'new-prescription-id',
        ...prescriptionData,
      },
    }, { status: 201 });
  }),

  // AI Diagnosis endpoint
  http.post(`${API_URL}/diagnosis/symptom-checker`, async ({ request }) => {
    const { symptoms, patientAge } = await request.json();
    
    if (!symptoms || symptoms.length === 0) {
      return HttpResponse.json(
        { success: false, message: 'At least one symptom is required' },
        { status: 400 }
      );
    }
    
    // Simulate AI response
    return HttpResponse.json({
      success: true,
      data: {
        possibleConditions: [
          {
            name: 'Viral Fever',
            probability: 75,
            description: 'Common viral infection causing fever',
            icdCode: 'A99.9',
          },
        ],
        suggestedTests: [
          {
            testName: 'Complete Blood Count',
            reason: 'Check for infection markers',
            priority: 'high',
          },
        ],
        recommendations: ['Rest', 'Hydration', 'Antipyretics'],
        warnings: ['Monitor temperature'],
        redFlags: [],
        riskLevel: 'medium',
        riskFactors: ['Fever above 101°F'],
        disclaimer: 'This AI analysis is for decision support only.',
      },
    });
  }),

  // Dashboard endpoint
  http.get(`${API_URL}/dashboard/:role`, ({ params }) => {
    const roleData = {
      admin: {
        overview: {
          totalUsers: 50,
          totalDoctors: 10,
          totalPatients: 200,
          totalRevenue: 15000,
        },
      },
      doctor: {
        today: {
          appointments: mockAppointments,
          count: 1,
        },
        overview: {
          totalAppointments: 25,
          completedAppointments: 20,
          pendingAppointments: 3,
        },
      },
      receptionist: {
        today: {
          appointments: mockAppointments,
          count: 1,
        },
        overview: {
          totalPatients: 200,
          totalDoctors: 10,
        },
      },
      patient: {
        hasProfile: true,
        upcoming: {
          appointments: mockAppointments,
          count: 1,
        },
      },
    };

    return HttpResponse.json({
      success: true,
      data: roleData[params.role] || {},
    });
  }),
];

export const server = setupServer(...handlers);
