import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { validate as validateEmail } from 'email-validator';
import rateLimit from 'express-rate-limit';
import { OTP } from '../models/otp';
import { User } from '../models/user';


// Rate limiter for OTP requests
export const otpLimiter = rateLimit({
  windowMs: 30 * 1000, // 30 seconds
  max: 5, // Limit to 5 requests per window
  message: 'Too many OTP requests. Please try again later.',
});


// Configure Nodemailer
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EmailUser,
    pass: process.env.EmailPassword,
  },
});



// Send OTP
export const sendOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, isResend } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Email is required.' });
      return;
    }
    if (!validateEmail(email)) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }


    const existingOtp = await OTP.findOne({ email });
    if (existingOtp && isResend && Date.now() < existingOtp.createdAt.getTime() + 30 * 1000) {
      const timeLeft = Math.ceil((existingOtp.createdAt.getTime() + 30 * 1000 - Date.now()) / 1000);
      res.status(429).json({ message: `Please wait ${timeLeft} seconds before requesting a new OTP.` });
      return;
    }



    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  

    await OTP.findOneAndUpdate(
      { email },
      { email, otp, createdAt: new Date(), expiresAt },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

   

    const mailOptions = {
      from: `"SurveySoftware" <${process.env.EmailUser}>`,
      to: email,
      subject: 'Your SurveySoftware OTP Code',
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #1e40af;">Welcome to SurveySoftware!</h2>
          <p>Your one-time password (OTP) for login is:</p>
          <p style="font-size: 24px; font-weight: bold; color: #1e40af;">${otp}</p>
          <p>This OTP will expire in 5 minutes.</p>
          <p>Please enter this code to complete your login. If you didn’t request this, please ignore this email.</p>
          <p style="margin-top: 20px;">Best regards,</p>
          <p>The SurveySoftware Team</p>
          <hr style="border-top: 1px solid #e5e7eb;">
          <p style="font-size: 12px; color: #6b7280;">© ${new Date().getFullYear()} SurveySoftware. All rights reserved.</p>
        </div>
      `,
    };

    console.log('116')

    await transporter.sendMail(mailOptions);

    console.log('120')


    res.status(200).json({ message: `OTP ${isResend ? 'resent' : 'sent'} successfully!` });
    console.log('124')
  } catch (error) {
    console.error('Error sending OTP 113:', error);
    res.status(500).json({ message: 'An unexpected error occurred while sending OTP. Please try again later.' });
  }
};

// Verify OTP
export const verifyOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, otp, termsAgreed, newsletterOptIn } = req.body;

    if (!email || !otp || otp.length !== 6) {
      res.status(400).json({ message: 'Email and 6-digit OTP are required.' });
      return;
    }

    if (!termsAgreed) {
      res.status(400).json({ message: 'You must agree to the terms and privacy policies.' });
      return;
    }

    if (typeof newsletterOptIn !== 'boolean') {
      res.status(400).json({ message: 'Newsletter opt-in must be a boolean.' });
      return;
    }

    const otpRecord = await OTP.findOne({ email, otp });

    if (!otpRecord) {
      res.status(401).json({ message: 'Invalid OTP. Please try again.' });
      return;
    }

    if (otpRecord.expiresAt < new Date()) {
      await OTP.deleteOne({ email });
      res.status(401).json({ message: 'OTP has expired. Please request a new one.' });
      return;
    }

    let user = await User.findOne({ email });

    if (user) {
      user = await User.findOneAndUpdate(
        { email },
        { termsAgreed, newsletterOptIn, isSubscribed: newsletterOptIn },
        { new: true }
      );
    } else {
      user = await User.create({
        email,
        termsAgreed,
        newsletterOptIn,
        isSubscribed: newsletterOptIn,
      });
    }

    await OTP.deleteOne({ email });

    res.status(200).json({ message: 'Login successful!', redirectUrl: '/createsurvey' });
  } catch (error) {
    console.error('Error verifying OTP:', error);
    res.status(500).json({ message: 'An unexpected error occurred during OTP verification. Please try again later.' });
  }
};