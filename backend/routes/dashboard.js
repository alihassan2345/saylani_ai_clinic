import express from 'express';
import {
  getDashboardData,
  updateSubscription,
  getAllUsersForManagement,
  deleteUser,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Get dashboard data based on role
router.get('/:role', getDashboardData);

// Admin-only routes
router.get('/users/manage', authorize('admin'), getAllUsersForManagement);
router.put('/users/:id/subscription', authorize('admin'), updateSubscription);
router.delete('/users/:id', authorize('admin'), deleteUser);

export default router;
