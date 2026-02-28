import { SUBSCRIPTION_PLANS, PLAN_FEATURES, MESSAGES } from '../utils/constants.js';
import User from '../models/User.js';

/**
 * Check if user's subscription plan has access to a feature
 * @param {string} feature - Feature name to check
 * @returns {Function} Express middleware
 */
export const checkFeatureAccess = (feature) => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    try {
      // Get fresh user data
      const user = await User.findById(req.user._id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: MESSAGES.NOT_FOUND,
          error: 'User not found',
        });
      }

      const plan = user.subscriptionPlan || SUBSCRIPTION_PLANS.FREE;
      const features = PLAN_FEATURES[plan];

      // Check if feature is enabled for the plan
      if (feature && features[feature] === false) {
        return res.status(403).json({
          success: false,
          message: MESSAGES.FORBIDDEN,
          error: `Feature '${feature}' is not available in your current plan. Please upgrade to access this feature.`,
          currentPlan: plan,
          requiredFeature: feature,
        });
      }

      // Attach subscription info to request
      req.subscription = {
        plan,
        features,
        isActive: user.isSubscriptionActive,
        expiryDate: user.subscriptionExpiry,
      };

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: MESSAGES.SERVER_ERROR,
        error: error.message,
      });
    }
  };
};

/**
 * Check subscription plan limits
 * @param {string} resourceType - Type of resource to check limit for
 * @param {Function} getCountFn - Function to get current count of resources
 * @returns {Function} Express middleware
 */
export const checkPlanLimit = (resourceType, getCountFn) => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    try {
      const user = await User.findById(req.user._id);
      const plan = user.subscriptionPlan || SUBSCRIPTION_PLANS.FREE;
      const features = PLAN_FEATURES[plan];

      // Get the limit for this resource type
      const limitKey = `max${resourceType.charAt(0).toUpperCase() + resourceType.slice(1)}`;
      const limit = features[limitKey] || Infinity;

      if (getCountFn) {
        const currentCount = await getCountFn(user._id);

        if (currentCount >= limit) {
          return res.status(403).json({
            success: false,
            message: MESSAGES.FORBIDDEN,
            error: `You have reached your plan limit for ${resourceType}. Current: ${currentCount}, Limit: ${limit}. Please upgrade your plan.`,
            currentPlan: plan,
            currentCount,
            limit,
          });
        }
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: MESSAGES.SERVER_ERROR,
        error: error.message,
      });
    }
  };
};

/**
 * Check if subscription is active
 * @returns {Function} Express middleware
 */
export const checkSubscriptionActive = () => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    try {
      const user = await User.findById(req.user._id);

      if (!user.isSubscriptionActive) {
        return res.status(403).json({
          success: false,
          message: MESSAGES.FORBIDDEN,
          error: 'Your subscription is not active. Please renew to continue.',
          subscriptionActive: false,
        });
      }

      // Check if subscription has expired
      if (user.subscriptionExpiry && new Date() > user.subscriptionExpiry) {
        return res.status(403).json({
          success: false,
          message: MESSAGES.FORBIDDEN,
          error: 'Your subscription has expired. Please renew to continue.',
          subscriptionActive: false,
          expiredAt: user.subscriptionExpiry,
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: MESSAGES.SERVER_ERROR,
        error: error.message,
      });
    }
  };
};

/**
 * Upgrade plan requirement middleware
 * Redirects free users to upgrade page
 * @returns {Function} Express middleware
 */
export const requireProPlan = () => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    try {
      const user = await User.findById(req.user._id);

      if (user.subscriptionPlan === SUBSCRIPTION_PLANS.FREE) {
        return res.status(403).json({
          success: false,
          message: MESSAGES.FORBIDDEN,
          error: 'This feature is only available for Pro plan users. Please upgrade your plan.',
          currentPlan: SUBSCRIPTION_PLANS.FREE,
          requiredPlan: SUBSCRIPTION_PLANS.PRO,
          upgradeRequired: true,
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: MESSAGES.SERVER_ERROR,
        error: error.message,
      });
    }
  };
};

export default {
  checkFeatureAccess,
  checkPlanLimit,
  checkSubscriptionActive,
  requireProPlan,
};
