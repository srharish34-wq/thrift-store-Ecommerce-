const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

// Store OTPs temporarily (in production, use Redis)
const otpStore = {};

// Generate OTP
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via Email
const sendOTPEmail = async (email, otp) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Thrift Store - Login OTP',
        html: `
            <h2>Your Login OTP</h2>
            <p>Your OTP for login is: <strong>${otp}</strong></p>
            <p>Valid for 5 minutes.</p>
        `
    };

    await transporter.sendMail(mailOptions);
};

// Register User
exports.register = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = new User({
            name,
            email,
            phone,
            password: hashedPassword
        });

        await user.save();

        // Generate token
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Send OTP
exports.sendOTP = async (req, res) => {
    try {
        const { email } = req.body;

        // Generate OTP
        const otp = generateOTP();

        // Store OTP with expiry (5 minutes)
        otpStore[email] = {
            otp,
            expiry: Date.now() + 5 * 60 * 1000
        };

        // Send OTP via email
        await sendOTPEmail(email, otp);

        res.json({ message: 'OTP sent successfully to your email' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to send OTP', error: error.message });
    }
};

// Verify OTP and Login
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        // Check if OTP exists
        if (!otpStore[email]) {
            return res.status(400).json({ message: 'OTP not found or expired' });
        }

        // Check if OTP is expired
        if (Date.now() > otpStore[email].expiry) {
            delete otpStore[email];
            return res.status(400).json({ message: 'OTP expired' });
        }

        // Verify OTP
        if (otpStore[email].otp !== otp) {
            return res.status(400).json({ message: 'Invalid OTP' });
        }

        // Delete OTP after verification
        delete otpStore[email];

        // Find or create user
        let user = await User.findOne({ email });
        if (!user) {
            user = new User({
                name: email.split('@')[0],
                email,
                phone: '',
                password: await bcrypt.hash(Math.random().toString(), 10)
            });
            await user.save();
        }

        // Generate token
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get User Profile
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('-password');
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};