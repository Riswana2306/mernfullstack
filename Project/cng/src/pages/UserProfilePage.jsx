import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Car,
  CheckCircle2,
  CalendarCheck,
  History,
  Fuel,
  LogOut,
  Pencil,
  Save,
  X,
  Database,
  IndianRupee,
  Ticket,
  LogIn,
  UserPlus,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatINR, validateVehicleNumber } from "../utils/helpers";

function formatDateDisplay(iso) {
  if (!iso) return "";
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
import FuelSticker from "../components/FuelSticker";

export default function UserProfilePage({ onViewPass }) {
  const {
    currentUser,
    bookings,
    transactions,
    updateUserProfile,
    logoutUser,
  } = useApp();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [err, setErr] = useState("");

  const userBookings = useMemo(() => {
    if (!currentUser) return [];
    const uEmail = (currentUser.email || "").toLowerCase();
    const uPhone = (currentUser.phone || "").replace(/\D/g, "");
    return bookings.filter(
      (b) =>
        (uEmail && (b.email || "").toLowerCase() === uEmail) ||
        (uPhone && (b.phone || "").replace(/\D/g, "") === uPhone)
    );
  }, [bookings, currentUser]);

  const userTxns = useMemo(() => {
    const ids = new Set(userBookings.map((b) => b.id));
    return transactions.filter((tx) => ids.has(tx.bookingId));
  }, [transactions, userBookings]);

  const stats = useMemo(() => {
    const active = userBookings.filter((b) => b.status === "Confirmed").length;
    const completed = userBookings.filter((b) => b.status === "Completed").length;
    const spent = userTxns
      .filter(
        (tx) =>
          tx.status === "Paid / Verified" ||
          tx.status.startsWith("UTR Submitted")
      )
      .reduce((sum, tx) => sum + tx.amount, 0);
    return { total: userBookings.length, active, completed, spent };
  }, [userBookings, userTxns]);

  if (!currentUser) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: "center" }}>
          <div className="auth-header">
            <div className="auth-icon-circle">
              <User size={24} color="#0b6e4f" />
            </div>
            <h1>User Login Required</h1>
            <p>Please sign in as a User to view your details and bookings.</p>
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/login" className="btn-primary-full" style={{ width: "auto", padding: "10px 20px" }}>
              <LogIn size={16} /> Go to Login
            </Link>
            <Link to="/register" className="btn-secondary-full" style={{ width: "auto", padding: "10px 20px" }}>
              <UserPlus size={16} /> Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initials = (currentUser.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function startEdit() {
    setName(currentUser.name || "");
    setPhone(currentUser.phone || "");
    setVehicleNumber(currentUser.vehicleNumber || "");
    setErr("");
    setEditing(true);
  }

  function handleSave(e) {
    e.preventDefault();
    setErr("");
    if (vehicleNumber.trim() && !validateVehicleNumber(vehicleNumber)) {
      setErr("Enter a valid vehicle number (example: TN 01 AB 1234) or leave blank.");
      return;
    }
    const res = updateUserProfile({ name, phone, vehicleNumber });
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setEditing(false);
  }

  const joinedLabel = currentUser.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Today";

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", display: "grid", gap: 18 }}>
      {/* Profile Hero Card */}
      <div className="panel" style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                background: "linear-gradient(135deg, #0b6e4f 0%, #10b981 100%)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 22,
                boxShadow: "0 10px 24px rgba(11,110,79,0.22)",
              }}
            >
              {initials}
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h1 style={{ fontSize: 22, margin: 0 }}>{currentUser.name}</h1>
                <span className="badge badge-green">
                  <CheckCircle2 size={12} /> User Account
                </span>
                {currentUser.emailVerified && (
                  <span className="badge badge-green">Email Verified</span>
                )}
              </div>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13.5 }}>
                ID: <strong>{currentUser.id}</strong> · Joined {joinedLabel}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!editing && (
              <button
                type="button"
                className="btn-sm btn-sm-primary"
                style={{ padding: "8px 14px" }}
                onClick={startEdit}
              >
                <Pencil size={14} /> Edit Details
              </button>
            )}
            <button
              type="button"
              className="btn-sm"
              style={{ padding: "8px 14px", color: "#b91c1c", borderColor: "#fecaca", background: "#fef2f2" }}
              onClick={() => {
                logoutUser();
                navigate("/login");
              }}
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {/* User Details Grid / Edit Form */}
        {editing ? (
          <form onSubmit={handleSave} style={{ marginTop: 20, borderTop: "1px solid #e2e8f0", paddingTop: 18 }}>
            <div className="two-col">
              <div className="field">
                <label>Full Name</label>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Mobile Number (+91)</label>
                <input
                  type="tel"
                  className="input"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </div>
            <div className="field">
              <label>Default Vehicle Number</label>
              <input
                type="text"
                className="input"
                placeholder="TN 01 AB 1234"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
              />
            </div>
            {err && <div className="error-banner">{err}</div>}
            <div style={{ display: "flex", gap: 10 }}>
              <button type="submit" className="btn-sm btn-sm-primary" style={{ padding: "9px 18px" }}>
                <Save size={14} /> Save to localStorage
              </button>
              <button
                type="button"
                className="btn-sm"
                style={{ padding: "9px 16px" }}
                onClick={() => setEditing(false)}
              >
                <X size={14} /> Cancel
              </button>
            </div>
          </form>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 12,
              marginTop: 20,
              borderTop: "1px solid #e2e8f0",
              paddingTop: 18,
            }}
          >
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
                <Mail size={14} color="#0b6e4f" /> Email Address
              </div>
              <div style={{ fontWeight: 700, marginTop: 4, fontSize: 14, wordBreak: "break-all" }}>
                {currentUser.email}
              </div>
            </div>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
                <Phone size={14} color="#0b6e4f" /> Mobile Number
              </div>
              <div style={{ fontWeight: 700, marginTop: 4, fontSize: 14 }}>
                {currentUser.phone ? `+91 ${currentUser.phone}` : "Not set"}
              </div>
            </div>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
                <Car size={14} color="#0b6e4f" /> Default Vehicle
              </div>
              <div style={{ fontWeight: 700, marginTop: 4, fontSize: 14 }}>
                {currentUser.vehicleNumber || "Not added yet"}
              </div>
            </div>
            <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 12, color: "#047857", display: "flex", alignItems: "center", gap: 6 }}>
                <Database size={14} color="#059669" /> Storage Mode
              </div>
              <div style={{ fontWeight: 700, marginTop: 4, fontSize: 13.5, color: "#065f46" }}>
                Browser localStorage
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
        }}
      >
        <div className="panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
            <Ticket size={14} color="#0b6e4f" /> Total Bookings
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>{stats.total}</div>
        </div>
        <div className="panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
            <CalendarCheck size={14} color="#0284c7" /> Active Slots
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: "#0369a1" }}>
            {stats.active}
          </div>
        </div>
        <div className="panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
            <CheckCircle2 size={14} color="#059669" /> Completed Refills
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: "#059669" }}>
            {stats.completed}
          </div>
        </div>
        <div className="panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
            <IndianRupee size={14} color="#0b6e4f" /> Total Spent
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
            {formatINR(stats.spent)}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="panel" style={{ padding: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <strong style={{ fontSize: 15 }}>Quick Actions</strong>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/book" className="btn-sm btn-sm-primary" style={{ padding: "8px 14px" }}>
              <Fuel size={14} /> Book Fuel Slot
            </Link>
            <Link to="/bookings" className="btn-sm" style={{ padding: "8px 14px" }}>
              <CalendarCheck size={14} /> My Bookings
            </Link>
            <Link to="/history" className="btn-sm" style={{ padding: "8px 14px" }}>
              <History size={14} /> Full History
            </Link>
          </div>
        </div>
      </div>

      {/* User Bookings List */}
      <div className="panel" style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>My Recent Bookings</h2>
          <span style={{ fontSize: 12.5, color: "#64748b" }}>
            {userBookings.length} record{userBookings.length === 1 ? "" : "s"}
          </span>
        </div>

        {userBookings.length === 0 ? (
          <div style={{ textAlign: "center", padding: "26px 16px", color: "#64748b" }}>
            <p style={{ margin: "0 0 12px" }}>No bookings found for your account yet.</p>
            <Link to="/book" className="btn-sm btn-sm-primary" style={{ padding: "8px 16px" }}>
              <Fuel size={14} /> Book Your First Slot
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {userBookings.slice(0, 6).map((b) => (
              <div
                key={b.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: "12px 14px",
                  background: "#f8fafc",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <FuelSticker fuel={b.fuel} size="xs" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {b.stationShort || b.stationName}
                    </div>
                    <div style={{ fontSize: 12.5, color: "#64748b" }}>
                      {formatDateDisplay(b.date)} · {b.time} · {b.vehicle} · {b.quantity} {b.unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    className={`badge ${
                      b.status === "Confirmed"
                        ? "badge-green"
                        : b.status === "Completed"
                          ? "badge-blue"
                          : "badge-red"
                    }`}
                  >
                    {b.status}
                  </span>
                  <strong>{formatINR(b.bill?.total || 0)}</strong>
                  {onViewPass && (
                    <button
                      type="button"
                      className="btn-sm"
                      onClick={() => onViewPass(b)}
                    >
                      View Pass
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
