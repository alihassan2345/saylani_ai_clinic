import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { patientService } from '../../services/patientService';
import {
  FiUser,
  FiCalendar,
  FiFileText,
  FiActivity,
  FiClock,
  FiAlertCircle,
  FiCheckCircle,
  FiStethoscope,
  FiEdit2,
  FiArrowLeft,
  FiPhone,
  FiMail,
  FiMapPin,
} from 'react-icons/fi';
import { toast } from 'react-toastify';

const PatientProfile = () => {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('timeline');

  useEffect(() => {
    fetchPatientData();
  }, [id]);

  const fetchPatientData = async () => {
    try {
      setLoading(true);
      const [patientRes, timelineRes] = await Promise.all([
        patientService.getPatient(id),
        patientService.getMedicalHistoryTimeline(id, { limit: 100 }),
      ]);

      setPatient(patientRes.data.data);
      setTimeline(timelineRes.data.data.timeline);
      setStats(timelineRes.data.data.stats);
    } catch (error) {
      toast.error('Failed to load patient data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="card text-center py-12">
        <h2 className="text-xl font-semibold">Patient not found</h2>
        <Link to="/patients" className="btn-primary mt-4 inline-flex">
          <FiArrowLeft className="w-4 h-4 mr-2" />
          Back to Patients
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/patients" className="p-2 hover:bg-gray-100 rounded-lg">
          <FiArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="page-title">{patient.name}</h1>
          <p className="page-subtitle">Patient Profile & Medical History</p>
        </div>
      </div>

      {/* Patient Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <FiUser className="w-8 h-8 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Age / Gender</p>
              <p className="text-lg font-semibold">{patient.age} yrs / {patient.gender}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-danger-100 rounded-full flex items-center justify-center">
              <FiActivity className="w-8 h-8 text-danger-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Blood Group</p>
              <p className="text-lg font-semibold">{patient.bloodGroup || 'N/A'}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center">
              <FiPhone className="w-8 h-8 text-success-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Phone</p>
              <p className="text-lg font-semibold">{patient.phone}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-warning-100 rounded-full flex items-center justify-center">
              <FiMail className="w-8 h-8 text-warning-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="text-lg font-semibold truncate max-w-[150px]">{patient.email || 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card text-center">
            <FiCalendar className="w-8 h-8 mx-auto mb-2 text-primary-600" />
            <p className="text-2xl font-bold">{stats.totalAppointments}</p>
            <p className="text-sm text-gray-500">Total Appointments</p>
          </div>
          <div className="card text-center">
            <FiCheckCircle className="w-8 h-8 mx-auto mb-2 text-success-600" />
            <p className="text-2xl font-bold">{stats.completedAppointments}</p>
            <p className="text-sm text-gray-500">Completed</p>
          </div>
          <div className="card text-center">
            <FiFileText className="w-8 h-8 mx-auto mb-2 text-medical-purple" />
            <p className="text-2xl font-bold">{stats.totalPrescriptions}</p>
            <p className="text-sm text-gray-500">Prescriptions</p>
          </div>
          <div className="card text-center">
            <FiStethoscope className="w-8 h-8 mx-auto mb-2 text-warning-600" />
            <p className="text-2xl font-bold">{stats.totalDiagnoses}</p>
            <p className="text-sm text-gray-500">AI Diagnoses</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="card p-2">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'timeline'
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FiClock className="w-4 h-4 inline mr-2" />
            Medical Timeline
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'history'
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FiActivity className="w-4 h-4 inline mr-2" />
            Medical History
          </button>
          <button
            onClick={() => setActiveTab('info')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'info'
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FiUser className="w-4 h-4 inline mr-2" />
            Patient Info
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'timeline' && <MedicalTimeline timeline={timeline} />}
      {activeTab === 'history' && <MedicalHistory patient={patient} />}
      {activeTab === 'info' && <PatientInfo patient={patient} />}
    </div>
  );
};

// Medical Timeline Component
const MedicalTimeline = ({ timeline }) => {
  const getEventTypeIcon = (type) => {
    switch (type) {
      case 'appointment':
        return <FiCalendar className="w-5 h-5" />;
      case 'prescription':
        return <FiFileText className="w-5 h-5" />;
      case 'diagnosis':
        return <FiStethoscope className="w-5 h-5" />;
      default:
        return <FiActivity className="w-5 h-5" />;
    }
  };

  const getEventTypeColor = (type, item) => {
    if (type === 'diagnosis' && item.riskLevel === 'high') return 'bg-danger-500 text-white';
    if (type === 'diagnosis' && item.riskLevel === 'medium') return 'bg-warning-500 text-white';
    switch (type) {
      case 'appointment':
        return 'bg-primary-500 text-white';
      case 'prescription':
        return 'bg-medical-purple text-white';
      case 'diagnosis':
        return 'bg-success-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  if (!timeline || timeline.length === 0) {
    return (
      <div className="card text-center py-12">
        <FiClock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <h3 className="text-lg font-semibold">No medical history found</h3>
        <p className="text-gray-500 mt-2">This patient has no recorded medical events</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-6">Medical History Timeline</h3>
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200"></div>

        <div className="space-y-6">
          {timeline.map((event, index) => (
            <div key={`${event.type}-${event._id}`} className="relative flex gap-6">
              {/* Icon */}
              <div className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 ${getEventTypeColor(event.type, event)}`}>
                {getEventTypeIcon(event.type)}
              </div>

              {/* Content */}
              <div className="flex-1 bg-gray-50 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold text-gray-900">{event.title}</h4>
                    <p className="text-sm text-gray-500">{event.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(event.date).toLocaleDateString()}
                    </p>
                    {event.time && (
                      <p className="text-xs text-gray-500">{event.time}</p>
                    )}
                  </div>
                </div>

                {event.doctor && (
                  <p className="text-sm text-gray-600 mb-2">
                    <span className="font-medium">Doctor:</span> {event.doctor.name}
                    {event.doctor.specialization && ` (${event.doctor.specialization})`}
                  </p>
                )}

                {event.status && (
                  <span className={`badge badge-${event.status === 'completed' ? 'success' : event.status === 'cancelled' ? 'danger' : 'primary'}`}>
                    {event.status}
                  </span>
                )}

                {event.riskLevel && (
                  <span className={`badge badge-${event.riskLevel === 'high' || event.riskLevel === 'critical' ? 'danger' : event.riskLevel === 'medium' ? 'warning' : 'success'}`}>
                    {event.riskLevel} risk
                  </span>
                )}

                {/* Additional details based on type */}
                {event.type === 'appointment' && event.diagnosis && (
                  <div className="mt-3 p-3 bg-white rounded border">
                    <p className="text-sm font-medium">Diagnosis:</p>
                    <p className="text-sm text-gray-600">{event.diagnosis}</p>
                    {event.treatment && (
                      <p className="text-sm text-gray-600 mt-1">Treatment: {event.treatment}</p>
                    )}
                  </div>
                )}

                {event.type === 'prescription' && event.medicines && (
                  <div className="mt-3 p-3 bg-white rounded border">
                    <p className="text-sm font-medium mb-2">Medicines ({event.medicines.length}):</p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {event.medicines.slice(0, 3).map((med, i) => (
                        <li key={i}>• {med.name} - {med.dosage} ({med.frequency})</li>
                      ))}
                      {event.medicines.length > 3 && (
                        <li className="text-gray-400">+{event.medicines.length - 3} more...</li>
                      )}
                    </ul>
                  </div>
                )}

                {event.type === 'diagnosis' && event.symptoms && (
                  <div className="mt-3 p-3 bg-white rounded border">
                    <p className="text-sm font-medium mb-2">Symptoms:</p>
                    <div className="flex flex-wrap gap-2">
                      {event.symptoms.slice(0, 5).map((symptom, i) => (
                        <span key={i} className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {symptom.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Medical History Component
const MedicalHistory = ({ patient }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Chronic Conditions */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FiActivity className="text-danger-500" />
          Chronic Conditions
        </h3>
        {patient.chronicConditions?.length > 0 ? (
          <ul className="space-y-2">
            {patient.chronicConditions.map((condition, index) => (
              <li key={index} className="flex items-center gap-2 text-gray-700">
                <span className="w-2 h-2 bg-danger-500 rounded-full"></span>
                {condition}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-500 text-sm">No chronic conditions recorded</p>
        )}
      </div>

      {/* Allergies */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FiAlertCircle className="text-warning-500" />
          Allergies
        </h3>
        {patient.allergies?.length > 0 ? (
          <ul className="space-y-2">
            {patient.allergies.map((allergy, index) => (
              <li key={index} className="flex items-center gap-2 text-gray-700">
                <span className="w-2 h-2 bg-warning-500 rounded-full"></span>
                {allergy}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-500 text-sm">No allergies recorded</p>
        )}
      </div>

      {/* Medical History */}
      <div className="card md:col-span-2">
        <h3 className="text-lg font-semibold mb-4">Medical History</h3>
        {patient.medicalHistory?.length > 0 ? (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Condition</th>
                  <th>Diagnosed Date</th>
                  <th>Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {patient.medicalHistory.map((history, index) => (
                  <tr key={index}>
                    <td className="font-medium">{history.condition}</td>
                    <td>{new Date(history.diagnosedDate).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge badge-${history.status === 'active' ? 'success' : history.status === 'chronic' ? 'warning' : 'primary'}`}>
                        {history.status}
                      </span>
                    </td>
                    <td>{history.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-sm">No medical history recorded</p>
        )}
      </div>
    </div>
  );
};

