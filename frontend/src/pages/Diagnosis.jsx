import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { diagnosisService } from '../../services/diagnosisService';
import { FiStethoscope, FiAlertTriangle, FiCheckCircle, FiLoader } from 'react-icons/fi';
import { toast } from 'react-toastify';

const Diagnosis = () => {
  const { hasProPlan } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [formData, setFormData] = useState({
    symptoms: [{ name: '', severity: 'moderate', duration: '' }],
    patientAge: '',
    patientGender: 'male',
    symptomDescription: '',
    medicalHistory: '',
  });

  const handleAddSymptom = () => {
    setFormData({
      ...formData,
      symptoms: [...formData.symptoms, { name: '', severity: 'moderate', duration: '' }],
    });
  };

  const handleRemoveSymptom = (index) => {
    setFormData({
      ...formData,
      symptoms: formData.symptoms.filter((_, i) => i !== index),
    });
  };

  const handleSymptomChange = (index, field, value) => {
    const newSymptoms = [...formData.symptoms];
    newSymptoms[index][field] = value;
    setFormData({ ...formData, symptoms: newSymptoms });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasProPlan()) {
      toast.error('AI Diagnosis requires Pro plan. Please upgrade your subscription.');
      return;
    }

    if (formData.symptoms.some((s) => !s.name)) {
      toast.error('Please enter all symptom names');
      return;
    }

    try {
      setLoading(true);
      const response = await diagnosisService.symptomChecker({
        ...formData,
        medicalHistory: formData.medicalHistory.split(',').filter((s) => s.trim()),
      });

      setResult(response.data.data);
      toast.success('AI analysis completed');
    } catch (error) {
      toast.error(error.response?.data?.message || 'AI analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">AI Diagnosis Assistant</h1>
        <p className="page-subtitle">
          AI-powered symptom analysis and diagnosis suggestions
          {!hasProPlan() && (
            <span className="text-warning-600 ml-2">
              • Requires Pro plan - <button className="underline">Upgrade now</button>
            </span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Symptom Input Form */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Patient Symptoms</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Patient Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Age</label>
                <input
                  type="number"
                  value={formData.patientAge}
                  onChange={(e) => setFormData({ ...formData, patientAge: e.target.value })}
                  className="input"
                  placeholder="e.g., 35"
                  required
                />
              </div>
              <div>
                <label className="label">Gender</label>
                <select
                  value={formData.patientGender}
                  onChange={(e) => setFormData({ ...formData, patientGender: e.target.value })}
                  className="input"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* Symptoms */}
            <div>
              <label className="label">Symptoms</label>
              <div className="space-y-2">
                {formData.symptoms.map((symptom, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={symptom.name}
                      onChange={(e) => handleSymptomChange(index, 'name', e.target.value)}
                      className="input flex-1"
                      placeholder="Symptom name"
                      required
                    />
                    <select
                      value={symptom.severity}
                      onChange={(e) => handleSymptomChange(index, 'severity', e.target.value)}
                      className="input w-32"
                    >
                      <option value="mild">Mild</option>
                      <option value="moderate">Moderate</option>
                      <option value="severe">Severe</option>
                    </select>
                    <input
                      type="text"
                      value={symptom.duration}
                      onChange={(e) => handleSymptomChange(index, 'duration', e.target.value)}
                      className="input w-32"
                      placeholder="Duration"
                    />
                    {formData.symptoms.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSymptom(index)}
                        className="p-2 text-danger-600 hover:bg-danger-50 rounded-lg"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAddSymptom}
                className="mt-2 text-sm text-primary-600 hover:text-primary-700"
              >
                + Add another symptom
              </button>
            </div>

            {/* Description */}
            <div>
              <label className="label">Additional Description</label>
              <textarea
                value={formData.symptomDescription}
                onChange={(e) => setFormData({ ...formData, symptomDescription: e.target.value })}
                className="textarea"
                placeholder="Describe the symptoms in more detail..."
                rows={3}
              />
            </div>

            {/* Medical History */}
            <div>
              <label className="label">Medical History (comma-separated)</label>
              <input
                type="text"
                value={formData.medicalHistory}
                onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
                className="input"
                placeholder="e.g., diabetes, hypertension, asthma"
              />
            </div>

            <button type="submit" disabled={loading || !hasProPlan()} className="btn-primary w-full">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <FiLoader className="animate-spin" />
                  Analyzing...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <FiStethoscope />
                  Run AI Analysis
                </span>
              )}
            </button>
          </form>
        </div>

        {/* AI Results */}
        <div className="space-y-6">
          {result ? (
            <>
              {/* Risk Level */}
              <div
                className={`card border-l-4 ${
                  result.riskLevel === 'critical' || result.riskLevel === 'high'
                    ? 'border-danger-500 bg-danger-50'
                    : result.riskLevel === 'medium'
                    ? 'border-warning-500 bg-warning-50'
                    : 'border-success-500 bg-success-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FiAlertTriangle
                    className={`w-8 h-8 ${
                      result.riskLevel === 'critical' || result.riskLevel === 'high'
                        ? 'text-danger-600'
                        : result.riskLevel === 'medium'
                        ? 'text-warning-600'
                        : 'text-success-600'
                    }`}
                  />
                  <div>
                    <h3 className="font-semibold capitalize">Risk Level: {result.riskLevel}</h3>
                    <p className="text-sm text-gray-600">
                      {result.riskFactors?.join(', ') || 'No specific risk factors identified'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Possible Conditions */}
              <div className="card">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <FiCheckCircle className="text-primary-600" />
                  Possible Conditions
                </h3>
                <div className="space-y-3">
                  {result.possibleConditions?.map((condition, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{condition.name}</span>
                        <span className="badge badge-primary">{condition.probability}%</span>
                      </div>
                      {condition.description && (
                        <p className="text-sm text-gray-600 mt-1">{condition.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Suggested Tests */}
              {result.suggestedTests?.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold mb-3">Suggested Tests</h3>
                  <ul className="space-y-2">
                    {result.suggestedTests.map((test, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span
                          className={`w-2 h-2 rounded-full mt-2 ${
                            test.priority === 'high'
                              ? 'bg-danger-500'
                              : test.priority === 'medium'
                              ? 'bg-warning-500'
                              : 'bg-gray-400'
                          }`}
                        />
                        <div>
                          <span className="font-medium">{test.testName}</span>
                          {test.reason && (
                            <p className="text-sm text-gray-600">{test.reason}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Red Flags */}
              {result.redFlags?.length > 0 && (
                <div className="card border border-danger-200 bg-danger-50">
                  <h3 className="font-semibold text-danger-800 mb-2">⚠️ Red Flags</h3>
                  <ul className="space-y-1">
                    {result.redFlags.map((flag, index) => (
                      <li key={index} className="text-sm text-danger-700">
                        • {flag}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Disclaimer */}
              <div className="card bg-gray-50">
                <p className="text-xs text-gray-500">
                  <strong>Disclaimer:</strong> {result.disclaimer || 'This AI analysis is for decision support only and should not replace professional medical judgment.'}
                </p>
              </div>
            </>
          ) : (
            <div className="card text-center py-12">
              <FiStethoscope className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900">No Analysis Yet</h3>
              <p className="text-gray-500 mt-1">
                Enter patient symptoms and run AI analysis to see results
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Diagnosis;
