import express from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  updatePassword,
  refreshToken,
  logout,
  getUserById,
  getAllUsers,
  updateUser,
  deleteUser,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import {
  registerValidator,
  loginValidator,
  updateUserValidator,
} from '../utils/validators.js';

const router = express.Router();

// Public routes
router.post('/register', registerValidator, register);
router.post('/login', loginValidator, login);
router.post('/refresh', refreshToken);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/updatepassword', protect, updatePassword);
router.post('/logout', protect, logout);

// Admin-only routes
router.get('/users', protect, authorize('admin'), getAllUsers);
router.get('/users/:id', protect, authorize('admin'), getUserById);
router.put('/users/:id', protect, authorize('admin'), updateUserValidator, updateUser);
router.delete('/users/:id', protect, authorize('admin'), deleteUser);

export default router;
