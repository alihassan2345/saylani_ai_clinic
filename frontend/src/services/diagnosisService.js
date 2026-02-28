import api from './api';

export const diagnosisService = {
  /**
   * AI Symptom Checker
   * @param {Object} symptomData
   * @returns {Promise}
   */
  symptomChecker: (symptomData) => {
    return api.post('/diagnosis/symptom-checker', symptomData);
  },

  /**
   * Get diagnosis history
   * @param {Object} params
   * @returns {Promise}
   */
  getDiagnosisHistory: (params = {}) => {
    return api.get('/diagnosis/history', { params });
  },

  /**
   * Get single diagnosis
   * @param {string} id
   * @returns {Promise}
   */
  getDiagnosis: (id) => {
    return api.get(`/diagnosis/${id}`);
  },

  /**
   * Update diagnosis review
   * @param {string} id
   * @param {Object} reviewData
   * @returns {Promise}
   */
  updateDiagnosisReview: (id, reviewData) => {
    return api.put(`/diagnosis/${id}/review`, reviewData);
  },

  /**
   * Get diagnosis statistics
   * @param {Object} params
   * @returns {Promise}
   */
  getDiagnosisStats: (params = {}) => {
    return api.get('/diagnosis/stats', { params });
  },

  /**
   * Get high-risk diagnoses
   * @param {Object} params
   * @returns {Promise}
   */
  getHighRiskDiagnoses: (params = {}) => {
    return api.get('/diagnosis/high-risk', { params });
  },
};

export default diagnosisService;
