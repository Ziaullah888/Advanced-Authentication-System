const userModel = require('../models/user.model');
const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sessionModel = require('../models/session.model');
const { sendEmail } = require('../services/email.service');
const { generateOTP, getOTPHtml } = require('../utils/utils');
const otpModel = require('../models/otp.model');

// Registration
const registerUser = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { username, email, password } = req.body;

    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const newUser = new userModel({
      username,
      email,
      password,
    });
    await newUser.save();

    // Generate OTP and save to DB
    const OTP = generateOTP();
    const html = getOTPHtml(OTP);

    const otpHash = crypto.createHash('sha256').update(OTP).digest('hex');

    await otpModel.create({
      email,
      user: newUser._id,
      otpHash,
    });

    // send OTP email
    await sendEmail(email, 'OTP Verification', `Your OTP is: ${OTP}`, html);

    // token generation
    const refreshToken = newUser.generateRefreshToken();

    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    await sessionModel.create({
      user: newUser._id,
      refreshTokenHash,
      ip: req.ip,
      userAgent: req.headers['user-agent'] || 'unknown',
    });

    const accessToken = newUser.generateAccessToken();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      newUser: {
        id: newUser._id,
        username: newUser.username,
        verified: newUser.verified,
      },
      accessToken,
    });
  } catch (error) {
    console.error('Error registering user:', error);
    res
      .status(500)
      .json({ message: 'Error registering user', error: error.message });
  }
};

// Login
const loginUser = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { email, password } = req.body;

    const user = await userModel
      .findOne({ email })
      .select('+password loginAttempts lockUntil verified');

    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // check if email is verified
    if (!user.verified) {
      return res.status(403).json({ message: 'Email not verified' });
    }

    // check if account is locked
    if (user.isLocked) {
      const remainingLockTime = Math.ceil(
        (user.lockUntil - Date.now()) / 60000
      );
      return res.status(403).json({
        message: `Account is locked. Try again in ${remainingLockTime} minutes.`,
      });
    }

    // check Password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await user.incrementLoginAttempts();
      console.log(
        `Invalid login attempt for user ${email}. Attempts: ${user.loginAttempts}`
      );
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // reset login attempts on successful login
    await user.resetLoginAttempts();

    // Tokens
    const refreshToken = user.generateRefreshToken();

    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    const session = await sessionModel.create({
      user: user._id,
      refreshTokenHash,
      ip: req.ip,
      userAgent: req.headers['user-agent'] || 'unknown',
    });

    const accessToken = user.generateAccessToken();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      user: {
        id: user._id,
        verified: user.verified,
      },
      accessToken,
      success: true,
      message: 'User logged in successfully',
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error logging in user', error: error.message });
  }
};

// Get current user
const getMe = async (req, res) => {
  const user = req.user;
  res.status(200).json({
    id: user._id,
    username: user.username,
    email: user.email,
  });
};

// refresh token
const refreshTokenHandler = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token missing' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await userModel.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const newAccessToken = user.generateAccessToken();
    const newRefreshToken = user.generateRefreshToken();

    const newRefreshTokenHash = crypto
      .createHash('sha256')
      .update(newRefreshToken)
      .digest('hex');

    session.refreshTokenHash = newRefreshTokenHash;
    await session.save();

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      accessToken: newAccessToken,
      success: true,
      message: 'Token refreshed successfully',
    });
  } catch (error) {
    console.error('Error refreshing token:', error);
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
};

// Logout
const logout = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token missing' });
  }

  const refreshTokenHash = crypto
    .createHash('sha256')
    .update(refreshToken)
    .digest('hex');

  try {
    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false,
    });
    if (!session) {
      return res.status(400).json({ message: 'Invalid session' });
    }

    session.revoked = true;
    await session.save();

    res.clearCookie('refreshToken');
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({
      message: 'Error logging out',
      error: error.message,
    });
  }
};

const logoutAllSessions = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token missing' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    await sessionModel.updateMany(
      { user: decoded.id, revoked: false },
      { revoked: true }
    );
    res.clearCookie('refreshToken');
    res.status(200).json({ message: 'All sessions logged out successfully' });
  } catch (error) {
    res.status(500).json({
      message: 'Error logging out all sessions',
      error: error.message,
    });
  }
};

// verify email
const verifyEmail = async (req, res) => {
  const { email, otp } = req.body;

  if (!otp) {
    return res.status(400).json({ message: 'OTP is required' });
  }

  const otpHash = crypto
    .createHash('sha256')
    .update(otp.toString())
    .digest('hex');

  try {
    const otpRecord = await otpModel
      .findOne({ email, otpHash })
      .sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Expiry check
    if (otpRecord.expiresAt < Date.now()) {
      return res.status(400).json({ message: 'OTP expired' });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    //  Already verified check
    if (user.verified) {
      return res.status(400).json({ message: 'User already verified' });
    }

    user.verified = true;
    await user.save();

    await otpModel.deleteMany({ email });

    res.status(200).json({
      user: {
        id: user._id,
        verified: user.verified,
      },
      message: 'Email verified successfully',
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error verifying email',
      error: error.message,
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  refreshTokenHandler,
  logout,
  logoutAllSessions,
  verifyEmail,
};
