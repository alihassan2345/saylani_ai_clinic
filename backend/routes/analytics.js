import express from 'express';
import {
  getDashboardAnalytics,
  getTrends,
  getDiseaseStats,
  getDemographics,
  getDoctorPerformance,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { requireProPlan, checkFeatureAccess } from '../middleware/subscription.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Dashboard analytics (Admin, Doctor)
router.get('/dashboard', authorize('admin', 'doctor'), getDashboardAnalytics);

// Trends data (Admin, Doctor)
router.get('/trends', authorize('admin', 'doctor'), getTrends);

// Disease statistics (Admin, Doctor)
router.get('/diseases', authorize('admin', 'doctor'), getDiseaseStats);

// Demographics (Admin, Doctor)
router.get('/demographics', authorize('admin', 'doctor'), getDemographics);

// Doctor performance (Admin only)
router.get('/doctor-performance', authorize('admin'), getDoctorPerformance);

// Advanced analytics (Pro plan only)
router.get(
  '/advanced',
  authorize('admin', 'doctor'),
  requireProPlan(),
  checkFeatureAccess('advancedAnalytics'),
  (req, res) => {
    // This would return advanced analytics data
    res.json({
      success: true,
      message: 'Advanced analytics endpoint - implement predictive models here',
    });
  }
);

export default router;