// Patient Info Component
const PatientInfo = ({ patient }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Contact Information */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <FiPhone className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Phone</p>
              <p className="font-medium">{patient.phone}</p>
            </div>
          </div>
          {patient.email && (
            <div className="flex items-center gap-3">
              <FiMail className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium">{patient.email}</p>
              </div>
            </div>
          )}
          {patient.address && (
            <div className="flex items-start gap-3">
              <FiMapPin className="w-5 h-5 text-gray-400 mt-1" />
              <div>
                <p className="text-sm text-gray-500">Address</p>
                <p className="font-medium">
                  {[patient.address.street, patient.address.city, patient.address.state, patient.address.zipCode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Emergency Contact */}
      {patient.emergencyContact && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Emergency Contact</h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-gray-500">Name</p>
              <p className="font-medium">{patient.emergencyContact.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Relationship</p>
              <p className="font-medium">{patient.emergencyContact.relationship}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Phone</p>
              <p className="font-medium">{patient.emergencyContact.phone}</p>
            </div>
          </div>
        </div>
      )}

      {/* Additional Info */}
      <div className="card md:col-span-2">
        <h3 className="text-lg font-semibold mb-4">Additional Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Assigned Doctor</p>
            <p className="font-medium">
              {patient.assignedDoctor ? patient.assignedDoctor.name : 'Not assigned'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Created By</p>
            <p className="font-medium">{patient.createdBy?.name || 'Unknown'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Registered On</p>
            <p className="font-medium">{new Date(patient.createdAt).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Last Updated</p>
            <p className="font-medium">{new Date(patient.updatedAt).toLocaleDateString()}</p>
          </div>
        </div>
        {patient.notes && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-sm text-gray-500 mb-2">Notes</p>
            <p className="text-gray-700">{patient.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientProfile;
