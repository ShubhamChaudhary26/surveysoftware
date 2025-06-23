"use client";

import React, { useState, useRef, useEffect, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Checkbox } from "antd";

export default function HeroSection() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [serviceTermsAgreed, setServiceTermsAgreed] = useState(false);
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const router = useRouter();
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleEmailChange = (e: ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setError("");
    setSuccess("");
    setOtpError("");
  };

  const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPhone(e.target.value);
    setError("");
    setSuccess("");
    setOtpError("");
  };

  const handleCountryCodeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setCountryCode(e.target.value);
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

  const handleGetOtp = async () => {
    if (!email) {
      setError("Please enter an email address.");
      return;
    }
    if (!phone) {
      setError("Please enter a phone number.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    setOtpError("");

    try {
      const response = await fetch("/api/joinus/sendotp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone: `${countryCode}${phone}` }),
      });

      const data = await response.json();

      if (response.ok) {
        setOtpSent(true);
        setSuccess(data.message || "OTP sent successfully!");
        setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
      } else {
        setError(data.message || "Failed to send OTP. Please try again.");
      }

      const userResponse = await fetch("/api/user/candidateprofile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone: `${countryCode}${phone}` }),
      });
      await userResponse.json();
    } catch (apiError) {
      console.error("Error sending OTP:", apiError);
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

    if (!termsAgreed || !serviceTermsAgreed) {
      setOtpError("You must agree to the terms and privacy policies.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setOtpError("");

    try {
      const response = await fetch("/api/joinus/verifyotp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone: `${countryCode}${phone}`,
          otp: fullOtp,
          termsAgreed,
          serviceTermsAgreed,
          newsletterOptIn,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(data.message || "Login successful!");
        router.push("/candidate/candidatedashboard");
      } else {
        setOtpError(data.message || "Invalid or expired OTP. Please try again.");
      }
    } catch (apiError) {
      console.error("Error verifying OTP:", apiError);
      setOtpError("An unexpected error occurred during OTP verification. Please try again later.");
    } finally {
      setLoading(true)
    }
  };

  const isOtpValid = otpDigits.every((digit) => digit !== "");

  return (
    <section
      className="w-full bg-cover bg-center bg-no-repeat py-16 px-4 md:px-16 mt-10 flex flex-col sm:flex-row items-center justify-between gap-10 bg-[var(--background-color)]"
      style={{ backgroundImage: "url('/bg-hero.jpg')" }}
    >
      <div className="md:w-1/2 text-left">
        <h1 className="h1 text-[var(--secondary-color)]">Survey software<br />built for all</h1>
        <p className="p1 text-[var(--secondary-color)]">Ask, analyze, act. Turn opinions into data driven decisions</p>
        <button className="b1 px-6 py-3 border-2 border-[var(--secondary-color)] mb-6">
          REQUEST A DEMO →
        </button>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-start gap-2 text-sm md:text-base">
          <p className="flex items-center gap-2 p2 text-[var(--secondary-color)] whitespace-nowrap">
            <span className="icon-default">🗓</span> 7 days free enterprise trial
          </p>
          <p className="flex items-center gap-2 p2 text-[var(--secondary-color)] whitespace-nowrap">
            <span className="icon-default">⏱</span> Set up in minutes
          </p>
          <p className="flex items-center gap-2 p2 text-[var(--secondary-color)] whitespace-nowrap">
            <span className="icon-default">💳</span> No credit card required
          </p>
        </div>
      </div>

      <div className="md:w-1/3 bg-card p-6 rounded-lg shadow-md border border-default">
        <h3 className="h3 mb-4 text-[var(--secondary-color)]">Create your free online survey now.</h3>
        <div className="space-y-4">
          <div>
            <label htmlFor="email" className="p2 block h5 font-medium text-[var(--secondary-color)]">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={handleEmailChange}
              readOnly={otpSent}
              className="w-full p-3 bg-[var(--input-bg)] border border-default rounded-md text-[var(--secondary-color)] placeholder-[var(--secondary-text-rgb)] input-yellow"
              placeholder="Enter your email"
              disabled={otpSent || loading}
            />
          </div>

          <div className="flex gap-2">
            <select
              value={countryCode}
              onChange={handleCountryCodeChange}
              className="p-3 border border-default bg-[var(--input-bg)] rounded-md appearance-none bg-[url('data:image/svg+xml,%3Csvg_xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27_viewBox%3D%270_0_20_20%27%3E%3Cpath_fill%3D%27%23333%27_d%3D%27M9.293_12.95l.707.707L15_8.707l-1.414-1.414L10_11.586l-3.586-3.586L5_8.707z%27%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[right_0.7em_top_50%] bg-[length:0.8em_auto] text-[var(--secondary-color)]"
              disabled={otpSent || loading}
            >
              <option value="+91">+91</option>
              <option value="+1">+1</option>
            </select>
            <input
              type="tel"
              value={phone}
              onChange={handlePhoneChange}
              placeholder="Phone Number *"
              className="flex-1 p-3 border border-default bg-[var(--input-bg)] rounded-md text-[var(--secondary-color)] placeholder-[var(--secondary-text-rgb)] input-yellow"
              disabled={otpSent || loading}
            />
          </div>

          {!otpSent ? (
            <button
              onClick={handleGetOtp}
              className="b1 w-full px-6 py-3 border-2 border-[var(--secondary-color)] text-[var(--secondary-color)] hover:bg-[var(--primary-color)] hover:text-[var(--background-color)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || !email || !phone}
            >
              {loading ? "Sending OTP..." : "Get OTP"}
            </button>
          ) : (
            <>
              <div>
                <label htmlFor="otp" className="block h5 font-medium text-[var(--secondary-color)]">
                  OTP
                </label>
                <div className="flex justify-center space-x-2 mt-1">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(e, index)}
                      onKeyDown={(e) => handleKeyDown(e, index)}
                      maxLength={1}
                      ref={(el) => {
                        otpInputRefs.current[index] = el;
                      }}
                      className="w-10 h-10 text-center text-lg font-bold border border-default rounded-md bg-[var(--input-bg)] text-[var(--secondary-color)] placeholder-[var(--secondary-text-rgb)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] input-yellow"
                      placeholder="-"
                      disabled={loading}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Checkbox
                  checked={newsletterOptIn}
                  onChange={(e) => setNewsletterOptIn(e.target.checked)}
                  disabled={loading}
                  className="text-sm text-[var(--secondary-color)]"
                >
                  I’d like to receive MintSurvey’s weekly newsletter
                </Checkbox>
                <Checkbox
                  checked={termsAgreed}
                  onChange={(e) => setTermsAgreed(e.target.checked)}
                  disabled={loading}
                  className="text-sm text-[var(--secondary-color)]"
                >
                  I agree to MintSurvey’s{" "}
                  <a href="/terms" className="underline text-[var(--icon-color)] hover:text-[var(--secondary-color)] transition-colors">
                    Terms
                  </a>{" "}
                  & confirm I’ve read the{" "}
                  <a href="/privacy" className="underline text-[var(--icon-color)] hover:text-[var(--secondary-color)] transition-colors">
                    Privacy Notice
                  </a>.
                </Checkbox>
                <Checkbox
                  checked={serviceTermsAgreed}
                  onChange={(e) => setServiceTermsAgreed(e.target.checked)}
                  disabled={loading}
                  className="text-sm text-[var(--secondary-color)]"
                >
                  I agree to the{" "}
                  <a href="/terms" className="underline text-[var(--icon-color)] hover:text-[var(--secondary-color)] transition-colors">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a href="/privacy" className="underline text-[var(--icon-color)] hover:text-[var(--secondary-color)] transition-colors">
                    Privacy Policy
                  </a>
                </Checkbox>
              </div>

              <button
                onClick={handleVerifyOtp}
                className="b1 w-full px-6 py-3 border-2 border-[var(--secondary-color)] text-[var(--secondary-color)] hover:bg-[var(--primary-color)] hover:text-[var(--background-color)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading || !isOtpValid || !termsAgreed || !serviceTermsAgreed}
              >
                {loading ? "Verifying..." : "Login"}
              </button>
            </>
          )}

          {(error || otpError || (success && otpSent)) && (
            <div className="mt-2 text-center">
              {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
              {otpError && <p className="text-red-500 text-sm font-medium">{otpError}</p>}
              {success && otpSent && !otpError && (
                <p className="text-green-400 text-sm font-bold">{success}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}