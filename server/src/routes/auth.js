const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const githubService = require('../services/githubService');
const encryption = require('../utils/encryption');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL;
const JWT_SECRET = process.env.JWT_SECRET || 'paddock_super_secret_jwt_key_2026_safe';
const DEMO_MODE = process.env.DEMO_MODE === 'true';

/**
 * GET /auth/github
 * Redirect to GitHub OAuth consent page
 */
router.get('/github', (req, res) => {
  if (DEMO_MODE) {
    // In Demo Mode, immediately redirect to callback with a mock code
    console.log('[Demo] Redirecting directly to OAuth callback simulator.');
    return res.redirect(`/auth/github/callback?code=demo_oauth_code`);
  }

  const redirectUrl = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&scope=repo%20workflow&redirect_uri=${encodeURIComponent(GITHUB_CALLBACK_URL)}`;
  res.redirect(redirectUrl);
});

/**
 * GET /auth/github/callback
 * Handle GitHub callback and establish session
 */
router.get('/github/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: 'OAuth code missing from callback.' });
  }

  try {
    // 1. Get access token from GitHub
    const accessToken = await githubService.getOAuthToken(code);
    
    // 2. Fetch user profile information
    const profile = await githubService.getUserProfile(accessToken);
    
    // 3. Encrypt access token at rest
    const encryptedTokenObj = encryption.encrypt(accessToken);
    
    // 4. Find or create user in DB
    let user = await User.findOne({ githubId: profile.githubId });
    if (!user) {
      user = new User({
        githubId: profile.githubId,
        username: profile.username,
        avatar: profile.avatar,
        accessTokenEncrypted: encryptedTokenObj.encryptedValue,
        accessTokenIv: encryptedTokenObj.iv
      });
    } else {
      // Update tokens and metadata if already exists
      user.username = profile.username;
      user.avatar = profile.avatar;
      user.accessTokenEncrypted = encryptedTokenObj.encryptedValue;
      user.accessTokenIv = encryptedTokenObj.iv;
    }
    
    await user.save();
    
    // 5. Generate JWT for cookie session
    const jwtToken = jwt.sign(
      { userId: user._id, githubId: user.githubId, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    // 6. Store JWT in HTTP-Only secure cookie
    res.cookie('paddock_session', jwtToken, {
      httpOnly: true,
      secure: false, // Set to true if running over HTTPS in production
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/'
    });
    
    // 7. Redirect to Frontend application
    const redirectTarget = DEMO_MODE 
      ? 'http://localhost:5173/dashboard' 
      : 'http://localhost:5173/dashboard';
    
    res.redirect(redirectTarget);
  } catch (err) {
    console.error('OAuth Callback failure:', err);
    res.status(500).send(`OAuth processing error: ${err.message}`);
  }
});

/**
 * POST /auth/logout
 * Terminate user session
 */
router.post('/logout', (req, res) => {
  res.clearCookie('paddock_session', { path: '/' });
  res.json({ success: true, message: 'Logged out successfully.' });
});

/**
 * GET /auth/me
 * Retrieve profile of authenticated user
 */
router.get('/me', authMiddleware, (req, res) => {
  res.json({
    authenticated: true,
    user: {
      id: req.user._id,
      githubId: req.user.githubId,
      username: req.user.username,
      avatar: req.user.avatar
    }
  });
});

module.exports = router;
