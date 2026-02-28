import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import Diagnosis from '../pages/Diagnosis';

// Mock diagnosis service
jest.mock('../services/diagnosisService', () => ({
  diagnosisService: {
    symptomChecker: jest.fn().mockResolvedValue({
      data: {
        data: {
          possibleConditions: [
            {
              name: 'Viral Fever',
              probability: 75,
              description: 'Common viral infection',
            },
          ],
          suggestedTests: [
            {
              testName: 'Complete Blood Count',
              reason: 'Check for infection',
              priority: 'high',
            },
          ],
          recommendations: ['Rest', 'Hydration'],
          warnings: ['Monitor temperature'],
          redFlags: [],
          riskLevel: 'medium',
          riskFactors: ['Fever'],
          disclaimer: 'AI analysis is for decision support only.',
        },
      },
    }),
  },
}));

// Mock auth context
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    hasProPlan: () => true,
  }),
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

describe('Diagnosis Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders AI diagnosis page', () => {
    renderWithProviders(<Diagnosis />);

    expect(screen.getByText(/AI Diagnosis Assistant/i)).toBeInTheDocument();
    expect(screen.getByText(/AI-powered symptom analysis/i)).toBeInTheDocument();
  });

  it('displays patient information form', () => {
    renderWithProviders(<Diagnosis />);

    expect(screen.getByLabelText(/Age/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Gender/i)).toBeInTheDocument();
  });

  it('has symptoms input section', () => {
    renderWithProviders(<Diagnosis />);

    expect(screen.getByText(/Symptoms/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Symptom name/i)).toBeInTheDocument();
  });

  it('allows adding multiple symptoms', async () => {
    renderWithProviders(<Diagnosis />);

    const addSymptomButton = screen.getByRole('button', { name: /\+ Add another symptom/i });
    
    expect(addSymptomButton).toBeInTheDocument();
    
    fireEvent.click(addSymptomButton);

    await waitFor(() => {
      const symptomInputs = screen.getAllByPlaceholderText(/Symptom name/i);
      expect(symptomInputs.length).toBe(2);
    });
  });

  it('has run AI analysis button', () => {
    renderWithProviders(<Diagnosis />);

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    expect(analyzeButton).toBeInTheDocument();
  });

  it('validates required fields before submission', async () => {
    const { diagnosisService } = jest.requireMock('../services/diagnosisService');
    
    renderWithProviders(<Diagnosis />);

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    fireEvent.click(analyzeButton);

    // Should show error for missing symptoms
    await waitFor(() => {
      expect(diagnosisService.symptomChecker).not.toHaveBeenCalled();
    });
  });

  it('calls AI symptom checker on valid form submission', async () => {
    const { diagnosisService } = jest.requireMock('../services/diagnosisService');
    
    renderWithProviders(<Diagnosis />);

    // Fill in required fields
    const ageInput = screen.getByLabelText(/Age/i);
    const symptomInput = screen.getByPlaceholderText(/Symptom name/i);
    const severitySelect = screen.getByRole('combobox');

    fireEvent.change(ageInput, { target: { value: '35' } });
    fireEvent.change(symptomInput, { target: { value: 'fever' } });

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    fireEvent.click(analyzeButton);

    await waitFor(() => {
      expect(diagnosisService.symptomChecker).toHaveBeenCalled();
    });
  });

  it('displays AI analysis results', async () => {
    renderWithProviders(<Diagnosis />);

    // Fill form and submit
    const ageInput = screen.getByLabelText(/Age/i);
    const symptomInput = screen.getByPlaceholderText(/Symptom name/i);

    fireEvent.change(ageInput, { target: { value: '35' } });
    fireEvent.change(symptomInput, { target: { value: 'fever' } });

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    fireEvent.click(analyzeButton);

    await waitFor(() => {
      expect(screen.getByText(/Possible Conditions/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Viral Fever/i)).toBeInTheDocument();
    expect(screen.getByText(/75%/i)).toBeInTheDocument();
  });

  it('shows risk level indicator', async () => {
    renderWithProviders(<Diagnosis />);

    const ageInput = screen.getByLabelText(/Age/i);
    const symptomInput = screen.getByPlaceholderText(/Symptom name/i);

    fireEvent.change(ageInput, { target: { value: '35' } });
    fireEvent.change(symptomInput, { target: { value: 'fever' } });

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    fireEvent.click(analyzeButton);

    await waitFor(() => {
      expect(screen.getByText(/Risk Level: medium/i)).toBeInTheDocument();
    });
  });

  it('displays suggested tests', async () => {
    renderWithProviders(<Diagnosis />);

    const ageInput = screen.getByLabelText(/Age/i);
    const symptomInput = screen.getByPlaceholderText(/Symptom name/i);

    fireEvent.change(ageInput, { target: { value: '35' } });
    fireEvent.change(symptomInput, { target: { value: 'fever' } });

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    fireEvent.click(analyzeButton);

    await waitFor(() => {
      expect(screen.getByText(/Suggested Tests/i)).toBeInTheDocument();
      expect(screen.getByText(/Complete Blood Count/i)).toBeInTheDocument();
    });
  });

  it('shows disclaimer', async () => {
    renderWithProviders(<Diagnosis />);

    const ageInput = screen.getByLabelText(/Age/i);
    const symptomInput = screen.getByPlaceholderText(/Symptom name/i);

    fireEvent.change(ageInput, { target: { value: '35' } });
    fireEvent.change(symptomInput, { target: { value: 'fever' } });

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    fireEvent.click(analyzeButton);

    await waitFor(() => {
      expect(screen.getByText(/disclaimer/i)).toBeInTheDocument();
    });
  });

  it('handles AI service unavailability gracefully', async () => {
    const { diagnosisService } = jest.requireMock('../services/diagnosisService');
    diagnosisService.symptomChecker.mockRejectedValueOnce({
      response: { data: { message: 'AI service unavailable' } },
    });

    renderWithProviders(<Diagnosis />);

    const ageInput = screen.getByLabelText(/Age/i);
    const symptomInput = screen.getByPlaceholderText(/Symptom name/i);

    fireEvent.change(ageInput, { target: { value: '35' } });
    fireEvent.change(symptomInput, { target: { value: 'fever' } });

    const analyzeButton = screen.getByRole('button', { name: /Run AI Analysis/i });
    fireEvent.click(analyzeButton);

    await waitFor(() => {
      expect(diagnosisService.symptomChecker).toHaveBeenCalled();
    });
  });
});
