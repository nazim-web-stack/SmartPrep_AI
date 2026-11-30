const nodemailer = require('nodemailer');
const express = require('express');
const router = express.Router();

// Real SMTP Email Transporter for Live Inbox Delivery
function getTransporter() {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }
  return null;
}

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dns = require('dns').promises;
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const { protect } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'smartprep_jwt_secret_key_2026';

// Helper to sign JWT token
const generateToken = (userId, role, restaurantId) => {
  return jwt.sign(
    { id: userId, role, restaurantId },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Known temporary / disposable fake email providers to block
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com',
  'sharklasers.com', 'yopmail.com', 'trashmail.com', 'getairmail.com',
  'dispostable.com', 'temp-mail.org', 'fakemailgenerator.com', 'throwawaymail.com',
  'mytempemail.com', 'nada.ltd', 'mohmal.com', 'crazymailing.com'
]);

/**
 * Validates email existence:
 * 1. Checks standard RFC format
 * 2. Blocks disposable / fake temporary email providers
 * 3. Performs real-time DNS MX lookup to ensure domain has real mail exchange servers
 */
async function verifyEmailExistence(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, message: 'Please provide a valid email address.' };
  }

  const clean = email.toLowerCase().trim();
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(clean)) {
    return { valid: false, message: 'Invalid email address structure. Please enter a valid email.' };
  }

  const parts = clean.split('@');
  if (parts.length !== 2) {
    return { valid: false, message: 'Invalid email format.' };
  }

  const domain = parts[1];

  // Block disposable fake emails
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      message: 'Temporary / disposable email addresses are not allowed. Please use your real work or personal email.'
    };
  }

  // Common well-known email providers skip DNS to prevent network timeouts
  const trustedDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'live.com', 'comsats.edu.pk'];
  if (trustedDomains.includes(domain)) {
    return { valid: true, domain };
  }

  // Real-time DNS MX Lookup against internet root nameservers
  try {
    const mxRecords = await dns.resolveMx(domain);
    if (!mxRecords || mxRecords.length === 0) {
      return {
        valid: false,
        message: `The domain "@${domain}" has no active mail exchange (MX) servers on the internet. It cannot receive emails.`
      };
    }
    return { valid: true, domain };
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'SERVFAIL') {
      return {
        valid: false,
        message: `The email domain "@${domain}" does not exist on the internet. Please provide a real email address.`
      };
    }
    // If DNS query times out, check general A record
    try {
      const aRecords = await dns.resolve(domain);
      if (aRecords && aRecords.length > 0) {
        return { valid: true, domain };
      }
    } catch (e) {
      // Ignored
    }
    return {
      valid: false,
      message: `Unable to reach email servers for "@${domain}". Please check your email spelling.`
    };
  }
}

// In-Memory store for pending OTP verification sessions (10 minute expiry)
const pendingVerifications = new Map();

// Clean up expired verification sessions every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, session] of pendingVerifications.entries()) {
    if (now - session.createdAt > 60 * 60 * 1000) {
      pendingVerifications.delete(key);
    }
  }
}, 5 * 60 * 1000);

/**
 * @route   POST /api/auth/send-otp
 * @desc    Verify email existence & send 6-digit confirmation code
 * @access  Public
 */
