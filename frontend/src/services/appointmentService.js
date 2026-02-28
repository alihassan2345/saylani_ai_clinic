import api from './api';

export const appointmentService = {
  /**
   * Get all appointments
   * @param {Object} params - Query parameters
   * @returns {Promise}
   */
  getAppointments: (params = {}) => {
    return api.get('/appointments', { params });
  },

  /**
   * Get single appointment
   * @param {string} id
   * @returns {Promise}
   */
  getAppointment: (id) => {
    return api.get(`/appointments/${id}`);
  },

  /**
   * Create new appointment
   * @param {Object} appointmentData
   * @returns {Promise}
   */
  createAppointment: (appointmentData) => {
    return api.post('/appointments', appointmentData);
  },

  /**
   * Update appointment
   * @param {string} id
   * @param {Object} appointmentData
   * @returns {Promise}
   */
  updateAppointment: (id, appointmentData) => {
    return api.put(`/appointments/${id}`, appointmentData);
  },

  /**
   * Cancel appointment
   * @param {string} id
   * @param {string} reason - Cancellation reason
   * @returns {Promise}
   */
  cancelAppointment: (id, reason = '') => {
    return api.delete(`/appointments/${id}`, { data: { cancellationReason: reason } });
  },

  /**
   * Complete appointment
   * @param {string} id
   * @param {Object} completionData
   * @returns {Promise}
   */
  completeAppointment: (id, completionData = {}) => {
    return api.post(`/appointments/${id}/complete`, completionData);
  },

  /**
   * Get doctor's schedule
   * @param {string} doctorId
   * @param {string} date
   * @returns {Promise}
   */
  getDoctorSchedule: (doctorId, date) => {
    return api.get(`/appointments/schedule/${doctorId}`, { params: { date } });
  },

  /**
   * Get appointment statistics
   * @param {Object} params
   * @returns {Promise}
   */
  getAppointmentStats: (params = {}) => {
    return api.get('/appointments/stats', { params });
  },
};

export default appointmentService;
