import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiUsers,
  FiCalendar,
  FiUserPlus,
  FiClock,
  FiCheckCircle,
  FiPlus,
  FiSearch,
  FiEdit2,
} from 'react-icons/fi';
import { appointmentService } from '../../services/appointmentService';
import { patientService } from '../../services/patientService';
import { toast } from 'react-toastify';

const StatsCard = ({ title, value, icon: Icon, color, subtitle }) => (
  <div className="card-hover card">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
);

const ReceptionistDashboard = ({ data, refreshData }) => {
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const today = data?.today || {};
  const overview = data?.overview || {};
  const recentPatients = data?.recentPatients || [];
  const doctors = data?.doctors || [];
  const quickStats = data?.quickStats || {};

  const handleQuickSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    try {
      const response = await patientService.getPatients({ search: searchTerm, limit: 10 });
      console.log('Search results:', response.data.data.patients);
      toast.success(`Found ${response.data.data.patients.length} patient(s)`);
    } catch (error) {
      toast.error('Search failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Receptionist Dashboard</h1>
          <p className="page-subtitle">Patient registration and appointment management</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowPatientModal(true)} className="btn-primary">
            <FiUserPlus className="w-5 h-5 mr-2" />
            Register Patient
          </button>
          <button onClick={() => setShowAppointmentModal(true)} className="btn-secondary">
            <FiCalendar className="w-5 h-5 mr-2" />
            Book Appointment
          </button>
        </div>
      </div>

      {/* Quick Search */}
      <div className="card">
        <form onSubmit={handleQuickSearch} className="flex gap-4">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Quick search: patient name, phone, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Today's Appointments"
          value={today.count || 0}
          icon={FiCalendar}
          color="bg-primary-500"
          subtitle={`${overview.pendingAppointments || 0} pending`}
        />
        <StatsCard
          title="Total Patients"
          value={overview.totalPatients || 0}
          icon={FiUsers}
          color="bg-medical-teal"
          subtitle={`${quickStats.patientGrowth || 0}% growth`}
        />
        <StatsCard
          title="Active Doctors"
          value={overview.totalDoctors || 0}
          icon={FiUserPlus}
          color="bg-medical-purple"
          subtitle="Available today"
        />
        <StatsCard
          title="This Month</"title>
          value={overview.appointmentsThisMonth || 0}
          icon={FiClock}
          color="bg-warning-500"
          subtitle={`${overview.appointmentsThisWeek || 0} this week`}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Today's Appointments</h3>
            <Link to="/appointments" className="text-sm text-primary-600 hover:underline">
              View All
            </Link>
          </div>
          {today.appointments?.length > 0 ? (
            <div className="space-y-3">
              {today.appointments.map((appointment, index) => (
                <div
                  key={appointment._id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-sm font-semibold text-primary-600">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{appointment.patient?.name}</p>
                      <p className="text-sm text-gray-500">
                        {appointment.appointmentTime} • Dr. {appointment.doctor?.name}
                      </p>
                    </div>
                  </div>
                  <span className="badge badge-primary capitalize">{appointment.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <FiCalendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No appointments scheduled for today</p>
            </div>
          )}
        </div>

        {/* Recent Patients */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Recent Registrations</h3>
            <button
              onClick={() => setShowPatientModal(true)}
              className="text-sm text-primary-600 hover:underline"
            >
              + New Patient
            </button>
          </div>
          {recentPatients.length > 0 ? (
            <div className="space-y-3">
              {recentPatients.map((patient) => (
                <div
                  key={patient._id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-medical-teal bg-opacity-20 rounded-full flex items-center justify-center">
                      <FiUsers className="w-5 h-5 text-medical-teal" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{patient.name}</p>
                      <p className="text-sm text-gray-500">{patient.phone}</p>
                    </div>
                  </div>
                  <Link
                    to={`/patients/${patient._id}`}
                    className="btn-secondary text-sm py-1.5"
                  >
                    <FiEdit2 className="w-4 h-4 mr-1" />
                    Edit
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No recent patients</p>
            </div>
          )}
        </div>
      </div>

      {/* Doctors Availability */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Available Doctors</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {doctors.length > 0 ? (
            doctors.map((doctor) => (
              <div
                key={doctor._id}
                className="p-4 bg-gray-50 rounded-lg text-center hover:bg-primary-50 transition-colors"
              >
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <FiUsers className="w-6 h-6 text-primary-600" />
                </div>
                <p className="font-medium text-gray-900 text-sm">{doctor.name}</p>
                <p className="text-xs text-gray-500 mt-1">{doctor.specialization || 'General'}</p>
              </div>
            ))
          ) : (
            <p className="text-gray-500 col-span-full text-center py-4">No doctors available</p>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-success-100 rounded-full flex items-center justify-center">
              <FiCheckCircle className="w-6 h-6 text-success-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Avg. Appointments/Day</p>
              <p className="text-2xl font-bold text-gray-900">{quickStats.avgAppointmentsPerDay || 0}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-warning-100 rounded-full flex items-center justify-center">
              <FiClock className="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Pending Confirmations</p>
              <p className="text-2xl font-bold text-gray-900">{overview.pendingAppointments || 0}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
              <FiUsers className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">New Patients (Week)</p>
              <p className="text-2xl font-bold text-gray-900">
                {Math.round((overview.totalPatients * (quickStats.patientGrowth || 0)) / 100) || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Register Patient Modal */}
      {showPatientModal && (
        <PatientFormModal onClose={() => setShowPatientModal(false)} onSuccess={refreshData} />
      )}

      {/* Book Appointment Modal */}
      {showAppointmentModal && (
        <AppointmentFormModal onClose={() => setShowAppointmentModal(false)} onSuccess={refreshData} />
      )}
    </div>
  );
};

// Patient Registration Modal Component
const PatientFormModal = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'male',
    phone: '',
    email: '',
    bloodGroup: '',
    address: { street: '', city: '', state: '', zipCode: '' },
    emergencyContact: { name: '', relationship: '', phone: '' },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await patientService.createPatient(formData);
      toast.success('Patient registered successfully');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Register New Patient</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Age *</label>
              <input
                type="number"
                required
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Gender *</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="input"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Phone *</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Blood Group</label>
              <select
                value={formData.bloodGroup}
                onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                className="input"
              >
                <option value="">Select...</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium mb-3">Emergency Contact</h4>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  value={formData.emergencyContact.name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      emergencyContact: { ...formData.emergencyContact, name: e.target.value },
                    })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="label">Relationship</label>
                <input
                  type="text"
                  value={formData.emergencyContact.relationship}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      emergencyContact: {
                        ...formData.emergencyContact,
                        relationship: e.target.value,
                      },
                    })
                  }
                  className="input"
                />
              </div>
              <div>
                <label className="label">Phone</label>
                <input
                  type="tel"
                  value={formData.emergencyContact.phone}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      emergencyContact: { ...formData.emergencyContact, phone: e.target.value },
                    })
                  }
                  className="input"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Registering...' : 'Register Patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Appointment Booking Modal Component
const AppointmentFormModal = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    patient: '',
    doctor: '',
    appointmentDate: '',
    appointmentTime: '',
    appointmentType: 'consultation',
    reason: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await appointmentService.createAppointment(formData);
      toast.success('Appointment booked successfully');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Book Appointment</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="label">Patient *</label>
            <input
              type="text"
              required
              placeholder="Patient ID or search..."
              value={formData.patient}
              onChange={(e) => setFormData({ ...formData, patient: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label">Doctor *</label>
            <select
              required
              value={formData.doctor}
              onChange={(e) => setFormData({ ...formData, doctor: e.target.value })}
              className="input"
            >
              <option value="">Select Doctor...</option>
              <option value="doctor_id_1">Dr. Smith - Cardiology</option>
              <option value="doctor_id_2">Dr. Johnson - General</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date *</label>
              <input
                type="date"
                required
                value={formData.appointmentDate}
                onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Time *</label>
              <input
                type="time"
                required
                value={formData.appointmentTime}
                onChange={(e) => setFormData({ ...formData, appointmentTime: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label">Type</label>
            <select
              value={formData.appointmentType}
              onChange={(e) => setFormData({ ...formData, appointmentType: e.target.value })}
              className="input"
            >
              <option value="consultation">Consultation</option>
              <option value="follow-up">Follow-up</option>
              <option value="checkup">Checkup</option>
              <option value="emergency">Emergency</option>
            </select>
          </div>
          <div>
            <label className="label">Reason *</label>
            <textarea
              required
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="textarea"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Booking...' : 'Book Appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReceptionistDashboard;
