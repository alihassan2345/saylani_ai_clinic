import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { prescriptionService } from '../../services/prescriptionService';
import { patientService } from '../../services/patientService';
import {
  FiPlus,
  FiTrash2,
  FiSave,
  FiX,
  FiFileText,
  FiDownload,
  FiAlertTriangle,
} from 'react-icons/fi';
import { toast } from 'react-toastify';

const MEDICINE_FREQUENCIES = [
  'once daily',
  'twice daily',
  'three times daily',
  'four times daily',
  'every 4 hours',
  'every 6 hours',
  'every 8 hours',
  'every 12 hours',
  'as needed',
  'at bedtime',
  'before meals',
  'after meals',
  'with meals',
  'on empty stomach',
];

const PrescriptionForm = ({ onClose, onSuccess, initialData = null }) => {
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [formData, setFormData] = useState(
    initialData || {
      patient: '',
      appointment: '',
      medicines: [
        {
          name: '',
          genericName: '',
          dosage: '',
          frequency: 'twice daily',
          duration: '',
          durationDays: '',
          quantity: '',
          instructions: '',
          refills: 0,
        },
      ],
      generalInstructions: '',
      lifestyleRecommendations: [''],
      dietaryAdvice: '',
      warnings: [''],
      testsRecommended: [{ testName: '', reason: '', urgency: 'routine' }],
      followUpRequired: false,
      followUpDate: '',
      followUpReason: '',
    }
  );

  useEffect(() => {
    if (!initialData) {
      fetchPatients();
    }
  }, []);

  const fetchPatients = async () => {
    try {
      setSearchLoading(true);
      const response = await patientService.getPatients({ limit: 100 });
      setPatients(response.data.data.patients);
    } catch (error) {
      console.error('Failed to fetch patients:', error);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleAddMedicine = () => {
    setFormData({
      ...formData,
      medicines: [
        ...formData.medicines,
        {
          name: '',
          genericName: '',
          dosage: '',
          frequency: 'twice daily',
          duration: '',
          durationDays: '',
          quantity: '',
          instructions: '',
          refills: 0,
        },
      ],
    });
  };

  const handleRemoveMedicine = (index) => {
    if (formData.medicines.length > 1) {
      setFormData({
        ...formData,
        medicines: formData.medicines.filter((_, i) => i !== index),
      });
    }
  };

  const handleMedicineChange = (index, field, value) => {
    const newMedicines = [...formData.medicines];
    newMedicines[index][field] = value;
    setFormData({ ...formData, medicines: newMedicines });
  };

  const handleAddLifestyleRecommendation = () => {
    setFormData({
      ...formData,
      lifestyleRecommendations: [...formData.lifestyleRecommendations, ''],
    });
  };

  const handleLifestyleRecommendationChange = (index, value) => {
    const newRecommendations = [...formData.lifestyleRecommendations];
    newRecommendations[index] = value;
    setFormData({ ...formData, lifestyleRecommendations: newRecommendations });
  };

  const handleRemoveLifestyleRecommendation = (index) => {
    if (formData.lifestyleRecommendations.length > 1) {
      setFormData({
        ...formData,
        lifestyleRecommendations: formData.lifestyleRecommendations.filter((_, i) => i !== index),
      });
    }
  };

  const handleAddTest = () => {
    setFormData({
      ...formData,
      testsRecommended: [...formData.testsRecommended, { testName: '', reason: '', urgency: 'routine' }],
    });
  };

  const handleTestChange = (index, field, value) => {
    const newTests = [...formData.testsRecommended];
    newTests[index][field] = value;
    setFormData({ ...formData, testsRecommended: newTests });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate at least one medicine
    if (formData.medicines.some((m) => !m.name || !m.dosage || !m.frequency || !m.duration)) {
      toast.error('Please fill all required medicine fields (name, dosage, frequency, duration)');
      return;
    }

    // Clean up empty lifestyle recommendations and warnings
    const cleanedData = {
      ...formData,
      lifestyleRecommendations: formData.lifestyleRecommendations.filter((r) => r.trim()),
      warnings: formData.warnings.filter((w) => w.trim()),
      testsRecommended: formData.testsRecommended.filter((t) => t.testName.trim()),
    };

    try {
      setLoading(true);
      if (initialData) {
        await prescriptionService.updatePrescription(initialData._id, cleanedData);
        toast.success('Prescription updated successfully');
      } else {
        await prescriptionService.createPrescription(cleanedData);
        toast.success('Prescription created successfully');
      }
      if (onSuccess) onSuccess();
      if (onClose) onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save prescription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-6 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-semibold">
            {initialData ? 'Edit Prescription' : 'New Prescription'}
          </h2>
          {onClose && (
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <FiX className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Patient Selection */}
          {!initialData && (
            <div>
              <label className="label">Patient *</label>
              <select
                value={formData.patient}
                onChange={(e) => setFormData({ ...formData, patient: e.target.value })}
                className="input"
                required
              >
                <option value="">Select Patient...</option>
                {patients.map((patient) => (
                  <option key={patient._id} value={patient._id}>
                    {patient.name} ({patient.age}y, {patient.gender}) - {patient.phone}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Medicines Section */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Medications</h3>
              <button
                type="button"
                onClick={handleAddMedicine}
                className="btn-secondary text-sm"
              >
                <FiPlus className="w-4 h-4 mr-2" />
                Add Medicine
              </button>
            </div>

            <div className="space-y-4">
              {formData.medicines.map((medicine, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium text-gray-700">Medicine {index + 1}</h4>
                    {formData.medicines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMedicine(index)}
                        className="p-1 hover:bg-danger-50 rounded"
                      >
                        <FiTrash2 className="w-4 h-4 text-danger-600" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="label">Medicine Name *</label>
                      <input
                        type="text"
                        value={medicine.name}
                        onChange={(e) => handleMedicineChange(index, 'name', e.target.value)}
                        className="input"
                        placeholder="e.g., Paracetamol 500mg"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Generic Name</label>
                      <input
                        type="text"
                        value={medicine.genericName}
                        onChange={(e) => handleMedicineChange(index, 'genericName', e.target.value)}
                        className="input"
                        placeholder="e.g., Acetaminophen"
                      />
                    </div>
                    <div>
                      <label className="label">Dosage *</label>
                      <input
                        type="text"
                        value={medicine.dosage}
                        onChange={(e) => handleMedicineChange(index, 'dosage', e.target.value)}
                        className="input"
                        placeholder="e.g., 500mg"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Frequency *</label>
                      <select
                        value={medicine.frequency}
                        onChange={(e) => handleMedicineChange(index, 'frequency', e.target.value)}
                        className="input"
                        required
                      >
                        {MEDICINE_FREQUENCIES.map((freq) => (
                          <option key={freq} value={freq}>
                            {freq}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Duration *</label>
                      <input
                        type="text"
                        value={medicine.duration}
                        onChange={(e) => handleMedicineChange(index, 'duration', e.target.value)}
                        className="input"
                        placeholder="e.g., 5 days"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Duration (Days)</label>
                      <input
                        type="number"
                        value={medicine.durationDays}
                        onChange={(e) => handleMedicineChange(index, 'durationDays', e.target.value)}
                        className="input"
                        placeholder="e.g., 5"
                      />
                    </div>
                    <div>
                      <label className="label">Quantity</label>
                      <input
                        type="text"
                        value={medicine.quantity}
                        onChange={(e) => handleMedicineChange(index, 'quantity', e.target.value)}
                        className="input"
                        placeholder="e.g., 30 tablets"
                      />
                    </div>
                    <div>
                      <label className="label">Refills</label>
                      <input
                        type="number"
                        value={medicine.refills}
                        onChange={(e) => handleMedicineChange(index, 'refills', parseInt(e.target.value))}
                        className="input"
                        min="0"
                        max="10"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="label">Instructions</label>
                      <textarea
                        value={medicine.instructions}
                        onChange={(e) => handleMedicineChange(index, 'instructions', e.target.value)}
                        className="textarea"
                        rows={2}
                        placeholder="e.g., Take after meals"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* General Instructions */}
          <div>
            <label className="label">General Instructions</label>
            <textarea
              value={formData.generalInstructions}
              onChange={(e) => setFormData({ ...formData, generalInstructions: e.target.value })}
              className="textarea"
              rows={3}
              placeholder="Additional instructions for the patient..."
            />
          </div>

          {/* Lifestyle Recommendations */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="label">Lifestyle Recommendations</label>
              <button
                type="button"
                onClick={handleAddLifestyleRecommendation}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                <FiPlus className="w-4 h-4 inline mr-1" />
                Add
              </button>
            </div>
            <div className="space-y-2">
              {formData.lifestyleRecommendations.map((rec, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={rec}
                    onChange={(e) => handleLifestyleRecommendationChange(index, e.target.value)}
                    className="input flex-1"
                    placeholder="e.g., Exercise 30 minutes daily"
                  />
                  {formData.lifestyleRecommendations.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLifestyleRecommendation(index)}
                      className="p-2 hover:bg-danger-50 rounded"
                    >
                      <FiTrash2 className="w-4 h-4 text-danger-600" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Dietary Advice */}
          <div>
            <label className="label">Dietary Advice</label>
            <textarea
              value={formData.dietaryAdvice}
              onChange={(e) => setFormData({ ...formData, dietaryAdvice: e.target.value })}
              className="textarea"
              rows={2}
              placeholder="e.g., Avoid spicy foods, drink plenty of water"
            />
          </div>

          {/* Warnings */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="label">
                <FiAlertTriangle className="w-4 h-4 inline mr-1 text-warning-600" />
                Warnings
              </label>
              <button
                type="button"
                onClick={() =>
                  setFormData({ ...formData, warnings: [...formData.warnings, ''] })
                }
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                <FiPlus className="w-4 h-4 inline mr-1" />
                Add
              </button>
            </div>
            <div className="space-y-2">
              {formData.warnings.map((warning, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={warning}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        warnings: formData.warnings.map((w, i) => (i === index ? e.target.value : w)),
                      })
                    }
                    className="input flex-1"
                    placeholder="e.g., May cause drowsiness"
                  />
                  {formData.warnings.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          warnings: formData.warnings.filter((_, i) => i !== index),
                        })
                      }
                      className="p-2 hover:bg-danger-50 rounded"
                    >
                      <FiTrash2 className="w-4 h-4 text-danger-600" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Tests Recommended */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="label">Tests Recommended</label>
              <button
                type="button"
                onClick={handleAddTest}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                <FiPlus className="w-4 h-4 inline mr-1" />
                Add Test
              </button>
            </div>
            <div className="space-y-2">
              {formData.testsRecommended.map((test, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={test.testName}
                    onChange={(e) => handleTestChange(index, 'testName', e.target.value)}
                    className="input flex-1"
                    placeholder="Test name"
                  />
                  <input
                    type="text"
                    value={test.reason}
                    onChange={(e) => handleTestChange(index, 'reason', e.target.value)}
                    className="input flex-1"
                    placeholder="Reason"
                  />
                  <select
                    value={test.urgency}
                    onChange={(e) => handleTestChange(index, 'urgency', e.target.value)}
                    className="input w-32"
                  >
                    <option value="routine">Routine</option>
                    <option value="urgent">Urgent</option>
                    <option value="emergency">Emergency</option>
                  </select>
                  {formData.testsRecommended.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          testsRecommended: formData.testsRecommended.filter((_, i) => i !== index),
                        })
                      }
                      className="p-2 hover:bg-danger-50 rounded"
                    >
                      <FiTrash2 className="w-4 h-4 text-danger-600" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Follow-up */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3 mb-4">
              <input
                type="checkbox"
                id="followUpRequired"
                checked={formData.followUpRequired}
                onChange={(e) =>
                  setFormData({ ...formData, followUpRequired: e.target.checked })
                }
                className="w-4 h-4 text-primary-600 rounded"
              />
              <label htmlFor="followUpRequired" className="font-medium">
                Follow-up Required
              </label>
            </div>
            {formData.followUpRequired && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Follow-up Date</label>
                  <input
                    type="date"
                    value={formData.followUpDate}
                    onChange={(e) =>
                      setFormData({ ...formData, followUpDate: e.target.value })
                    }
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Follow-up Reason</label>
                  <input
                    type="text"
                    value={formData.followUpReason}
                    onChange={(e) =>
                      setFormData({ ...formData, followUpReason: e.target.value })
                    }
                    className="input"
                    placeholder="e.g., Review progress"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end gap-3 pt-6 border-t">
            {onClose && (
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
            )}
            <button type="submit" disabled={loading} className="btn-primary">
              <FiSave className="w-4 h-4 mr-2 inline" />
              {loading ? 'Saving...' : (initialData ? 'Update Prescription' : 'Create Prescription')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PrescriptionForm;
