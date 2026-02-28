import api from './api';

export const patientService = {
  /**
   * Get all patients
   * @param {Object} params - Query parameters
   * @returns {Promise}
   */
  getPatients: (params = {}) => {
    return api.get('/patients', { params });
  },

  /**
   * Get single patient
   * @param {string} id
   * @returns {Promise}
   */
  getPatient: (id) => {
    return api.get(`/patients/${id}`);
  },

  /**
   * Create new patient
   * @param {Object} patientData
   * @returns {Promise}
   */
  createPatient: (patientData) => {
    return api.post('/patients', patientData);
  },

  /**
   * Update patient
   * @param {string} id
   * @param {Object} patientData
   * @returns {Promise}
   */
  updatePatient: (id, patientData) => {
    return api.put(`/patients/${id}`, patientData);
  },

  /**
   * Delete patient (soft delete)
   * @param {string} id
   * @returns {Promise}
   */
  deletePatient: (id) => {
    return api.delete(`/patients/${id}`);
  },

  /**
   * Get patient medical history
   * @param {string} id
   * @returns {Promise}
   */
  getMedicalHistory: (id) => {
    return api.get(`/patients/${id}/medical-history`);
  },

  /**
   * Add medical history entry
   * @param {string} id
   * @param {Object} historyData
   * @returns {Promise}
   */
  addMedicalHistory: (id, historyData) => {
    return api.post(`/patients/${id}/medical-history`, historyData);
  },

  /**
   * Get patient medical history timeline
   * @param {string} id
   * @param {Object} params
   * @returns {Promise}
   */
  getMedicalHistoryTimeline: (id, params = {}) => {
    return api.get(`/patients/${id}/timeline`, { params });
  },

  /**
   * Get patient statistics
   * @returns {Promise}
   */
  getPatientStats: () => {
    return api.get('/patients/stats');
  },
};

export default patientService;
