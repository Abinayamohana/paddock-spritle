const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'paddock_super_secret_jwt_key_2026_safe';
const DEMO_MODE = process.env.DEMO_MODE === 'true';

async function authMiddleware(req, res, next) {
  const token = req.cookies.paddock_session;

  if (!token) {
    if (DEMO_MODE) {
      // Auto-provision a mock developer session
      try {
        let user = await User.findOne({ githubId: '9999999' });
        if (!user) {
          user = new User({
            githubId: '9999999',
            username: 'paddock-developer',
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
            accessTokenEncrypted: 'a364be10db8d052b61ef0a4a82c4f691234a56b7cd8e9f0a1b2c3d4e',
            accessTokenIv: '9f874251a364be10db8d052b61ef0a4'
          });
          await user.save();
        }
        req.user = user;
        return next();
      } catch (err) {
        console.error('Demo user auto-provisioning failed:', err);
      }
    }
    return res.status(401).json({ error: 'Access denied. Authentication required.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }
    
    req.user = user;
    next();
  } catch (err) {
    if (DEMO_MODE) {
      // Fallback to demo user if JWT is expired/invalid locally
      const user = await User.findOne({ githubId: '9999999' });
      if (user) {
        req.user = user;
        return next();
      }
    }
    return res.status(401).json({ error: 'Authentication token is invalid or expired.' });
  }
}

module.exports = authMiddleware;
