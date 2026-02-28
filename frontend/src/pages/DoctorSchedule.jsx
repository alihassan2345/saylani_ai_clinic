import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { appointmentService } from '../../services/appointmentService';
import {
  FiCalendar,
  FiClock,
  FiUsers,
  FiChevronLeft,
  FiChevronRight,
  FiUser,
  FiPhone,
  FiMail,
} from 'react-icons/fi';
import { toast } from 'react-toastify';

const DoctorSchedule = () => {
  const { doctorId } = useParams();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
    fetchSchedule();
  }, [selectedDate, doctorId]);

  const fetchSchedule = async () => {
    try {
      setLoading(true);
      const dateStr = selectedDate.toISOString().split('T')[0];
      const response = await appointmentService.getDoctorSchedule(doctorId, dateStr);
      setAppointments(response.data.data.appointments);
      // In a real app, you'd also fetch doctor details
      setDoctor({ name: 'Doctor', specialization: 'General' });
    } catch (error) {
      toast.error('Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  const changeDate = (days) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };

  const isToday = (date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Generate time slots
  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  ];

  const getAppointmentForSlot = (slot) => {
    return appointments.find((apt) => apt.appointmentTime === slot);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-success-100 text-success-800 border-success-200';
      case 'completed':
        return 'bg-primary-100 text-primary-800 border-primary-200';
      case 'pending':
        return 'bg-warning-100 text-warning-800 border-warning-200';
      case 'cancelled':
        return 'bg-danger-100 text-danger-800 border-danger-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/appointments" className="p-2 hover:bg-gray-100 rounded-lg">
            <FiChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="page-title">Doctor Schedule</h1>
            <p className="page-subtitle">{doctor?.name} - {doctor?.specialization}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => changeDate(-1)} className="btn-secondary">
            <FiChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => setSelectedDate(new Date())} className="btn-secondary">
            Today
          </button>
          <button onClick={() => changeDate(1)} className="btn-secondary">
            <FiChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Date Display */}
      <div className="card text-center py-4">
        <p className={`text-lg font-semibold ${isToday(selectedDate) ? 'text-primary-600' : ''}`}>
          {formatDate(selectedDate)}
          {isToday(selectedDate) && <span className="ml-2 badge badge-primary">Today</span>}
        </p>
      </div>

      {/* Schedule Grid */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Daily Schedule</h3>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="space-y-2">
            {timeSlots.map((slot) => {
              const appointment = getAppointmentForSlot(slot);
              return (
                <div
                  key={slot}
                  className={`flex items-center gap-4 p-4 rounded-lg border-2 ${
                    appointment
                      ? getStatusColor(appointment.status)
                      : 'border-gray-100 bg-gray-50'
                  }`}
                >
                  {/* Time */}
                  <div className="w-20 text-center">
                    <FiClock className="w-4 h-4 mx-auto mb-1 opacity-50" />
                    <p className="text-sm font-medium">{slot}</p>
                  </div>

                  {/* Appointment Details */}
                  {appointment ? (
                    <div className="flex-1 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                          <FiUsers className="w-5 h-5 text-gray-600" />
                        </div>
                        <div>
                          <p className="font-semibold">{appointment.patient?.name}</p>
                          <p className="text-sm opacity-75">
                            {appointment.appointmentType} • {appointment.reason?.slice(0, 50)}...
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium capitalize">{appointment.status}</span>
                        <Link
                          to={`/appointments/${appointment._id}`}
                          className="btn-secondary text-sm py-1.5"
                        >
                          <FiUser className="w-4 h-4 mr-1" />
                          View
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 text-gray-400 text-sm italic">
                      No appointment scheduled
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Summary */}
        <div className="mt-6 pt-6 border-t grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary-600">{appointments.length}</p>
            <p className="text-sm text-gray-500">Total Appointments</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-success-600">
              {appointments.filter((a) => a.status === 'confirmed').length}
            </p>
            <p className="text-sm text-gray-500">Confirmed</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-warning-600">
              {appointments.filter((a) => a.status === 'pending').length}
            </p>
            <p className="text-sm text-gray-500">Pending</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-danger-600">
              {appointments.filter((a) => a.status === 'cancelled').length}
            </p>
            <p className="text-sm text-gray-500">Cancelled</p>
          </div>
        </div>
      </div>

      {/* Patient List for the Day */}
      {appointments.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Patient List</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Type</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments
                  .sort((a, b) => a.appointmentTime.localeCompare(b.appointmentTime))
                  .map((appointment) => (
                    <tr key={appointment._id}>
                      <td className="font-medium">{appointment.appointmentTime}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <FiUsers className="w-4 h-4 text-gray-400" />
                          {appointment.patient?.name}
                        </div>
                      </td>
                      <td className="capitalize">{appointment.appointmentType}</td>
                      <td className="max-w-xs truncate">{appointment.reason}</td>
                      <td>
                        <span
                          className={`badge badge-${
                            appointment.status === 'confirmed'
                              ? 'success'
                              : appointment.status === 'pending'
                              ? 'warning'
                              : appointment.status === 'cancelled'
                              ? 'danger'
                              : 'primary'
                          }`}
                        >
                          {appointment.status}
                        </span>
                      </td>
                      <td>
                        <Link
                          to={`/appointments/${appointment._id}`}
                          className="text-primary-600 hover:underline text-sm"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorSchedule;
