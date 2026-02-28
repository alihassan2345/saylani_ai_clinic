import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import Patients from '../pages/Patients';

// Mock patient service
jest.mock('../services/patientService', () => ({
  patientService: {
    getPatients: jest.fn().mockResolvedValue({
      data: {
        data: {
          patients: [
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
              bloodGroup: 'A+',
            },
          ],
          pagination: {
            page: 1,
            total: 2,
            pages: 1,
          },
        },
      },
    }),
    createPatient: jest.fn().mockResolvedValue({ data: { success: true } }),
    updatePatient: jest.fn().mockResolvedValue({ data: { success: true } }),
    deletePatient: jest.fn().mockResolvedValue({ data: { success: true } }),
  },
}));

// Mock toast
jest.mock('react-toastify', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Patients Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders patients page correctly', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      expect(screen.getByText(/Patients/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Manage patient records/i)).toBeInTheDocument();
    expect(screen.getByText(/Add Patient/i)).toBeInTheDocument();
  });

  it('displays search functionality', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search by name, phone, or email/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Search/i })).toBeInTheDocument();
  });

  it('renders patient list with data', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
      expect(screen.getByText(/Jane Smith/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/35 yrs/i)).toBeInTheDocument();
    expect(screen.getByText(/28 yrs/i)).toBeInTheDocument();
    expect(screen.getByText(/O\+/i)).toBeInTheDocument();
    expect(screen.getByText(/A\+/i)).toBeInTheDocument();
  });

  it('displays action buttons for each patient', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
    });

    const viewButtons = screen.getAllByRole('button', { name: /View/i });
    const editButtons = screen.getAllByRole('button', { name: /Edit/i });
    const deleteButtons = screen.getAllByRole('button', { name: /Delete/i });

    expect(viewButtons.length).toBeGreaterThan(0);
    expect(editButtons.length).toBeGreaterThan(0);
    expect(deleteButtons.length).toBeGreaterThan(0);
  });

  it('opens add patient modal when clicking Add Patient button', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      expect(screen.getByText(/Add Patient/i)).toBeInTheDocument();
    });

    const addButton = screen.getByRole('button', { name: /Add Patient/i });
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText(/Register New Patient/i)).toBeInTheDocument();
    });
  });

  it('displays filter dropdowns for gender and blood group', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      expect(screen.getByText(/All Genders/i)).toBeInTheDocument();
      expect(screen.getByText(/All Blood Groups/i)).toBeInTheDocument();
    });
  });

  it('shows loading state initially', () => {
    renderWithProviders(<Patients />);

    // Loading spinner should be present initially
    const spinners = screen.getAllByRole('status'); // Loading spinners have role="status"
    expect(spinners.length).toBeGreaterThan(0);
  });

  it('handles empty patient list', async () => {
    const { patientService } = jest.requireMock('../services/patientService');
    patientService.getPatients.mockResolvedValueOnce({
      data: {
        data: {
          patients: [],
          pagination: { page: 1, total: 0, pages: 0 },
        },
      },
    });

    renderWithProviders(<Patients />);

    await waitFor(() => {
      expect(screen.getByText(/No patients found/i)).toBeInTheDocument();
    });
  });
});

describe('Patient Form Modal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders patient registration form', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      const addButton = screen.getByRole('button', { name: /Add Patient/i });
      fireEvent.click(addButton);
    });

    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Age/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Gender/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Phone/i)).toBeInTheDocument();
    });
  });

  it('validates required fields on submit', async () => {
    renderWithProviders(<Patients />);

    await waitFor(() => {
      const addButton = screen.getByRole('button', { name: /Add Patient/i });
      fireEvent.click(addButton);
    });

    await waitFor(() => {
      const submitButton = screen.getByRole('button', { name: /Register Patient/i });
      fireEvent.click(submitButton);
    });

    // Form should still be open due to validation
    await waitFor(() => {
      expect(screen.getByText(/Register New Patient/i)).toBeInTheDocument();
    });
  });
});
