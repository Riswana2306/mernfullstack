import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserPlus,
  User,
  Mail,
  Phone,
  Car,
  Lock,
  KeyRound,
  CheckCircle2,
  LogIn,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import {
  validateEmail,
  validatePhone,
  validateVehicleNumber,
} from "../utils/helpers";
import FuelSticker from "../components/FuelSticker";

export default function RegisterPage() {
  const {
    currentUser,
    registerUser,
    requestEmailOtp,
    verifyEmailOtp,
    setOutboxOpen,
  } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Email OTP verification
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (currentUser) navigate("/profile");
  }, [currentUser, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleSendOtp() {
    setError("");
    setInfo("");
    setDemoOtpHint(null);
    if (!validateEmail(email)) {
      setError("Enter a valid email address first.");
      return;
    }
    setSendingOtp(true);
    const res = await requestEmailOtp({
      email,
      name: name || "New User",
      purpose: "Account Registration",
    });
    setSendingOtp(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOtpSent(true);
    setCooldown(25);
    if (res.demoOtp) {
      setDemoOtpHint(res.demoOtp);
      setInfo("Demo OTP created (add EmailJS keys in Admin for real inbox delivery).");
    } else {
      setInfo(`6-digit OTP sent to ${email}!`);
    }
  }

  function handleVerifyOtp() {
    setError("");
    const res = verifyEmailOtp({
      email,
      purpose: "Account Registration",
      code: otpCode,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setEmailVerified(true);
    setOtpSent(false);
    setDemoOtpHint(null);
    setInfo("Email verified successfully!");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!emailVerified) {
      setError("Please verify your email address using OTP first.");
      return;
    }
    if (!validatePhone(phone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (vehicleNumber.trim() && !validateVehicleNumber(vehicleNumber)) {
      setError("Enter a valid vehicle number (e.g. TN 01 AB 1234) or leave blank.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    const res = await registerUser({
      name,
      email,
      phone,
      vehicleNumber,
      password,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate("/profile");
  }

  return (
    <div className="auth-page">
      <div className="auth-card wide">
        <div className="auth-sticker-strip">
          <FuelSticker fuel="CNG" size="xs" />
          <FuelSticker fuel="Petrol" size="xs" />
          <FuelSticker fuel="Diesel" size="xs" />
        </div>

        <div className="auth-header">
          <div className="auth-icon-circle">
            <UserPlus size={24} color="#0b6e4f" />
          </div>
          <h1>Create Your Account</h1>
          <p>Register with Email OTP to get 1-hour slot reminders &amp; full booking history.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="two-col">
            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <User size={14} color="#0b6e4f" /> Full Name
                </span>
              </label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Karthik Raja"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Phone size={14} color="#0b6e4f" /> Mobile (+91)
                </span>
              </label>
              <input
                type="tel"
                className="input"
                maxLength={10}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </div>

          <div className="email-otp-card">
            <div className="field" style={{ marginBottom: 8 }}>
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Mail size={14} color="#0b6e4f" /> Email Address (OTP Required)
                </span>
                {emailVerified && (
                  <span className="badge badge-green">
                    <CheckCircle2 size={11} /> Verified
                  </span>
                )}
              </label>
              <div className="promo-row">
                <input
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  disabled={emailVerified}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailVerified(false);
                    setOtpSent(false);
                  }}
                />
                {!emailVerified && (
                  <button
                    type="button"
                    className="btn-sm btn-sm-primary"
                    style={{ whiteSpace: "nowrap", padding: "0 12px" }}
                    onClick={handleSendOtp}
                    disabled={sendingOtp || cooldown > 0}
                  >
                    <KeyRound size={13} />
                    <span>
                      {sendingOtp
                        ? "Sending…"
                        : cooldown > 0
                          ? `${cooldown}s`
                          : otpSent
                            ? "Resend"
                            : "Send OTP"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {demoOtpHint && (
              <div className="otp-demo-inline">
                <span>
                  Demo OTP: <strong>{demoOtpHint}</strong>
                </span>
                <button
                  type="button"
                  className="btn-link-inline"
                  onClick={() => setOutboxOpen(true)}
                >
                  Open Outbox
                </button>
              </div>
            )}

            {otpSent && !emailVerified && (
              <div className="promo-row" style={{ marginTop: 8 }}>
                <input
                  type="text"
                  className="input"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                />
                <button
                  type="button"
                  className="btn-sm btn-sm-gpay"
                  style={{ whiteSpace: "nowrap", padding: "0 14px" }}
                  onClick={handleVerifyOtp}
                >
                  Verify OTP
                </button>
              </div>
            )}

            {info && (
              <div style={{ fontSize: 12, color: "#0b6e4f", fontWeight: 600, marginTop: 6 }}>
                {info}
              </div>
            )}
          </div>

          <div className="field">
            <label>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Car size={14} color="#0b6e4f" /> Default Vehicle Number (Optional)
              </span>
              <span className="field-hint">TN 01 AB 1234</span>
            </label>
            <input
              type="text"
              className="input"
              placeholder="TN 09 CD 4567"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
            />
          </div>

          <div className="two-col">
            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Lock size={14} color="#0b6e4f" /> Password
                </span>
              </label>
              <input
                type="password"
                className="input"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Confirm Password</label>
              <input
                type="password"
                className="input"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <button
            type="submit"
            className="btn-primary-full"
            disabled={submitting}
          >
            <UserPlus size={16} />
            <span>{submitting ? "Creating account…" : "Register & Sign In"}</span>
          </button>
        </form>

        <div className="auth-footer-links">
          <Link to="/login" className="auth-link">
            <LogIn size={14} /> Already registered? Login
          </Link>
        </div>
      </div>
    </div>
  );
}
