import User from '../models/User.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { MESSAGES, USER_ROLES, SUBSCRIPTION_PLANS } from '../utils/constants.js';

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;

  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    throw createError(400, 'User with this email already exists');
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role: role || USER_ROLES.PATIENT,
    phone,
    subscriptionPlan: SUBSCRIPTION_PLANS.FREE,
  });

  // Generate tokens
  const token = user.generateAuthToken();
  const refreshToken = user.generateRefreshToken();

  res.status(201).json({
    success: true,
    message: MESSAGES.CREATED,
    data: {
      user: user.getPublicProfile(),
      token,
      refreshToken,
    },
  });
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate email and password
  if (!email || !password) {
    throw createError(400, 'Please provide email and password');
  }

  // Check for user (include password for comparison)
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw createError(401, 'Invalid credentials');
  }

  // Check if password matches
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    throw createError(401, 'Invalid credentials');
  }

  // Check if user is active
  if (!user.isActive) {
    throw createError(401, 'Account is deactivated. Please contact support.');
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  // Generate tokens
  const token = user.generateAuthToken();
  const refreshToken = user.generateRefreshToken();

  res.status(200).json({
    success: true,
    message: MESSAGES.SUCCESS,
    data: {
      user: user.getPublicProfile(),
      token,
      refreshToken,
    },
  });
});

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  res.status(200).json({
    success: true,
    data: user.getPublicProfile(),
  });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, bio, avatar } = req.body;

  const user = await User.findById(req.user._id);

  if (user) {
    user.name = name || user.name;
    user.phone = phone || user.phone;
    user.bio = bio || user.bio;
    user.avatar = avatar || user.avatar;

    // Doctor-specific fields
    if (user.role === USER_ROLES.DOCTOR) {
      user.specialization = req.body.specialization || user.specialization;
      user.consultationFee = req.body.consultationFee || user.consultationFee;
      user.availability = req.body.availability || user.availability;
    }

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      message: MESSAGES.UPDATED,
      data: updatedUser.getPublicProfile(),
    });
  } else {
    throw createError(404, 'User not found');
  }
});

/**
 * @desc    Update password
 * @route   PUT /api/auth/updatepassword
 * @access  Private
 */
export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw createError(400, 'Please provide current and new password');
  }

  const user = await User.findById(req.user._id).select('+password');

  // Check current password
  const isMatch = await user.comparePassword(currentPassword);

  if (!isMatch) {
    throw createError(401, 'Current password is incorrect');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // Generate new token
  const token = user.generateAuthToken();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
    data: { token },
  });
});

/**
 * @desc    Refresh access token
 * @route   POST /api/auth/refresh
 * @access  Public (requires refresh token)
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw createError(400, 'Refresh token is required');
  }

  const jwt = await import('jsonwebtoken');
  const decoded = jwt.default.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

  const user = await User.findById(decoded.id);

  if (!user || !user.isActive) {
    throw createError(401, 'Invalid refresh token');
  }

  const newToken = user.generateAuthToken();
  const newRefreshToken = user.generateRefreshToken();

  res.status(200).json({
    success: true,
    data: {
      token: newToken,
      refreshToken: newRefreshToken,
    },
  });
});

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = asyncHandler(async (req, res) => {
  // In a real app, you might want to blacklist the token
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * @desc    Get user by ID
 * @route   GET /api/auth/users/:id
 * @access  Private (Admin only)
 */
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw createError(404, 'User not found');
  }

  res.status(200).json({
    success: true,
    data: user.getPublicProfile(),
  });
});

/**
 * @desc    Get all users
 * @route   GET /api/auth/users
 * @access  Private (Admin only)
 */
export const getAllUsers = asyncHandler(async (req, res) => {
  const { role, subscriptionPlan, isActive, page = 1, limit = 10, sort = 'createdAt', order = 'desc' } = req.query;

  // Build query
  const query = {};
  if (role) query.role = role;
  if (subscriptionPlan) query.subscriptionPlan = subscriptionPlan;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  // Pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Sort
  const sortOptions = { [sort]: order === 'asc' ? 1 : -1 };

  const users = await User.find(query)
    .select('-password')
    .sort(sortOptions)
    .limit(parseInt(limit))
    .skip(skip);

  const total = await User.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

/**
 * @desc    Update user (Admin)
 * @route   PUT /api/auth/users/:id
 * @access  Private (Admin only)
 */
export const updateUser = asyncHandler(async (req, res) => {
  const { name, email, role, phone, isActive, subscriptionPlan } = req.body;

  let user = await User.findById(req.params.id);

  if (!user) {
    throw createError(404, 'User not found');
  }

  user.name = name || user.name;
  user.email = email || user.email;
  user.role = role || user.role;
  user.phone = phone || user.phone;
  user.isActive = isActive !== undefined ? isActive : user.isActive;
  user.subscriptionPlan = subscriptionPlan || user.subscriptionPlan;

  user = await user.save();

  res.status(200).json({
    success: true,
    message: MESSAGES.UPDATED,
    data: user.getPublicProfile(),
  });
});

/**
 * @desc    Delete user
 * @route   DELETE /api/auth/users/:id
 * @access  Private (Admin only)
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw createError(404, 'User not found');
  }

  // Prevent self-deletion
  if (user._id.toString() === req.user._id.toString()) {
    throw createError(400, 'You cannot delete your own account');
  }

  await user.deleteOne();

  res.status(200).json({
    success: true,
    message: MESSAGES.DELETED,
  });
});

export default {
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
};
