import api from './api';

export const analyticsService = {
  /**
   * Get dashboard analytics
   * @param {Object} params
   * @returns {Promise}
   */
  getDashboard: (params = {}) => {
    return api.get('/analytics/dashboard', { params });
  },

  /**
   * Get trend data
   * @param {string} type - 'appointments', 'patients', 'prescriptions', 'revenue'
   * @param {Object} params
   * @returns {Promise}
   */
  getTrends: (type = 'appointments', params = {}) => {
    return api.get('/analytics/trends', { params: { ...params, type } });
  },

  /**
   * Get disease statistics
   * @param {Object} params
   * @returns {Promise}
   */
  getDiseaseStats: (params = {}) => {
    return api.get('/analytics/diseases', { params });
  },

  /**
   * Get demographics data
   * @param {Object} params
   * @returns {Promise}
   */
  getDemographics: (params = {}) => {
    return api.get('/analytics/demographics', { params });
  },

  /**
   * Get doctor performance metrics (Admin only)
   * @param {Object} params
   * @returns {Promise}
   */
  getDoctorPerformance: (params = {}) => {
    return api.get('/analytics/doctor-performance', { params });
  },
};

export default analyticsService;
