'use client';

import React, { useState, useRef, useEffect, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Checkbox } from "antd";
import { motion, AnimatePresence } from "framer-motion";
import { validate as validateEmailFull } from "email-validator";
import Link from "next/link";
import HeroSectionleft from "./HeroSectionleft";

export default function HeroSection() {
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [resendAvailable, setResendAvailable] = useState(true);
  const [resendTimer, setResendTimer] = useState(30);
  const router = useRouter();
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleEmailChange = (e: ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setError("");
    setSuccess("");
    setOtpError("");
  };

  const handleOtpDigitChange = (e: ChangeEvent<HTMLInputElement>, index: number) => {
    const { value } = e.target;
    if (value.length > 1) return;
    if (value && !/^\d$/.test(value)) return;

    const newOtpDigits = [...otpDigits];
    newOtpDigits[index] = value;
    setOtpDigits(newOtpDigits);

    setOtpError("");
    setError("");
    setSuccess("");

    if (value && index < otpDigits.length - 1) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && otpDigits[index] === "" && index > 0) {
      const newOtpDigits = [...otpDigits];
      newOtpDigits[index - 1] = "";
      setOtpDigits(newOtpDigits);
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "Backspace" && otpDigits[index] !== "") {
      const newOtpDigits = [...otpDigits];
      newOtpDigits[index] = "";
      setOtpDigits(newOtpDigits);
    }
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (otpSent && !resendAvailable) {
      timer = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            setResendAvailable(true);
            return 30;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [otpSent, resendAvailable]);

  const handleGetOtp = async (isResend: boolean = false) => {
    if (!validateEmailFull(email)) {
      setError("Please enter a valid email address (e.g., your.name@example.com).");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    setOtpError("");

    try {
      const response = await fetch("http://localhost:5000/api/otp/sendotp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, isResend }),
      });

      const data = await response.json();

      if (response.ok) {
        setOtpSent(true);
        setSuccess(data.message || `OTP ${isResend ? "resent" : "sent"} successfully!`);
        setResendAvailable(false);
        setResendTimer(30);
        setOtpDigits(["", "", "", "", "", ""]);
        setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
      } else {
        setError(data.message || `Failed to ${isResend ? "resend" : "send"} OTP. Please try again.`);
      }
    } catch (apiError) {
      console.error(`Error ${isResend ? "resending" : "sending"} OTP:`, apiError);
      setError("An unexpected network error occurred. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const fullOtp = otpDigits.join("");
    if (!fullOtp || fullOtp.length !== 6) {
      setOtpError("Please enter a complete 6-digit OTP.");
      return;
    }

    if (!termsAgreed) {
      setOtpError("You must agree to the terms and privacy policies.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setOtpError("");

    try {
      const response = await fetch("http://localhost:5000/api/otp/verifyotp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          otp: fullOtp,
          termsAgreed,
          newsletterOptIn,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(data.message || "Login successful!");
        localStorage.setItem("userEmail", email);
        router.push("/dashboard");
      } else {
        setOtpError(data.message || "Invalid or expired OTP. Please try again.");
      }
    } catch (apiError) {
      console.error("Error verifying OTP:", apiError);
      setOtpError("An unexpected error occurred during OTP verification. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const isOtpValid = otpDigits.every((digit) => digit !== "");

  return (
    <section
      className="w-full bg-cover bg-center bg-no-repeat py-16 px-4 md:px-16 mt-10 flex flex-col sm:flex-row items-center justify-between gap-10 bg-gradient-to-br from-blue-50 to-gray-100"
      style={{ backgroundImage: "url('/bg-hero.jpg')" }}
      aria-labelledby="survey-heading"
    >
      <HeroSectionleft/>
      <div className="md:w-1/3 bg-white p-8 rounded-xl shadow-lg border border-gray-200 max-w-md mx-auto">
        <h3 id="survey-heading" className="text-2xl font-bold text-blue-800 mb-6 text-center">
          Join MintSurvey
        </h3>
        <div className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={handleEmailChange}
              readOnly={otpSent}
              className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors disabled:bg-gray-200 disabled:cursor-not-allowed"
              placeholder="Enter your email"
              disabled={otpSent || loading}
              aria-required="true"
            />
          </div>

          {!otpSent ? (
            <motion.button
              onClick={() => handleGetOtp(false)}
              className="w-full py-3 px-6 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || !email || !validateEmailFull(email)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              aria-busy={loading}
            >
              {loading ? "Sending OTP..." : "Get OTP"}
            </motion.button>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Enter OTP</label>
                <div className="flex justify-center space-x-2">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(e, index)}
                      onKeyDown={(e) => handleKeyDown(e, index)}
                      maxLength={1}
                      ref={(el) => (otpInputRefs.current[index] = el)}
                      className="w-12 h-12 text-center text-lg font-semibold border border-gray-300 rounded-lg bg-gray-50 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors disabled:bg-gray-200 disabled:cursor-not-allowed"
                      placeholder="-"
                      disabled={loading}
                      aria-label={`OTP digit ${index + 1}`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Checkbox
                  checked={newsletterOptIn}
                  onChange={(e) => setNewsletterOptIn(e.target.checked)}
                  disabled={loading}
                  className="text-sm text-gray-700"
                >
                  I’d like to receive SurveySoftware's weekly newsletter
                </Checkbox>
                <Checkbox
                  checked={termsAgreed}
                  onChange={(e) => setTermsAgreed(e.target.checked)}
                  disabled={loading}
                  className="text-sm text-gray-700"
                >
                  I agree to SurveySoftware's{" "}
                  <Link href="/terms" className="underline text-blue-600 hover:text-blue-800 transition-colors">
                    Terms
                  </Link>{" "}
                  & confirm I’ve read the{" "}
                  <Link href="/privacy" className="underline text-blue-600 hover:text-blue-800 transition-colors">
                    Privacy Notice
                  </Link>.
                </Checkbox>
              </div>

              <motion.button
                onClick={handleVerifyOtp}
                className="w-full py-3 px-6 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading || !isOtpValid || !termsAgreed}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                aria-busy={loading}
              >
                {loading ? "Verifying..." : "Login"}
              </motion.button>

              <div className="text-center">
                <motion.button
                  onClick={() => handleGetOtp(true)}
                  className={`text-sm text-blue-600 hover:underline font-medium ${
                    !resendAvailable || loading ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  disabled={!resendAvailable || loading}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Resend OTP {resendAvailable ? "" : `(${resendTimer}s)`}
                </motion.button>
              </div>
            </>
          )}

          <AnimatePresence>
            {(error || otpError || (success && otpSent)) && (
              <motion.div
                className="mt-4 text-center"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
                {otpError && <p className="text-red-500 text-sm font-medium">{otpError}</p>}
                {success && otpSent && !otpError && (
                  <p className="text-green-500 text-sm font-semibold">{success}</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}