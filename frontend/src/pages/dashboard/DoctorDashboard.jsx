import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiCalendar,
  FiUsers,
  FiFileText,
  FiStethoscope,
  FiClock,
  FiCheckCircle,
  FiAlertTriangle,
  FiTrendingUp,
  FiPlus,
  FiEye,
} from 'react-icons/fi';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { diagnosisService } from '../../services/diagnosisService';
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

const DoctorDashboard = ({ data, refreshData }) => {
  const [showSymptomChecker, setShowSymptomChecker] = useState(false);

  const today = data?.today || {};
  const overview = data?.overview || {};
  const highRiskDiagnoses = data?.highRiskDiagnoses || [];
  const recentPatients = data?.recentPatients || [];
  const trends = data?.trends || {};
  const quickStats = data?.quickStats || {};

  const handleQuickAIAnalysis = async () => {
    setShowSymptomChecker(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Doctor Dashboard</h1>
          <p className="page-subtitle">Manage your patients and appointments</p>
        </div>
        <div className="flex gap-3">
          <Link to="/appointments" className="btn-outline">
            <FiCalendar className="w-5 h-5 mr-2" />
            View Schedule
          </Link>
          <button onClick={handleQuickAIAnalysis} className="btn-primary">
            <FiStethoscope className="w-5 h-5 mr-2" />
            AI Diagnosis
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Today's Appointments"
          value={today.count || 0}
          icon={FiCalendar}
          color="bg-primary-500"
          subtitle={`${overview.upcomingAppointments || 0} upcoming`}
        />
        <StatsCard
          title="Total Patients (30d)</"title>
          value={overview.totalAppointments || 0}
          icon={FiUsers}
          color="bg-medical-teal"
          subtitle={`${quickStats.avgPatientsPerDay || 0} avg/day`}
        />
        <StatsCard
          title="Prescriptions</"title>
          value={overview.totalPrescriptions || 0}
          icon={FiFileText}
          color="bg-medical-purple"
          subtitle={`Rate: ${quickStats.prescriptionRate || 0}/appointment`}
        />
        <StatsCard
          title="AI Diagnoses</"title>
          value={overview.totalDiagnoses || 0}
          icon={FiStethoscope}
          color="bg-warning-500"
          subtitle={`${highRiskDiagnoses.length} high risk`}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule */}
        <div className="lg:col-span-2 card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Today's Schedule</h3>
            <Link to="/appointments" className="text-sm text-primary-600 hover:underline">
              View All
            </Link>
          </div>
          {today.appointments?.length > 0 ? (
            <div className="space-y-3">
              {today.appointments.map((appointment) => (
                <div
                  key={appointment._id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                      <FiUsers className="w-6 h-6 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{appointment.patient?.name}</p>
                      <p className="text-sm text-gray-500">
                        {appointment.appointmentTime} • {appointment.appointmentType}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-600">
                      {appointment.patient?.age}y {appointment.patient?.gender}
                    </span>
                    <Link
                      to={`/patients/${appointment.patient?._id}`}
                      className="btn-secondary text-sm py-1.5"
                    >
                      <FiEye className="w-4 h-4 mr-1" />
                      View
                    </Link>
                  </div>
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

        {/* High Risk Alerts */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FiAlertTriangle className="text-danger-500" />
            High Risk Cases
          </h3>
          {highRiskDiagnoses.length > 0 ? (
            <div className="space-y-3">
              {highRiskDiagnoses.map((diagnosis) => (
                <div
                  key={diagnosis._id}
                  className="p-3 bg-danger-50 border border-danger-200 rounded-lg"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-danger-900">{diagnosis.patient?.name}</p>
                      <p className="text-xs text-danger-700 mt-1">
                        {new Date(diagnosis.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="badge badge-danger">Review</span>
                  </div>
                  <Link
                    to={`/diagnosis/${diagnosis._id}`}
                    className="mt-2 text-xs text-danger-700 hover:underline"
                  >
                    Review AI Analysis →
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FiCheckCircle className="w-8 h-8 mx-auto mb-2 text-success-500" />
              <p className="text-sm">No high risk cases pending</p>
            </div>
          )}
        </div>
      </div>

      {/* Weekly Trend & Recent Patients */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Trend */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FiTrendingUp className="text-primary-600" />
            Weekly Activity
          </h3>
          <div className="h-64">
            {trends.weekly?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trends.weekly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="Appointments"
                  />
                  <Line
                    type="monotone"
                    dataKey="completed"
                    stroke="#22c55e"
                    strokeWidth={2}
                    name="Completed"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Recent Patients */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FiUsers className="text-medical-teal" />
            My Patients
          </h3>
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
                      <p className="text-sm text-gray-500">
                        {patient.age}y • {patient.gender}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/patients/${patient._id}`}
                    className="text-sm text-primary-600 hover:underline"
                  >
                    View →
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No patients assigned yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card text-center">
          <p className="text-sm text-gray-500">Completion Rate</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{quickStats.completionRate || 0}%</p>
          <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-success-500 h-2 rounded-full"
              style={{ width: `${quickStats.completionRate || 0}%` }}
            />
          </div>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-500">Pending Appointments</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{overview.pendingAppointments || 0}</p>
          <p className="text-xs text-gray-400 mt-2">Require confirmation</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-500">Revenue (30d)</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            ${overview.totalRevenue?.toFixed(2) || '0.00'}
          </p>
          <p className="text-xs text-gray-400 mt-2">Consultation fees</p>
        </div>
      </div>

      {/* AI Symptom Checker Modal */}
      {showSymptomChecker && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-semibold">AI Symptom Checker</h2>
              <button
                onClick={() => setShowSymptomChecker(false)}
                className="p-2 hover:bg-gray-100 rounded"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-4">
                Quick access to AI-powered symptom analysis. This will redirect you to the diagnosis page.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    window.location.href = '/diagnosis';
                  }}
                  className="btn-primary flex-1"
                >
                  <FiStethoscope className="w-5 h-5 mr-2" />
                  Open AI Diagnosis
                </button>
                <button onClick={() => setShowSymptomChecker(false)} className="btn-secondary">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
