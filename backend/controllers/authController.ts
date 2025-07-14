const express = require('express');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const { sendEmail } = require('./utils/nodemailer');
import crypto from 'crypto';

const router = express.Router();

// Register a new user and send OTP
router.post('/register', async (req: { body: { username: any; email: any; role: any; }; }, res: { status: (arg0: number) => { (): any; new(): any; json: { (arg0: { message: string; }): void; new(): any; }; }; }) => {
  try {
    const { username, email, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = await bcrypt.hash(otp, 10);

    // Create new user with OTP
    const user = new User({
      username,
      email,
      role,
      otp: hashedOtp,
      otpExpires: Date.now() + 10 * 60 * 1000, // 10 minutes
    });

    await user.save();

    // Send OTP via email
    const subject = 'Verify Your Email';
    const text = `Hi ${username},\n\nYour OTP for email verification is ${otp}. It is valid for 10 minutes.`;
    const html = `<h1>Email Verification</h1><p>Hi ${username},</p><p>Your OTP is <strong>${otp}</strong>. It is valid for 10 minutes.</p>`;

    await sendEmail(email, subject, text, html);

    res.status(201).json({ message: 'User registered. Please verify your email with the OTP sent.' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify OTP
router.post('/verify-otp', async (req: { body: { email: any; otp: any; }; }, res: { status: (arg0: number) => { (): any; new(): any; json: { (arg0: { message: string; }): void; new(): any; }; }; json: (arg0: { message: string; }) => void; }) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if OTP is valid and not expired
    if (!user.otp || !user.otpExpires || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: 'OTP is invalid or expired' });
    }

    // Verify OTP
    const isOtpValid = await bcrypt.compare(otp, user.otp);
    if (!isOtpValid) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    // Clear OTP fields and mark user as verified
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;