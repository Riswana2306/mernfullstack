import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LogIn,
  Mail,
  Lock,
  KeyRound,
  UserPlus,
  ArrowRight,
  Database,
  Eye,
  EyeOff,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { validateEmail } from "../utils/helpers";
import FuelSticker from "../components/FuelSticker";

export default function LoginPage() {
  const {
    currentUser,
    isAdmin,
    adminCreds,
    loginUnified,
    loginUserWithEmail,
    requestEmailOtp,
    verifyEmailOtp,
    setOutboxOpen,
  } = useApp();
  const navigate = useNavigate();

  const [useOtp, setUseOtp] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState(null);
  const [cooldown, setCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (isAdmin) {
      navigate("/admin");
    } else if (currentUser) {
      navigate("/profile");
    }
  }, [currentUser, isAdmin, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleUnifiedLogin(e) {
    e.preventDefault();
    setError("");
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    setSubmitting(true);
    const res = await loginUnified({ identifier, password });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.role === "admin") {
      navigate("/admin");
    } else {
      navigate("/profile");
    }
  }

  async function handleSendOtp() {
    setError("");
    setInfo("");
    setDemoOtpHint(null);
    if (!validateEmail(otpEmail)) {
      setError("Enter a valid registered email address.");
      return;
    }
    setSubmitting(true);
    const res = await requestEmailOtp({
      email: otpEmail,
      purpose: "User Login",
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOtpSent(true);
    setCooldown(25);
    if (res.demoOtp) {
      setDemoOtpHint(res.demoOtp);
      setInfo("Demo OTP created (EmailJS not configured yet).");
    } else {
      setInfo(`6-digit OTP sent to ${otpEmail}!`);
    }
  }

  function handleOtpLogin(e) {
    e.preventDefault();
    setError("");
    const v = verifyEmailOtp({
      email: otpEmail,
      purpose: "User Login",
      code: otpCode,
    });
    if (!v.ok) {
      setError(v.error);
      return;
    }
    const res = loginUserWithEmail(otpEmail);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate("/profile");
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-sticker-strip">
          <FuelSticker fuel="CNG" size="xs" />
          <FuelSticker fuel="Petrol" size="xs" />
          <FuelSticker fuel="Diesel" size="xs" />
        </div>

        <div className="auth-header">
          <div className="auth-icon-circle">
            <LogIn size={24} color="#0b6e4f" />
          </div>
          <h1>Sign In</h1>
          <p>
            Enter your email / mobile &amp; password. You&apos;ll be routed automatically
            to your User Dashboard or Admin Panel.
          </p>
        </div>

        {!useOtp ? (
          <form onSubmit={handleUnifiedLogin}>
            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Mail size={14} color="#0b6e4f" /> Email or 10-digit Mobile
                </span>
              </label>
              <input
                type="text"
                className="input"
                placeholder="you@example.com or 9876543210"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Lock size={14} color="#0b6e4f" /> Password
                </span>
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  className="input"
                  style={{ paddingRight: 40 }}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    display: "flex",
                    alignItems: "center",
                    padding: 4,
                  }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {adminCreds?.isDefault && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px dashed #cbd5e1",
                  borderRadius: 10,
                  padding: "8px 12px",
                  fontSize: 12,
                  color: "#475569",
                  marginBottom: 12,
                }}
              >
                Demo Admin: <strong>admin@quickfuel.in</strong> / <strong>admin123</strong>
              </div>
            )}

            {error && <div className="error-banner">{error}</div>}

            <button
              type="submit"
              className="btn-primary-full"
              disabled={submitting}
            >
              <span>{submitting ? "Signing in…" : "Login"}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpLogin}>
            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Mail size={14} color="#0b6e4f" /> Registered Email
                </span>
              </label>
              <div className="promo-row">
                <input
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-sm btn-sm-primary"
                  style={{ whiteSpace: "nowrap", padding: "0 12px" }}
                  onClick={handleSendOtp}
                  disabled={submitting || cooldown > 0}
                >
                  {cooldown > 0 ? `${cooldown}s` : otpSent ? "Resend" : "Send OTP"}
                </button>
              </div>
            </div>

            {demoOtpHint && (
              <div className="otp-demo-inline" style={{ marginBottom: 12 }}>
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

            {otpSent && (
              <div className="field">
                <label>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <KeyRound size={14} color="#0b6e4f" /> Enter 6-digit OTP
                  </span>
                </label>
                <input
                  type="text"
                  className="input"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            )}

            {info && !error && (
              <div style={{ fontSize: 12.5, color: "#0b6e4f", fontWeight: 600, marginBottom: 10 }}>
                {info}
              </div>
            )}
            {error && <div className="error-banner">{error}</div>}

            <button
              type="submit"
              className="btn-primary-full"
              disabled={!otpSent || otpCode.length !== 6}
            >
              <KeyRound size={16} />
              <span>Verify OTP &amp; Login</span>
            </button>
          </form>
        )}

        <div
          style={{
            marginTop: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            fontSize: 11.5,
            color: "#64748b",
          }}
        >
          <Database size={12} color="#0b6e4f" />
          <span>All data is saved securely in browser localStorage</span>
        </div>

        <div className="auth-footer-links">
          <Link to="/register" className="auth-link">
            <UserPlus size={14} /> New user? Create an account
          </Link>
          <button
            type="button"
            className="auth-link subtle"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
            onClick={() => {
              setUseOtp((v) => !v);
              setError("");
              setInfo("");
            }}
          >
            <KeyRound size={14} /> {useOtp ? "Use Password Login" : "Use Email OTP"}
          </button>
        </div>
      </div>
    </div>
  );
}
