import { useState, useEffect } from 'react';
import { appointmentService } from '../../services/appointmentService';
import { FiCalendar, FiPlus, FiClock, FiCheck, FiX } from 'react-icons/fi';
import { toast } from 'react-toastify';

const APPOINTMENT_STATUS_COLORS = {
  pending: 'badge-warning',
  confirmed: 'badge-primary',
  completed: 'badge-success',
  cancelled: 'badge-danger',
  'no_show': 'badge-danger',
};

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 0 });

  useEffect(() => {
    fetchAppointments();
  }, [pagination.page, filter]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: 10,
        ...(filter !== 'all' && { status: filter }),
      };
      const response = await appointmentService.getAppointments(params);
      setAppointments(response.data.data.appointments);
      setPagination(response.data.data.pagination);
    } catch (error) {
      toast.error('Failed to fetch appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (window.confirm('Are you sure you want to cancel this appointment?')) {
      try {
        await appointmentService.cancelAppointment(id, 'Cancelled by user');
        toast.success('Appointment cancelled');
        fetchAppointments();
      } catch (error) {
        toast.error('Failed to cancel appointment');
      }
    }
  };

  const handleComplete = async (id) => {
    try {
      await appointmentService.completeAppointment(id);
      toast.success('Appointment completed');
      fetchAppointments();
    } catch (error) {
      toast.error('Failed to complete appointment');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Appointments</h1>
          <p className="page-subtitle">Schedule and manage patient appointments</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <FiPlus className="w-5 h-5 mr-2" />
          New Appointment
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="card p-2">
        <div className="flex gap-2">
          {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                filter === status
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Appointments List */}
      <div className="grid gap-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : appointments.length === 0 ? (
          <div className="card text-center py-12">
            <FiCalendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No appointments found</h3>
            <p className="text-gray-500 mt-1">Create a new appointment to get started</p>
          </div>
        ) : (
          appointments.map((appointment) => (
            <div key={appointment._id} className="card-hover card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                    <FiCalendar className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {appointment.patient?.name || 'Unknown Patient'}
                    </h3>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <FiClock className="w-4 h-4" />
                        {new Date(appointment.appointmentDate).toLocaleDateString()} at{' '}
                        {appointment.appointmentTime}
                      </span>
                      <span>•</span>
                      <span className="capitalize">{appointment.appointmentType}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge ${APPOINTMENT_STATUS_COLORS[appointment.status]}`}>
                    {appointment.status}
                  </span>
                  {appointment.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleComplete(appointment._id)}
                        className="p-2 hover:bg-success-50 rounded-lg"
                        title="Complete"
                      >
                        <FiCheck className="w-5 h-5 text-success-600" />
                      </button>
                      <button
                        onClick={() => handleCancel(appointment._id)}
                        className="p-2 hover:bg-danger-50 rounded-lg"
                        title="Cancel"
                      >
                        <FiX className="w-5 h-5 text-danger-600" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              {appointment.reason && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Reason:</span> {appointment.reason}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
            disabled={pagination.page === 1}
            className="btn-secondary disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
            disabled={pagination.page === pagination.pages}
            className="btn-secondary disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {/* New Appointment Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold">New Appointment</h2>
            </div>
            <div className="p-6">
              <p className="text-gray-500 text-center py-8">
                Appointment form would go here with fields for patient, doctor, date, time, and reason.
              </p>
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowModal(false);
                  fetchAppointments();
                }}
                className="btn-primary"
              >
                Book Appointment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
