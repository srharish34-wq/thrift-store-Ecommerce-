const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

// Register
router.post('/register', authController.register);

// Send OTP
router.post('/send-otp', authController.sendOTP);

// Verify OTP & Login
router.post('/verify-otp', authController.verifyOTP);

// Get Profile (Protected)
router.get('/profile', auth, authController.getProfile);

module.exports = router;