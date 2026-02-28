import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { prescriptionService } from '../../services/prescriptionService';
import { FiFileText, FiDownload, FiEye, FiPlus, FiEdit2, FiTrash2, FiAlertTriangle } from 'react-icons/fi';
import { toast } from 'react-toastify';
import PrescriptionForm from '../../components/prescriptions/PrescriptionForm';

const Prescriptions = () => {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingPrescription, setEditingPrescription] = useState(null);
  const [filter, setFilter] = useState({ status: '', patient: '' });

  useEffect(() => {
    fetchPrescriptions();
  }, [filter]);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const params = {
        limit: 50,
        ...filter,
      };
      const response = await prescriptionService.getPrescriptions(params);
      setPrescriptions(response.data.data.prescriptions);
    } catch (error) {
      toast.error('Failed to fetch prescriptions');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (prescription) => {
    try {
      const response = await prescriptionService.downloadPDF(prescription._id);
      
      if (response.data.data.downloadUrl) {
        // Download from Cloudinary URL
        window.open(response.data.data.downloadUrl, '_blank');
      }
      
      toast.success('Prescription downloaded');
    } catch (error) {
      toast.error('Failed to download prescription');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this prescription?')) {
      try {
        await prescriptionService.deletePrescription(id);
        toast.success('Prescription deleted successfully');
        fetchPrescriptions();
      } catch (error) {
        toast.error('Failed to delete prescription');
      }
    }
  };

  const handleEdit = (prescription) => {
    setEditingPrescription(prescription);
    setShowFormModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Prescriptions</h1>
          <p className="page-subtitle">View and manage patient prescriptions</p>
        </div>
        <button onClick={() => { setEditingPrescription(null); setShowFormModal(true); }} className="btn-primary">
          <FiPlus className="w-5 h-5 mr-2" />
          New Prescription
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card p-4">
        <div className="flex gap-4">
          <select
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            className="input w-40"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Prescriptions Grid */}
      <div className="grid gap-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="card text-center py-12">
            <FiFileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900">No prescriptions found</h3>
            <p className="text-gray-500 mt-1">Create a new prescription to get started</p>
          </div>
        ) : (
          prescriptions.map((prescription) => (
            <div key={prescription._id} className="card-hover card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-medical-purple bg-opacity-10 rounded-full flex items-center justify-center">
                    <FiFileText className="w-6 h-6 text-medical-purple" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {prescription.prescriptionNumber}
                    </h3>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                      <span>Patient: {prescription.patient?.name || 'Unknown'}</span>
                      <span>•</span>
                      <span>Dr. {prescription.doctor?.name || 'Unknown'}</span>
                      <span>•</span>
                      <span>{new Date(prescription.prescriptionDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`badge ${
                      prescription.status === 'active'
                        ? 'badge-success'
                        : prescription.status === 'expired'
                        ? 'badge-warning'
                        : 'badge-danger'
                    }`}
                  >
                    {prescription.status}
                  </span>
                  <button
                    onClick={() => setSelectedPrescription(prescription)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                    title="View"
                  >
                    <FiEye className="w-5 h-5 text-gray-600" />
                  </button>
                  <button
                    onClick={() => handleDownload(prescription)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                    title="Download PDF"
                  >
                    <FiDownload className="w-5 h-5 text-gray-600" />
                  </button>
                  <button
                    onClick={() => handleEdit(prescription)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                    title="Edit"
                  >
                    <FiEdit2 className="w-5 h-5 text-gray-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(prescription._id)}
                    className="p-2 hover:bg-danger-50 rounded-lg"
                    title="Delete"
                  >
                    <FiTrash2 className="w-5 h-5 text-danger-600" />
                  </button>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gray-600">
                    <strong>{prescription.medicines?.length || 0}</strong> medicines prescribed
                  </span>
                  {prescription.followUpRequired && (
                    <span className="text-warning-600">
                      Follow-up: {new Date(prescription.followUpDate).toLocaleDateString()}
                    </span>
                  )}
                  {prescription.attachments?.length > 0 && (
                    <span className="text-success-600 flex items-center gap-1">
                      <FiDownload className="w-4 h-4" />
                      PDF Available
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Prescription Detail Modal */}
      {selectedPrescription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold">{selectedPrescription.prescriptionNumber}</h2>
                <p className="text-sm text-gray-500">
                  {new Date(selectedPrescription.prescriptionDate).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedPrescription(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500">Patient</p>
                  <p className="font-medium">{selectedPrescription.patient?.name}</p>
                  <p className="text-sm text-gray-500">
                    {selectedPrescription.patient?.age}y, {selectedPrescription.patient?.gender}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Doctor</p>
                  <p className="font-medium">Dr. {selectedPrescription.doctor?.name}</p>
                  <p className="text-sm text-gray-500">{selectedPrescription.doctor?.specialization}</p>
                </div>
              </div>

              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <FiFileText className="w-5 h-5" />
                Medicines
              </h3>
              <div className="space-y-3 mb-6">
                {selectedPrescription.medicines?.map((medicine, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded-lg">
                    <p className="font-medium">{medicine.name}</p>
                    <p className="text-sm text-gray-600">
                      {medicine.dosage} • {medicine.frequency} for {medicine.duration}
                    </p>
                    {medicine.instructions && (
                      <p className="text-xs text-gray-500 mt-1">{medicine.instructions}</p>
                    )}
                  </div>
                ))}
              </div>

              {selectedPrescription.generalInstructions && (
                <>
                  <h3 className="font-semibold mb-3">Instructions</h3>
                  <p className="text-gray-600 mb-6 bg-gray-50 p-4 rounded-lg">
                    {selectedPrescription.generalInstructions}
                  </p>
                </>
              )}

              {selectedPrescription.lifestyleRecommendations?.length > 0 && (
                <>
                  <h3 className="font-semibold mb-3">Lifestyle Recommendations</h3>
                  <ul className="list-disc list-inside space-y-1 mb-6">
                    {selectedPrescription.lifestyleRecommendations.map((rec, index) => (
                      <li key={index} className="text-gray-700">{rec}</li>
                    ))}
                  </ul>
                </>
              )}

              {selectedPrescription.warnings?.length > 0 && (
                <>
                  <h3 className="font-semibold mb-3 text-danger-600 flex items-center gap-2">
                    <FiAlertTriangle className="w-5 h-5" />
                    Warnings
                  </h3>
                  <ul className="list-disc list-inside space-y-1 mb-6">
                    {selectedPrescription.warnings.map((warning, index) => (
                      <li key={index} className="text-danger-700">{warning}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="sticky bottom-0 bg-white p-6 border-t border-gray-200 flex justify-end gap-3">
              <button onClick={() => setSelectedPrescription(null)} className="btn-secondary">
                Close
              </button>
              <button
                onClick={() => {
                  handleDownload(selectedPrescription);
                  setSelectedPrescription(null);
                }}
                className="btn-primary"
              >
                <FiDownload className="w-4 h-4 mr-2" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prescription Form Modal */}
      {showFormModal && (
        <PrescriptionForm
          initialData={editingPrescription}
          onClose={() => { setShowFormModal(false); setEditingPrescription(null); }}
          onSuccess={() => {
            setShowFormModal(false);
            setEditingPrescription(null);
            fetchPrescriptions();
          }}
        />
      )}
    </div>
  );
};

export default Prescriptions;
