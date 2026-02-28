import api from './api';

export const prescriptionService = {
  /**
   * Get all prescriptions
   * @param {Object} params - Query parameters
   * @returns {Promise}
   */
  getPrescriptions: (params = {}) => {
    return api.get('/prescriptions', { params });
  },

  /**
   * Get single prescription
   * @param {string} id
   * @returns {Promise}
   */
  getPrescription: (id) => {
    return api.get(`/prescriptions/${id}`);
  },

  /**
   * Create new prescription
   * @param {Object} prescriptionData
   * @returns {Promise}
   */
  createPrescription: (prescriptionData) => {
    return api.post('/prescriptions', prescriptionData);
  },

  /**
   * Update prescription
   * @param {string} id
   * @param {Object} prescriptionData
   * @returns {Promise}
   */
  updatePrescription: (id, prescriptionData) => {
    return api.put(`/prescriptions/${id}`, prescriptionData);
  },

  /**
   * Delete prescription
   * @param {string} id
   * @returns {Promise}
   */
  deletePrescription: (id) => {
    return api.delete(`/prescriptions/${id}`);
  },

  /**
   * Download prescription as PDF
   * @param {string} id
   * @returns {Promise}
   */
  downloadPDF: (id) => {
    return api.get(`/prescriptions/${id}/pdf`, {
      responseType: 'blob',
    });
  },

  /**
   * Get prescription statistics
   * @param {Object} params
   * @returns {Promise}
   */
  getPrescriptionStats: (params = {}) => {
    return api.get('/prescriptions/stats', { params });
  },

  /**
   * Get patient's prescriptions
   * @param {string} patientId
   * @param {Object} params
   * @returns {Promise}
   */
  getPatientPrescriptions: (patientId, params = {}) => {
    return api.get(`/prescriptions/patient/${patientId}`, { params });
  },
};

export default prescriptionService;
