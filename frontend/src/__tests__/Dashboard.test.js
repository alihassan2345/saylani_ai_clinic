import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import Dashboard from '../pages/Dashboard';
import AdminDashboard from '../pages/dashboard/AdminDashboard';
import DoctorDashboard from '../pages/dashboard/DoctorDashboard';
import ReceptionistDashboard from '../pages/dashboard/ReceptionistDashboard';
import PatientDashboard from '../pages/dashboard/PatientDashboard';

// Mock AuthContext
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { role: 'doctor', name: 'Test User' },
    hasRole: (roles) => {
      if (Array.isArray(roles)) return roles.includes('doctor');
      return roles === 'doctor';
    },
    loading: false,
  }),
}));

// Mock dashboard service
jest.mock('../services/dashboardService', () => ({
  dashboardService: {
    getDashboardData: jest.fn().mockResolvedValue({
      data: {
        data: {
          today: { appointments: [], count: 0 },
          overview: {
            totalAppointments: 10,
            completedAppointments: 8,
            pendingAppointments: 2,
            totalPrescriptions: 5,
            totalDiagnoses: 3,
          },
          highRiskDiagnoses: [],
          recentPatients: [],
          trends: { weekly: [] },
          quickStats: {
            completionRate: 80,
            avgPatientsPerDay: 3.5,
            prescriptionRate: 0.5,
          },
        },
      },
    }),
  },
}));

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Dashboard Components', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('DoctorDashboard', () => {
    it('renders doctor dashboard with stats', async () => {
      renderWithProviders(<DoctorDashboard data={{}} refreshData={jest.fn()} />);

      expect(screen.getByText(/Today's Appointments/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Patients/i)).toBeInTheDocument();
      expect(screen.getByText(/Prescriptions/i)).toBeInTheDocument();
      expect(screen.getByText(/AI Diagnoses/i)).toBeInTheDocument();
    });

    it('displays today schedule section', () => {
      renderWithProviders(
        <DoctorDashboard
          data={{
            today: { appointments: [], count: 0 },
            overview: {},
            highRiskDiagnoses: [],
            recentPatients: [],
            trends: { weekly: [] },
          }}
          refreshData={jest.fn()}
        />
      );

      expect(screen.getByText(/Today's Schedule/i)).toBeInTheDocument();
    });

    it('shows AI Diagnosis button', () => {
      renderWithProviders(<DoctorDashboard data={{}} refreshData={jest.fn()} />);

      const aiButton = screen.getByRole('button', { name: /AI Diagnosis/i });
      expect(aiButton).toBeInTheDocument();
    });

    it('displays high risk cases section', () => {
      renderWithProviders(
        <DoctorDashboard
          data={{
            highRiskDiagnoses: [
              {
                _id: '1',
                patient: { name: 'Test Patient' },
                riskLevel: 'high',
                createdAt: new Date().toISOString(),
              },
            ],
          }}
          refreshData={jest.fn()}
        />
      );

      expect(screen.getByText(/High Risk Cases/i)).toBeInTheDocument();
    });
  });

  describe('AdminDashboard', () => {
    it('renders admin dashboard with user management', () => {
      const mockData = {
        overview: {
          totalUsers: 50,
          totalDoctors: 10,
          totalPatients: 200,
          totalRevenue: 15000,
        },
        subscriptions: {
          distribution: { free: 30, pro: 20 },
        },
        usage: {
          totalPrescriptions: 100,
          totalDiagnoses: 50,
        },
        trends: {
          monthly: [],
        },
        quickStats: {
          growthRate: 12,
          occupancyRate: 85,
        },
      };

      renderWithProviders(<AdminDashboard data={mockData} refreshData={jest.fn()} />);

      expect(screen.getByText(/Total Users/i)).toBeInTheDocument();
      expect(screen.getByText(/Doctors/i)).toBeInTheDocument();
      expect(screen.getByText(/Patients/i)).toBeInTheDocument();
      expect(screen.getByText(/Revenue/i)).toBeInTheDocument();
    });

    it('displays manage users button', () => {
      renderWithProviders(<AdminDashboard data={{}} refreshData={jest.fn()} />);

      const manageButton = screen.getByRole('button', { name: /Manage Users/i });
      expect(manageButton).toBeInTheDocument();
    });

    it('shows subscription distribution section', () => {
      renderWithProviders(
        <AdminDashboard
          data={{
            subscriptions: {
              distribution: { free: 30, pro: 20 },
            },
          }}
          refreshData={jest.fn()}
        />
      );

      expect(screen.getByText(/Subscription Distribution/i)).toBeInTheDocument();
    });
  });

  describe('ReceptionistDashboard', () => {
    it('renders receptionist dashboard with registration options', () => {
      const mockData = {
        today: { appointments: [], count: 0 },
        overview: {
          totalPatients: 200,
          totalDoctors: 10,
          pendingAppointments: 5,
        },
        recentPatients: [],
        doctors: [],
      };

      renderWithProviders(
        <ReceptionistDashboard data={mockData} refreshData={jest.fn()} />
      );

      expect(screen.getByText(/Register Patient/i)).toBeInTheDocument();
      expect(screen.getByText(/Book Appointment/i)).toBeInTheDocument();
    });

    it('displays quick search bar', () => {
      renderWithProviders(
        <ReceptionistDashboard data={{}} refreshData={jest.fn()} />
      );

      const searchInput = screen.getByPlaceholderText(/Quick search/i);
      expect(searchInput).toBeInTheDocument();
    });

    it('shows today appointments section', () => {
      renderWithProviders(
        <ReceptionistDashboard
          data={{
            today: { appointments: [], count: 0 },
          }}
          refreshData={jest.fn()}
        />
      );

      expect(screen.getByText(/Today's Appointments/i)).toBeInTheDocument();
    });
  });

  describe('PatientDashboard', () => {
    it('renders patient dashboard with medical records', () => {
      const mockData = {
        hasProfile: true,
        patient: { name: 'John Doe', age: 35, gender: 'male', bloodGroup: 'O+' },
        upcoming: { appointments: [], count: 0 },
        prescriptions: { active: [], total: 0 },
        history: { totalAppointments: 5, completedAppointments: 5, recentVisits: [] },
        medicalSummary: {
          conditions: 2,
          allergies: 1,
          chronicConditions: 1,
          currentMedications: 3,
        },
      };

      renderWithProviders(
        <PatientDashboard data={mockData} refreshData={jest.fn()} />
      );

      expect(screen.getByText(/Welcome, John Doe/i)).toBeInTheDocument();
      expect(screen.getByText(/Upcoming Appointments/i)).toBeInTheDocument();
      expect(screen.getByText(/Active Prescriptions/i)).toBeInTheDocument();
    });

    it('shows no profile message when patient not registered', () => {
      renderWithProviders(
        <PatientDashboard
          data={{ hasProfile: false, message: 'No patient profile found' }}
          refreshData={jest.fn()}
        />
      );

      expect(screen.getByText(/No Patient Profile Found/i)).toBeInTheDocument();
    });

    it('displays medical summary statistics', () => {
      renderWithProviders(
        <PatientDashboard
          data={{
            hasProfile: true,
            medicalSummary: {
              conditions: 2,
              allergies: 1,
              chronicConditions: 1,
              currentMedications: 3,
            },
          }}
          refreshData={jest.fn()}
        />
      );

      expect(screen.getByText(/Medical Summary/i)).toBeInTheDocument();
    });
  });
});
