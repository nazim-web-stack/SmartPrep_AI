const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'smartprep_jwt_secret_key_2026');
      
      req.user = await User.findById(decoded.id).select('-passwordHash');
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User belonging to this token no longer exists' });
      }
      return next();
    } catch (err) {
      console.error('JWT Token Verification Error:', err.message);
      return res.status(401).json({ success: false, message: 'Session expired or invalid token. Please log in again.' });
    }
  }

  return res.status(401).json({ success: false, message: 'Not authorized. No Bearer token provided.' });
};

module.exports = { protect };