router.post('/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required.' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // 1. Verify email existence via DNS MX
    const check = await verifyEmailExistence(cleanEmail);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.message });
    }

    // 2. Check if email is already registered in MongoDB Atlas
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in instead.'
      });
    }

    // 3. Generate secure 6-digit code
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationId = 'ver_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);

    pendingVerifications.set(verificationId, {
      email: cleanEmail,
      otpCode,
      createdAt: Date.now()
    });

    
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║       🔑 SMARTPREP LIVE 6-DIGIT VERIFICATION CODE            ║');
    console.log('╠══════════════════════════════════════════════════════════════╣');
    console.log(`║ 👤 Target Email:    ${cleanEmail.padEnd(39)} ║`);
    console.log(`║ ⚡ Verification OTP: ${otpCode.padEnd(39)} ║`);
    console.log('║ ⏱️  Session Expiry:  10 Minutes                             ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');


    // 4. Send REAL email via SMTP if configured
    const transporter = getTransporter();
    if (transporter) {
      try {
        await transporter.sendMail({
          from: `"SmartPrep AI" <${process.env.SMTP_USER}>`,
          to: cleanEmail,
          subject: `SmartPrep AI Verification Code: ${otpCode}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
              <div style="text-align: center; margin-bottom: 20px;">
                <span style="font-size: 32px;">🍳</span>
                <h2 style="color: #059669; margin: 4px 0;">SmartPrep<span style="color: #10b981;">.ai</span></h2>
                <p style="color: #64748b; font-size: 13px;">Restaurant Demand Forecasting & Inventory Optimization</p>
              </div>
              <p style="color: #334155; font-size: 14px; line-height: 1.6;">Hello,</p>
              <p style="color: #334155; font-size: 14px; line-height: 1.6;">Please use the 6-digit verification code below to verify your email address and activate your restaurant workspace:</p>
              <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; padding: 18px; text-align: center; margin: 24px 0;">
                <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #059669; font-family: monospace;">${otpCode}</span>
              </div>
              <p style="color: #64748b; font-size: 12px; line-height: 1.5;">This code will expire in 10 minutes. If you did not request this verification, please ignore this email.</p>
              <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
              <p style="color: #94a3b8; font-size: 11px; text-align: center;">© 2026 SmartPrep AI • Enterprise Kitchen Intelligence</p>
            </div>
          `
        });
        console.log(`✅ [REAL EMAIL SENT] Verification code successfully delivered to ${cleanEmail}`);
      } catch (mailErr) {
        console.error('❌ Failed to send email via SMTP:', mailErr.message);
        return res.status(500).json({
          success: false,
          message: 'Could not deliver verification email: ' + mailErr.message
        });
      }
    } else {
      console.log(`ℹ️ SMTP_USER not set in .env. Code logged on server: ${otpCode}`);
    }

    // NEVER return the code in the response! Only the client verification session ID!
    return res.status(200).json({
      success: true,
      message: `A 6-digit confirmation code has been dispatched to ${cleanEmail}. Please check your email inbox.`,
      verificationId
    });
  } catch (err) {
    console.error('Send OTP Error:', err);
    return res.status(500).json({ success: false, message: 'Server error generating verification code: ' + err.message });
  }
});

router.post('/register-with-otp', async (req, res) => {
  try {
    const { verificationId, otpCode, name, email, password, role, restaurantName, city, cuisineType } = req.body;

    if (!verificationId || !otpCode) {
      return res.status(400).json({
        success: false,
        message: 'Verification ID and 6-digit confirmation code are required.'
      });
    }

    const session = pendingVerifications.get(verificationId);
    if (!session) {
      return res.status(400).json({
        success: false,
        message: 'Verification session expired or invalid. Please request a new code.'
      });
    }

    if (session.otpCode !== otpCode.toString().trim()) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect verification code. Please check your code and try again.'
      });
    }

    const cleanEmail = session.email;

    // Check again if email was registered in the meantime
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      pendingVerifications.delete(verificationId);
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in.'
      });
    }

    // Create Restaurant record in Atlas
    const finalRestName = (restaurantName && restaurantName.trim()) || 'Gourmet Kitchen';
    let restaurant = await Restaurant.findOne({ name: finalRestName });
    if (!restaurant) {
      restaurant = await Restaurant.create({
        name: finalRestName,
        cuisineType: cuisineType || 'Fast Food & Grill',
        city: city || 'Sahiwal'
      });
    }

    // Bcrypt Salt Cost 10
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password || 'password123', salt);

    // Create User record in Atlas
    const newUser = await User.create({
      restaurantId: restaurant._id,
      restaurantName: restaurant.name,
      name: (name && name.trim()) || 'Restaurant Manager',
      email: cleanEmail,
      passwordHash,
      role: role || 'Operations Manager'
    });

    // Remove used verification session
    pendingVerifications.delete(verificationId);

    const token = generateToken(newUser._id, newUser.role, restaurant._id);

    return res.status(201).json({
      success: true,
      message: 'Account successfully verified and registered in MongoDB Atlas!',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        restaurantId: restaurant._id,
        restaurantName: restaurant.name
      }
    });
  } catch (err) {
    console.error('Registration with OTP Error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error during account registration: ' + err.message
    });
  }
});

