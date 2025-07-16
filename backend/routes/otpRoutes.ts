import express from 'express';

import { sendOtp, verifyOtp, otpLimiter } from '../controllers/otpController';

const router = express.Router();

router.post('/sendotp', otpLimiter, sendOtp);
router.post('/verifyotp', verifyOtp);

export default router;