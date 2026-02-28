import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiUser,
  FiCalendar,
  FiFileText,
  FiClock,
  FiCheckCircle,
  FiDownload,
  FiActivity,
  FiAlertCircle,
  FiEye,
} from 'react-icons/fi';
import { prescriptionService } from '../../services/prescriptionService';
import { toast } from 'react-toastify';

const PatientDashboard = ({ data, refreshData }) => {
  const [selectedPrescription, setSelectedPrescription] = useState(null);

  const patient = data?.patient || {};
  const upcoming = data?.upcoming || {};
  const prescriptions = data?.prescriptions || {};
  const history = data?.history || {};
  const medicalSummary = data?.medicalSummary || {};

  const handleDownloadPrescription = async (id) => {
    try {
      await prescriptionService.downloadPDF(id);
      toast.success('Prescription downloaded');
    } catch (error) {
      toast.error('Download failed');
    }
  };

  if (!data?.hasProfile) {
    return (
      <div className="space-y-6">
        <div className="page-header">
          <h1 className="page-title">Patient Dashboard</h1>
          <p className="page-subtitle">Your personal health records</p>
        </div>

        <div className="card text-center py-12">
          <div className="w-20 h-20 bg-warning-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiAlertCircle className="w-10 h-10 text-warning-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900">No Patient Profile Found</h2>
          <p className="text-gray-500 mt-2 max-w-md mx-auto">
            {data?.message || 'Please visit the reception desk to register your patient profile.'}
          </p>
          <Link to="/appointments" className="btn-primary mt-6 inline-flex">
            <FiCalendar className="w-5 h-5 mr-2" />
            Book an Appointment
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">Welcome, {patient.name}</h1>
        <p className="page-subtitle">Your personal health dashboard</p>
      </div>

      {/* Patient Info Card */}
      <div className="card">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center">
            <FiUser className="w-10 h-10 text-primary-600" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 flex-1">
            <div>
              <p className="text-sm text-gray-500">Age</p>
              <p className="text-lg font-semibold text-gray-900">{patient.age} years</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Gender</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">{patient.gender}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Blood Group</p>
              <p className="text-lg font-semibold text-danger-600">{patient.bloodGroup || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Medical Records</p>
              <p className="text-lg font-semibold text-gray-900">{medicalSummary.conditions || 0} conditions</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card-hover card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Upcoming Appointments</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{upcoming.count || 0}</p>
            </div>
            <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
              <FiCalendar className="w-6 h-6 text-primary-600" />
            </div>
          </div>
        </div>

        <div className="card-hover card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Prescriptions</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{prescriptions.total || 0}</p>
            </div>
            <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center">
              <FiFileText className="w-6 h-6 text-success-600" />
            </div>
          </div>
        </div>

        <div className="card-hover card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Visits</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{history.totalAppointments || 0}</p>
            </div>
            <div className="w-12 h-12 bg-medical-teal bg-opacity-20 rounded-xl flex items-center justify-center">
              <FiActivity className="w-6 h-6 text-medical-teal" />
            </div>
          </div>
        </div>

        <div className="card-hover card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Completed Visits</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{history.completedAppointments || 0}</p>
            </div>
            <div className="w-12 h-12 bg-warning-100 rounded-xl flex items-center justify-center">
              <FiCheckCircle className="w-6 h-6 text-warning-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Upcoming Appointments</h3>
            <Link to="/appointments" className="text-sm text-primary-600 hover:underline">
              View All
            </Link>
          </div>
          {upcoming.appointments?.length > 0 ? (
            <div className="space-y-3">
              {upcoming.appointments.map((appointment) => (
                <div
                  key={appointment._id}
                  className="p-4 bg-primary-50 border border-primary-100 rounded-lg"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <FiCalendar className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          <FiClock className="w-4 h-4 inline mr-1" />
                          {appointment.appointmentTime}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          with {appointment.doctor?.name}
                        </p>
                        {appointment.doctor?.specialization && (
                          <p className="text-xs text-gray-500">{appointment.doctor.specialization}</p>
                        )}
                      </div>
                    </div>
                    <span className="badge badge-primary capitalize">{appointment.status}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FiCalendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No upcoming appointments</p>
              <Link to="/appointments" className="text-primary-600 hover:underline text-sm mt-2 inline-block">
                Book an appointment →
              </Link>
            </div>
          )}
        </div>

        {/* Active Prescriptions */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Active Prescriptions</h3>
            <Link to="/prescriptions" className="text-sm text-primary-600 hover:underline">
              View All
            </Link>
          </div>
          {prescriptions.active?.length > 0 ? (
            <div className="space-y-3">
              {prescriptions.active.map((prescription) => (
                <div
                  key={prescription._id}
                  className="p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-gray-900">{prescription.prescriptionNumber}</p>
                      <p className="text-sm text-gray-600 mt-1">
                        Dr. {prescription.doctor?.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(prescription.prescriptionDate).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-gray-600 mt-2">
                        {prescription.medicines?.length || 0} medicines prescribed
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedPrescription(prescription)}
                        className="p-2 hover:bg-gray-200 rounded"
                        title="View"
                      >
                        <FiEye className="w-4 h-4 text-gray-600" />
                      </button>
                      <button
                        onClick={() => handleDownloadPrescription(prescription._id)}
                        className="p-2 hover:bg-gray-200 rounded"
                        title="Download"
                      >
                        <FiDownload className="w-4 h-4 text-gray-600" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FiFileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No active prescriptions</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Visits */}
      {history.recentVisits?.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Recent Visits</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Doctor</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.recentVisits.map((visit) => (
                  <tr key={visit._id}>
                    <td>{new Date(visit.appointmentDate).toLocaleDateString()}</td>
                    <td>
                      <div>
                        <p className="font-medium">{visit.doctor?.name}</p>
                        <p className="text-xs text-gray-500">{visit.doctor?.specialization}</p>
                      </div>
                    </td>
                    <td className="capitalize">{visit.appointmentType}</td>
                    <td>
                      <span className="badge badge-success capitalize">{visit.status}</span>
                    </td>
                    <td>
                      <Link
                        to={`/appointments/${visit._id}`}
                        className="text-primary-600 hover:underline text-sm"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Medical Summary */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Medical Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg text-center">
            <FiActivity className="w-8 h-8 mx-auto mb-2 text-primary-600" />
            <p className="text-2xl font-bold text-gray-900">{medicalSummary.conditions || 0}</p>
            <p className="text-sm text-gray-500">Medical Conditions</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg text-center">
            <FiAlertCircle className="w-8 h-8 mx-auto mb-2 text-warning-600" />
            <p className="text-2xl font-bold text-gray-900">{medicalSummary.allergies || 0}</p>
            <p className="text-sm text-gray-500">Allergies</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg text-center">
            <FiClock className="w-8 h-8 mx-auto mb-2 text-medical-teal" />
            <p className="text-2xl font-bold text-gray-900">{medicalSummary.chronicConditions || 0}</p>
            <p className="text-sm text-gray-500">Chronic Conditions</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg text-center">
            <FiFileText className="w-8 h-8 mx-auto mb-2 text-success-600" />
            <p className="text-2xl font-bold text-gray-900">{medicalSummary.currentMedications || 0}</p>
            <p className="text-sm text-gray-500">Current Medications</p>
          </div>
        </div>
      </div>

      {/* Prescription Detail Modal */}
      {selectedPrescription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold">{selectedPrescription.prescriptionNumber}</h2>
                <p className="text-sm text-gray-500">
                  {new Date(selectedPrescription.prescriptionDate).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedPrescription(null)}
                className="p-2 hover:bg-gray-100 rounded"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <div className="mb-6">
                <h3 className="font-semibold mb-2">Prescribed by</h3>
                <p className="text-gray-600">Dr. {selectedPrescription.doctor?.name}</p>
                {selectedPrescription.doctor?.specialization && (
                  <p className="text-sm text-gray-500">{selectedPrescription.doctor.specialization}</p>
                )}
              </div>

              <h3 className="font-semibold mb-3">Medicines</h3>
              <div className="space-y-3 mb-6">
                {selectedPrescription.medicines?.map((medicine, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded-lg">
                    <p className="font-medium">{medicine.name}</p>
                    <p className="text-sm text-gray-600">
                      {medicine.dosage} • {medicine.frequency}
                    </p>
                    <p className="text-sm text-gray-500">Duration: {medicine.duration}</p>
                    {medicine.instructions && (
                      <p className="text-xs text-gray-500 mt-1">Note: {medicine.instructions}</p>
                    )}
                  </div>
                ))}
              </div>

              {selectedPrescription.generalInstructions && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-2">Instructions</h3>
                  <p className="text-gray-600">{selectedPrescription.generalInstructions}</p>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button onClick={() => setSelectedPrescription(null)} className="btn-secondary">
                Close
              </button>
              <button
                onClick={() => {
                  handleDownloadPrescription(selectedPrescription._id);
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
    </div>
  );
};

export default PatientDashboard;
