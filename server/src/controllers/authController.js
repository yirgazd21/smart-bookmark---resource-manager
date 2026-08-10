const crypto = require('crypto');
const axios = require('axios');
const User = require('../models/User');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');

// Cookie options helper
const getCookieOptions = () => {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
  };
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { username, email, password, preferences } = req.body;

    // Check if user already exists (by email or username)
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      const error = new Error('Email is already registered');
      error.statusCode = 400;
      error.code = 'EMAIL_EXISTS';
      return next(error);
    }

    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      const error = new Error('Username is already taken');
      error.statusCode = 400;
      error.code = 'USERNAME_EXISTS';
      return next(error);
    }

    // Create user
    const user = await User.create({
      username,
      email,
      password,
      preferences: preferences || []
    });

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Set refresh token in secure HTTP-only cookie
    res.cookie('refreshToken', refreshToken, getCookieOptions());

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        accessToken,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user by email or username
    const user = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: email }]
    }).select('+password');

    if (!user) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      return next(error);
    }

    // Check password match
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      return next(error);
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Set refresh token in cookie
    res.cookie('refreshToken', refreshToken, getCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        accessToken,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Log user out / clear cookie
// @route   POST /api/auth/logout
// @access  Private
const logout = async (req, res, next) => {
  try {
    res.cookie('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      expires: new Date(0) // Expire immediately
    });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const me = async (req, res, next) => {
  try {
    // req.user is attached by protect middleware
    res.status(200).json({
      success: true,
      data: {
        user: {
          id: req.user._id,
          username: req.user.username,
          email: req.user.email,
          role: req.user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public
const refresh = async (req, res, next) => {
  try {
    // Parse cookies manually to extract refresh token
    const cookies = req.headers.cookie
      ? Object.fromEntries(
          req.headers.cookie.split('; ').map((c) => {
            const split = c.split('=');
            return [split[0], split.slice(1).join('=')];
          })
        )
      : {};

    const refreshToken = cookies.refreshToken || req.body.refreshToken;

    if (!refreshToken) {
      const error = new Error('Refresh token is required');
      error.statusCode = 400;
      error.code = 'REFRESH_TOKEN_REQUIRED';
      return next(error);
    }

    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      const error = new Error('Invalid or expired refresh token');
      error.statusCode = 401;
      error.code = 'INVALID_REFRESH_TOKEN';
      return next(error);
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 404;
      error.code = 'USER_NOT_FOUND';
      return next(error);
    }

    // Generate new access token
    const accessToken = generateAccessToken(user);

    res.status(200).json({
      success: true,
      data: {
        accessToken
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password - Request reset link
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      const error = new Error('Please provide an email address');
      error.statusCode = 400;
      error.code = 'EMAIL_REQUIRED';
      return next(error);
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // Security best practice: return success status to avoid email enumeration attacks
      return res.status(200).json({
        success: true,
        message: 'If the email exists, a password reset link has been sent.'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    // Hash token to set in DB
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = Date.now() + 60 * 60 * 1000; // 1 hour expiration
    await user.save();

    // Create recovery url pointing to client
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

    const message = `You are receiving this email because you (or someone else) requested a password reset for your SmartBookmark account.
Please click on the link below, or paste it into your browser to reset your password:

${resetUrl}

This link is valid for 1 hour. If you did not request this, please ignore this email.`;

    const { sendEmail } = require('../services/mailService');
    try {
      await sendEmail({
        to: user.email,
        subject: 'SmartBookmark Password Reset Request',
        text: message
      });

      res.status(200).json({
        success: true,
        message: 'Password reset link sent successfully.'
      });
    } catch (err) {
      user.resetPasswordToken = null;
      user.resetPasswordExpire = null;
      await user.save();

      console.error('[Auth] Mail delivery failed:', err.message);
      const error = new Error('Email could not be sent. Please try again later.');
      error.statusCode = 500;
      error.code = 'EMAIL_SEND_FAILED';
      return next(error);
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password using token
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { password } = req.body;
    const { token } = req.params;

    if (!password || password.length < 6) {
      const error = new Error('Password must be at least 6 characters long');
      error.statusCode = 400;
      error.code = 'PASSWORD_MIN_LENGTH';
      return next(error);
    }

    // Hash parameter token to look up match in DB
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      const error = new Error('Invalid or expired reset token');
      error.statusCode = 400;
      error.code = 'INVALID_RESET_TOKEN';
      return next(error);
    }

    // Assign new password (will trigger pre-save hook)
    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();

    // Authenticate session immediately
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    res.cookie('refreshToken', refreshToken, getCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Password reset successful',
      data: {
        accessToken,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate with Google OAuth ID Token
// @route   POST /api/auth/google
// @access  Public
const googleLogin = async (req, res, next) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      const error = new Error('Google credential ID Token is required');
      error.statusCode = 400;
      error.code = 'TOKEN_REQUIRED';
      return next(error);
    }

    // Verify token validity directly with Google API
    let verificationResponse;
    try {
      verificationResponse = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    } catch (err) {
      console.error('[Auth] Google tokeninfo lookup failed:', err.message);
      const error = new Error('Invalid Google credential token');
      error.statusCode = 400;
      error.code = 'INVALID_GOOGLE_TOKEN';
      return next(error);
    }

    const payload = verificationResponse.data;
    const { email, sub: googleId, name } = payload;

    if (!email) {
      const error = new Error('Google account is missing an email address');
      error.statusCode = 400;
      error.code = 'EMAIL_REQUIRED';
      return next(error);
    }

    // Search by googleId or registered email
    let user = await User.findOne({
      $or: [
        { googleId },
        { email: email.toLowerCase().trim() }
      ]
    });

    if (!user) {
      // Create a clean default username
      let baseUsername = (name || email.split('@')[0])
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 15);

      let username = baseUsername;
      let usernameExists = await User.findOne({ username });
      let counter = 1;
      while (usernameExists) {
        username = `${baseUsername}${counter}`;
        usernameExists = await User.findOne({ username });
        counter++;
      }

      // Create new social account
      user = await User.create({
        username,
        email: email.toLowerCase().trim(),
        googleId,
        role: 'USER',
        preferences: []
      });
    } else if (!user.googleId) {
      // Link Google ID to existing password account matching this email
      user.googleId = googleId;
      await user.save();
    }

    // Issue tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    res.cookie('refreshToken', refreshToken, getCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Authenticated with Google successfully',
      data: {
        accessToken,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  me,
  refresh,
  forgotPassword,
  resetPassword,
  googleLogin
};
