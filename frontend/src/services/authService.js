import api from './api';

export const authService = {
  /**
   * Login user
   * @param {string} email
   * @param {string} password
   * @returns {Promise}
   */
  login: (email, password) => {
    return api.post('/auth/login', { email, password });
  },

  /**
   * Register new user
   * @param {Object} userData
   * @returns {Promise}
   */
  register: (userData) => {
    return api.post('/auth/register', userData);
  },

  /**
   * Get current user
   * @returns {Promise}
   */
  getMe: () => {
    return api.get('/auth/me');
  },

  /**
   * Update profile
   * @param {Object} profileData
   * @returns {Promise}
   */
  updateProfile: (profileData) => {
    return api.put('/auth/profile', profileData);
  },

  /**
   * Update password
   * @param {Object} passwordData
   * @returns {Promise}
   */
  updatePassword: (passwordData) => {
    return api.put('/auth/updatepassword', passwordData);
  },

  /**
   * Logout
   * @returns {Promise}
   */
  logout: () => {
    return api.post('/auth/logout');
  },

  /**
   * Get all users (Admin only)
   * @param {Object} params
   * @returns {Promise}
   */
  getAllUsers: (params = {}) => {
    return api.get('/auth/users', { params });
  },

  /**
   * Get user by ID (Admin only)
   * @param {string} id
   * @returns {Promise}
   */
  getUserById: (id) => {
    return api.get(`/auth/users/${id}`);
  },

  /**
   * Update user (Admin only)
   * @param {string} id
   * @param {Object} userData
   * @returns {Promise}
   */
  updateUser: (id, userData) => {
    return api.put(`/auth/users/${id}`, userData);
  },

  /**
   * Delete user (Admin only)
   * @param {string} id
   * @returns {Promise}
   */
  deleteUser: (id) => {
    return api.delete(`/auth/users/${id}`);
  },
};

export default authService;