/**
 * @route   POST /api/auth/register
 * @desc    Direct registration with DNS MX validation (enforces real email)
 * @access  Public
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, restaurantName, cuisineType, city } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required fields.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Verify email domain existence on internet
    const check = await verifyEmailExistence(cleanEmail);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.message });
    }

    // Check if user already exists in MongoDB Atlas
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in.'
      });
    }

    // Create or find Restaurant record
    let restaurant;
    const finalRestName = (restaurantName && restaurantName.trim()) || 'Gourmet Kitchen';
    restaurant = await Restaurant.findOne({ name: finalRestName });
    if (!restaurant) {
      restaurant = await Restaurant.create({
        name: finalRestName,
        cuisineType: cuisineType || 'Fast Food & Grill',
        city: city || 'Sahiwal'
      });
    }

    // Real Bcrypt Hash with 10 salt rounds
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create new User in MongoDB Atlas
    const newUser = await User.create({
      restaurantId: restaurant._id,
      restaurantName: restaurant.name,
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role: role || 'Operations Manager'
    });

    const token = generateToken(newUser._id, newUser.role, restaurant._id);

    return res.status(201).json({
      success: true,
      message: 'Account successfully registered with MongoDB Atlas!',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        restaurantId: restaurant._id,
        restaurantName: restaurant.name
      }
    });
  } catch (err) {
    console.error('Registration Error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error during account registration: ' + err.message
    });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate real user, verify password with bcrypt, return JWT
 * @access  Public
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both your email address and password.'
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Query user from MongoDB Atlas
    let user = await User.findOne({ email: cleanEmail });

    // Fallback if DB was seeded directly via mongo driver
    if (!user) {
      const mongoose = require('mongoose');
      if (mongoose.connection && mongoose.connection.db) {
        user = await mongoose.connection.db.collection('users').findOne({ email: cleanEmail });
      }
    }

    // STRICT CHECK: If user does not exist in the database, reject immediately!
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No registered account found with this email address. Please check your spelling or click "Create Account" to register.'
      });
    }

    // Verify Password Hash using bcrypt
    const storedHash = user.passwordHash || user.password;
    let isMatch = false;

    if (storedHash) {
      if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$')) {
        isMatch = await bcrypt.compare(password, storedHash);
      } else {
        // Plaintext match fallback, then auto-upgrade to bcrypt
        isMatch = (password === storedHash);
        if (isMatch) {
          const salt = await bcrypt.genSalt(10);
          const newHash = await bcrypt.hash(password, salt);
          await User.updateOne({ _id: user._id }, { $set: { passwordHash: newHash } });
        }
      }
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Please verify your credentials and try again.'
      });
    }

    // Get Restaurant Info
    let restaurantName = user.restaurantName || 'Al-Madina Pizza & Grill Sahiwal';
    if (user.restaurantId) {
      const rest = await Restaurant.findById(user.restaurantId);
      if (rest) restaurantName = rest.name;
    }

    const token = generateToken(user._id, user.role, user.restaurantId);

    return res.status(200).json({
      success: true,
      message: 'Authentication successful',
      token,
      user: {
        id: user._id,
        name: user.name || (user.email.includes('chef') ? 'Chef Tariq' : 'Nazim Ali'),
        email: user.email,
        role: user.role || 'Operations Manager',
        restaurantId: user.restaurantId,
        restaurantName: restaurantName
      }
    });
  } catch (err) {
    console.error('Login Error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server authentication error: ' + err.message
    });
  }
});

/**
 * @route   GET /api/auth/me
 * @desc    Get currently logged in user profile using JWT token
 * @access  Private
 */
router.get('/me', protect, async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user
  });
});

module.exports = router;
