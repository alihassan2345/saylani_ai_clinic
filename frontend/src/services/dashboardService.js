import api from './api';

export const dashboardService = {
  /**
   * Get dashboard data for specific role
   * @param {string} role - admin, doctor, receptionist, patient
   * @returns {Promise}
   */
  getDashboardData: (role) => {
    return api.get(`/dashboard/${role}`);
  },

  /**
   * Get all users for management (Admin only)
   * @param {Object} params
   * @returns {Promise}
   */
  getAllUsers: (params = {}) => {
    return api.get('/dashboard/users/manage', { params });
  },

  /**
   * Update user subscription (Admin only)
   * @param {string} userId
   * @param {string} plan
   * @returns {Promise}
   */
  updateSubscription: (userId, plan) => {
    return api.put(`/dashboard/users/${userId}/subscription`, { plan });
  },

  /**
   * Delete user (Admin only)
   * @param {string} userId
   * @returns {Promise}
   */
  deleteUser: (userId) => {
    return api.delete(`/dashboard/users/${userId}`);
  },
};

export default dashboardService;
