import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  ShieldCheck,
  Lock,
  LogOut,
  Link2,
  CheckCircle2,
  XCircle,
  BellRing,
  Fuel,
  Mail,
  Plus,
  Users,
  IndianRupee,
  CalendarCheck,
  Settings,
  Store,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import AdminUsersTab from "../components/AdminUsersTab";
import AdminVendorsTab from "../components/AdminVendorsTab";
import { UPI_HANDLES, ZONES } from "../data/stations";
import { buildUpiUri, formatINR, validateUpiId } from "../utils/helpers";
import { formatReminderCountdown } from "../services/reminderService";
import FuelSticker from "../components/FuelSticker";

export default function AdminPage() {
  const {
    isAdmin,
    adminCreds,
    loginAdmin,
    logoutAdmin,
    updateAdminCredentials,
    merchantAccount,
    saveMerchantAccount,
    emailConfig,
    saveEmailConfig,
    bookings,
    transactions,
    users,
    vendors,
    allStations,
    fuelRates,
    verifyPaymentTxn,
    rejectPaymentTxn,
    markRefundCompleted,
    completeBooking,
    cancelBooking,
    triggerReminderNow,
    updateFuelPrice,
    toggleStation24x7,
    addCustomStation,
  } = useApp();

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState("admin@quickfuel.in");
  const [loginPass, setLoginPass] = useState("");
  const [loginErr, setLoginErr] = useState("");

  // Admin Dashboard Tabs
  const [tab, setTab] = useState("account"); // overview | account | payments | bookings | stations | email

  // Linked Account Form
  const [upiId, setUpiId] = useState(merchantAccount.upiId || "");
  const [payeeName, setPayeeName] = useState(merchantAccount.payeeName || "QuickFuel Chennai");
  const [accountHolder, setAccountHolder] = useState(merchantAccount.accountHolder || "");
  const [bankName, setBankName] = useState(merchantAccount.bankName || "");
  const [accountLast4, setAccountLast4] = useState(merchantAccount.accountLast4 || "");
  const [ifsc, setIfsc] = useState(merchantAccount.ifsc || "");
  const [isMerchant, setIsMerchant] = useState(Boolean(merchantAccount.isMerchant));
  const [mc, setMc] = useState(merchantAccount.mc || "");
  const [acctErr, setAcctErr] = useState("");
  const [testQrState, setTestQrState] = useState({ key: "", url: "" });
  const [testAmount, setTestAmount] = useState("1");

  // EmailJS Config Form
  const [ejEnabled, setEjEnabled] = useState(Boolean(emailConfig.enabled));
  const [ejService, setEjService] = useState(emailConfig.serviceId || "");
  const [ejPublic, setEjPublic] = useState(emailConfig.publicKey || "");
  const [ejTemplate, setEjTemplate] = useState(emailConfig.templateId || "");
  const [ejOtpTpl, setEjOtpTpl] = useState(emailConfig.otpTemplateId || "");
  const [ejRemTpl, setEjRemTpl] = useState(emailConfig.reminderTemplateId || "");

  // Admin Password Change Form
  const [newAdmEmail, setNewAdmEmail] = useState(adminCreds?.email || "admin@quickfuel.in");
  const [newAdmPass, setNewAdmPass] = useState("");
  const [admCredErr, setAdmCredErr] = useState("");

  // Add Station Form
  const [stName, setStName] = useState("");
  const [stShort, setStShort] = useState("");
  const [stZone, setStZone] = useState("Central");
  const [stArea, setStArea] = useState("");
  const [stAddr, setStAddr] = useState("");
  const [stPin, setStPin] = useState("");
  const [stProvider, setStProvider] = useState("Torrent Gas");
  const [st24x7, setSt24x7] = useState(true);
  const [stErr, setStErr] = useState("");

  // Fuel Price Drafts
  const [priceDrafts, setPriceDrafts] = useState({
    CNG: String(fuelRates.CNG.price),
    Petrol: String(fuelRates.Petrol.price),
    Diesel: String(fuelRates.Diesel.price),
  });

  // Live Test QR inside Admin → Linked Account
  const testQrUri = validateUpiId(upiId.trim())
    ? buildUpiUri({
        payeeUpiId: upiId.trim(),
        payeeName: payeeName || "QuickFuel Chennai",
        amount: Number(testAmount) || 1,
        note: "QuickFuel Test Scan",
        txnRef: "QFTEST01",
        isMerchant,
        mc,
      })
    : "";

  useEffect(() => {
    if (!testQrUri) return;
    let cancelled = false;
    QRCode.toDataURL(testQrUri, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((u) => {
        if (!cancelled) setTestQrState({ key: testQrUri, url: u });
      })
      .catch(() => {
        if (!cancelled) setTestQrState({ key: testQrUri, url: "" });
      });
    return () => {
      cancelled = true;
    };
  }, [testQrUri]);

  const testQrUrl = testQrUri && testQrState.key === testQrUri ? testQrState.url : "";

  async function handleAdminLogin(e) {
    e.preventDefault();
    setLoginErr("");
    const res = await loginAdmin({ email: loginEmail, password: loginPass });
    if (!res.ok) setLoginErr(res.error);
  }

  function handleSaveAccount(e) {
    e.preventDefault();
    setAcctErr("");
    const res = saveMerchantAccount({
      upiId,
      payeeName,
      accountHolder,
      bankName,
      accountLast4,
      ifsc,
      isMerchant,
      mc,
    });
    if (!res.ok) setAcctErr(res.error);
  }

  function handleSaveEmailSettings(e) {
    e.preventDefault();
    saveEmailConfig({
      enabled: ejEnabled,
      serviceId: ejService.trim(),
      publicKey: ejPublic.trim(),
      templateId: ejTemplate.trim(),
      otpTemplateId: ejOtpTpl.trim(),
      reminderTemplateId: ejRemTpl.trim(),
    });
  }

  async function handleUpdateAdminPass(e) {
    e.preventDefault();
    setAdmCredErr("");
    const res = await updateAdminCredentials({
      email: newAdmEmail,
      newPassword: newAdmPass,
    });
    if (!res.ok) setAdmCredErr(res.error);
    else setNewAdmPass("");
  }

  function handleAddStation(e) {
    e.preventDefault();
    setStErr("");
    if (!stName.trim() || !stAddr.trim()) {
      setStErr("Enter station name and full address.");
      return;
    }
    addCustomStation({
      name: stName,
      shortName: stShort || stName,
      zone: stZone,
      area: stArea || stShort || stZone,
      address: stAddr,
      pincode: stPin || "600001",
      provider: stProvider,
      isOpen24x7: st24x7,
      fuels: ["CNG", "Petrol", "Diesel"],
    });
    setStName("");
    setStShort("");
    setStArea("");
    setStAddr("");
    setStPin("");
  }

  if (!isAdmin) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon-circle" style={{ background: "#e8f0fe" }}>
              <ShieldCheck size={26} color="#1a73e8" />
            </div>
            <h1>Admin Control Portal</h1>
            <p>Sign in to link your UPI/bank account, verify UTR payments, configure EmailJS OTP &amp; manage stations.</p>
          </div>

          {adminCreds?.isDefault && (
            <div className="demo-warning">
              <strong>Demo Admin Login:</strong> Email: <code>admin@quickfuel.in</code> ·
              Password: <code>admin123</code> (change it anytime inside Admin → Email &amp; Security).
            </div>
          )}

          <form onSubmit={handleAdminLogin}>
            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Mail size={14} color="#1a73e8" /> Admin Email
                </span>
              </label>
              <input
                type="email"
                className="input"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Lock size={14} color="#1a73e8" /> Admin Password
                </span>
              </label>
              <input
                type="password"
                className="input"
                placeholder="Enter admin password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
              />
            </div>

            {loginErr && <div className="error-banner">{loginErr}</div>}

            <button
              type="submit"
              className="btn-gpay"
            >
              <ShieldCheck size={17} />
              <span>Sign In to Admin Panel</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingUtrCount = transactions.filter((tx) =>
    tx.status.startsWith("UTR Submitted")
  ).length;
  const verifiedRevenue = transactions
    .filter((tx) => tx.status === "Paid / Verified")
    .reduce((s, tx) => s + tx.amount, 0);
  const scheduledReminders = bookings.filter(
    (b) => b.status === "Confirmed" && b.reminder?.status === "Scheduled"
  ).length;

  return (
    <div>
      <section className="page-banner admin-banner">
        <div>
          <div className="hero-pill" style={{ marginBottom: 8 }}>
            <ShieldCheck size={13} />
            <span>Admin Dashboard · QuickFuel Chennai</span>
          </div>
          <h1>Admin Control Panel</h1>
          <p>
            Link your real bank/UPI receiving account, verify customer UTR payments,
            trigger 1-hour email reminders &amp; manage live fuel rates.
          </p>
        </div>
        <button type="button" className="btn-hero btn-hero-ghost" onClick={logoutAdmin}>
          <LogOut size={16} />
          <span>Sign Out Admin</span>
        </button>
      </section>

      <div className="stats-grid">
        <div className="kpi-card">
          <div className="k-lbl">Verified Revenue</div>
          <div className="k-val">{formatINR(verifiedRevenue, true)}</div>
          <div className="k-sub">
            {merchantAccount.upiId ? `To: ${merchantAccount.upiId}` : "UPI not linked yet"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Pending UTR Checks</div>
          <div className="k-val">{pendingUtrCount}</div>
          <div className="k-sub">Click Payments tab to verify</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Registered Users</div>
          <div className="k-val">{users.length}</div>
          <div className="k-sub">{allStations.length} active stations</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Scheduled Reminders</div>
          <div className="k-val">{scheduledReminders}</div>
          <div className="k-sub">1 hour before slot</div>
        </div>
      </div>

      {/* Admin Navigation Pills */}
      <div className="filter-pills" style={{ marginBottom: 16 }}>
        {[
          { id: "account", label: "Link My UPI / Account", icon: Link2 },
          { id: "payments", label: `Payments & UTR (${transactions.length})`, icon: IndianRupee },
          { id: "bookings", label: `All Bookings (${bookings.length})`, icon: CalendarCheck },
          { id: "stations", label: `Stations & Rates (${allStations.length})`, icon: Fuel },
          { id: "users", label: `Users (${users.length})`, icon: Users },
          { id: "vendors", label: `Vendors (${vendors.length})`, icon: Store },
          { id: "email", label: "EmailJS OTP & Security", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`pill ${tab === item.id ? "active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px" }}
              onClick={() => setTab(item.id)}
            >
              <Icon size={14} /> {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB: Link My UPI / Bank Account */}
      {tab === "account" && (
        <div className="workspace-grid">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Link2 size={19} color="#0b6e4f" />
                <span>Link Your Receiving Account (Fixes QR Scan Failure!)</span>
              </h2>
              <span className={`badge ${merchantAccount.upiId ? "badge-green" : "badge-amber"}`}>
                {merchantAccount.upiId ? "Linked" : "Not Linked"}
              </span>
            </div>

            <div className="demo-warning">
              <strong>Why &quot;Scanning Failed&quot; happened before:</strong>
              <ul style={{ margin: "6px 0 0 18px", padding: 0, lineHeight: 1.5 }}>
                <li>The old code used a fake placeholder UPI ID (<code>quickfuel.chennai@okhdfcbank</code>).</li>
                <li>It sent merchant code <code>mc=5541</code> on a personal UPI ID and used <code>+</code> instead of <code>%20</code> encoding.</li>
                <li>Link <b>your real UPI ID</b> below (personal or Business) — scanning the QR will debit payers via UPI PIN straight to <b>your linked account</b>!</li>
              </ul>
            </div>

            <form onSubmit={handleSaveAccount}>
              <div className="field">
                <label>Your Real UPI ID (Required for Scannable QR)</label>
                <input
                  type="text"
                  className="input"
                  placeholder="yourname@okaxis / 9876543210@ybl / shop@okhdfcbank"
                  value={upiId}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                    setAcctErr("");
                  }}
                />
                <div className="preset-chips">
                  {UPI_HANDLES.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={`pill ${upiId.endsWith(h) ? "active" : ""}`}
                      onClick={() => {
                        const prefix = (upiId.split("@")[0] || "yourname").replace(
                          /[^a-zA-Z0-9._-]/g,
                          ""
                        );
                        setUpiId(`${prefix}${h}`);
                      }}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Payee Display Name</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Shown inside GPay/PhonePe"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Account Holder Name (Record)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Your bank name"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                  />
                </div>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Bank Name (optional display)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. HDFC Bank / SBI"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Account Last 4 Digits (display only)</label>
                  <input
                    type="text"
                    className="input"
                    maxLength={4}
                    placeholder="e.g. 4821"
                    value={accountLast4}
                    onChange={(e) => setAccountLast4(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
              </div>

              <div className="field">
                <label>IFSC Code (optional display)</label>
                <input
                  type="text"
                  className="input"
                  maxLength={11}
                  placeholder="e.g. HDFC0000123"
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                />
              </div>

              <label
                className={`addon-item ${isMerchant ? "checked" : ""}`}
                style={{ marginBottom: 12 }}
              >
                <div className="addon-left">
                  <input
                    type="checkbox"
                    checked={isMerchant}
                    onChange={(e) => setIsMerchant(e.target.checked)}
                  />
                  <div>
                    <div className="addon-title">This is a Verified Business / Merchant UPI ID</div>
                    <div className="addon-desc">
                      Leave UNCHECKED for personal GPay/PhonePe UPI IDs so scanning never fails!
                    </div>
                  </div>
                </div>
              </label>

              {isMerchant && (
                <div className="field">
                  <label>Merchant Category Code (mc — 4 digits)</label>
                  <input
                    type="text"
                    className="input"
                    maxLength={4}
                    placeholder="5541"
                    value={mc}
                    onChange={(e) => setMc(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
              )}

              {acctErr && <div className="error-banner">{acctErr}</div>}

              <button type="submit" className="btn-primary-full">
                <Link2 size={16} />
                <span>Save Linked UPI / Account</span>
              </button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              Live QR Test Preview
            </h2>
            <p style={{ fontSize: 12.5, color: "#475569", marginTop: 0 }}>
              Test scanning right now with Google Pay, PhonePe or Paytm on your phone!
            </p>
            <div className="field">
              <label>Test Scan Amount (₹)</label>
              <input
                type="number"
                className="input"
                min={1}
                step={1}
                value={testAmount}
                onChange={(e) => setTestAmount(e.target.value)}
              />
            </div>

            <div className="qr-box">
              {testQrUrl ? (
                <>
                  <img src={testQrUrl} alt="Live test UPI QR" style={{ width: 220, height: 220 }} />
                  <div style={{ fontSize: 13, fontWeight: 800, marginTop: 8 }}>
                    {payeeName || "QuickFuel Chennai"}
                  </div>
                  <div style={{ fontSize: 12, color: "#0b6e4f", fontWeight: 700 }}>
                    <code>{upiId.trim()}</code> · ₹{Number(testAmount || 1).toFixed(2)}
                  </div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                    {isMerchant ? `Business mode (mc=${mc || "—"})` : "Personal UPI mode (no fake mc)"}
                  </div>
                </>
              ) : (
                <div style={{ padding: 48, textAlign: "center", fontSize: 12.5, color: "#64748b" }}>
                  Enter a valid UPI ID on the left to preview a live scannable QR code.
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB: Payments & UTR Verification */}
      {tab === "payments" && (
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 14 }}>
            Verify Customer Payments &amp; UTRs
          </h2>
          {transactions.length === 0 ? (
            <div className="empty-state">No payment transactions submitted yet.</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="txn-table">
                <thead>
                  <tr>
                    <th>Txn / UTR</th>
                    <th>Customer / Vehicle</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Admin Action</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const isPending = tx.status.startsWith("UTR Submitted") || tx.status === "Awaiting Phone Payment";
                    const isRefundReq = tx.status === "Refund Pending";
                    return (
                      <tr key={tx.txnId}>
                        <td>
                          <strong>{tx.txnId}</strong>
                          {tx.utr && <div style={{ fontSize: 11.5, color: "#0b6e4f", fontWeight: 700 }}>UTR: {tx.utr}</div>}
                        </td>
                        <td>
                          <div>{tx.vehicle} · +91 {tx.gpayPhone || "—"}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>{tx.note}</div>
                        </td>
                        <td><strong>{formatINR(tx.amount)}</strong></td>
                        <td>
                          <span
                            className={`badge ${
                              tx.status === "Paid / Verified" || tx.status === "Refund Completed"
                                ? "badge-green"
                                : tx.status === "Payment Rejected"
                                  ? "badge-red"
                                  : "badge-amber"
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {isPending && (
                              <>
                                <button
                                  type="button"
                                  className="btn-sm btn-sm-primary"
                                  onClick={() => verifyPaymentTxn(tx.txnId)}
                                >
                                  <CheckCircle2 size={13} /> Verify Paid
                                </button>
                                <button
                                  type="button"
                                  className="btn-sm btn-sm-danger"
                                  onClick={() => rejectPaymentTxn(tx.txnId)}
                                >
                                  <XCircle size={13} /> Reject
                                </button>
                              </>
                            )}
                            {isRefundReq && (
                              <button
                                type="button"
                                className="btn-sm btn-sm-primary"
                                onClick={() => markRefundCompleted(tx.txnId)}
                              >
                                Mark Refunded
                              </button>
                            )}
                            {!isPending && !isRefundReq && (
                              <span style={{ fontSize: 11.5, color: "#94a3b8" }}>No action</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB: All Bookings */}
      {tab === "bookings" && (
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 14 }}>
            Manage All Bookings &amp; Reminders
          </h2>
          {bookings.length === 0 ? (
            <div className="empty-state">No bookings yet.</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="txn-table">
                <thead>
                  <tr>
                    <th>ID / Slot</th>
                    <th>Station &amp; Fuel</th>
                    <th>Driver / Email</th>
                    <th>1-Hr Reminder</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.id}</strong>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{b.date} · {b.time}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 12.5 }}>{b.stationShort}</div>
                        <FuelSticker fuel={b.fuel} size="xs" />
                      </td>
                      <td>
                        <div>{b.driverName} ({b.vehicle})</div>
                        <div style={{ fontSize: 11, color: "#0b6e4f" }}>{b.email || "—"}</div>
                      </td>
                      <td>
                        {b.reminder ? (
                          <div>
                            <span className="badge badge-slate">
                              {b.reminder.status === "Sent"
                                ? "Sent"
                                : formatReminderCountdown(b.reminder.scheduledFor)}
                            </span>
                            {b.email && b.status === "Confirmed" && (
                              <button
                                type="button"
                                className="btn-link-inline"
                                style={{ display: "block", marginTop: 4 }}
                                onClick={() => triggerReminderNow(b.id, false)}
                              >
                                <BellRing size={11} /> Send Now
                              </button>
                            )}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span className={`badge ${b.status === "Confirmed" ? "badge-green" : b.status === "Completed" ? "badge-blue" : "badge-red"}`}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {b.status === "Confirmed" && (
                            <>
                              <button type="button" className="btn-sm btn-sm-primary" onClick={() => completeBooking(b.id)}>
                                Done
                              </button>
                              <button type="button" className="btn-sm btn-sm-danger" onClick={() => cancelBooking(b.id)}>
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB: Stations & Fuel Rates */}
      {tab === "stations" && (
        <div className="workspace-grid">
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>
              Live Fuel Prices (Stickers)
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
              {Object.values(fuelRates).map((fr) => (
                <div key={fr.key} className="rate-edit-row">
                  <FuelSticker fuel={fr.key} size="sm" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>
                      {fr.label} (per {fr.unit})
                    </div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>
                      Current: ₹{fr.price.toFixed(2)}
                    </div>
                  </div>
                  <input
                    type="number"
                    className="input"
                    style={{ width: 96 }}
                    step="0.01"
                    value={priceDrafts[fr.key]}
                    onChange={(e) =>
                      setPriceDrafts((prev) => ({ ...prev, [fr.key]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="btn-sm btn-sm-primary"
                    onClick={() => updateFuelPrice(fr.key, priceDrafts[fr.key])}
                  >
                    Save
                  </button>
                </div>
              ))}
            </div>

            <h3 className="card-title" style={{ fontSize: 16, marginBottom: 10 }}>
              <Plus size={16} color="#0b6e4f" /> Add New Station
            </h3>
            <form onSubmit={handleAddStation}>
              <div className="two-col">
                <div className="field">
                  <label>Full Station Name</label>
                  <input className="input" value={stName} onChange={(e) => setStName(e.target.value)} placeholder="IOCL — Avadi" />
                </div>
                <div className="field">
                  <label>Short Name</label>
                  <input className="input" value={stShort} onChange={(e) => setStShort(e.target.value)} placeholder="Avadi" />
                </div>
              </div>
              <div className="two-col">
                <div className="field">
                  <label>Zone</label>
                  <select className="select" value={stZone} onChange={(e) => setStZone(e.target.value)}>
                    {ZONES.filter((z) => z !== "All").map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Provider</label>
                  <select className="select" value={stProvider} onChange={(e) => setStProvider(e.target.value)}>
                    <option value="Torrent Gas">Torrent Gas</option>
                    <option value="THINK Gas (AG&P Pratham)">THINK Gas (AG&amp;P Pratham)</option>
                  </select>
                </div>
              </div>
              <div className="two-col">
                <div className="field">
                  <label>Area</label>
                  <input className="input" value={stArea} onChange={(e) => setStArea(e.target.value)} placeholder="Avadi" />
                </div>
                <div className="field">
                  <label>Pincode</label>
                  <input className="input" maxLength={6} value={stPin} onChange={(e) => setStPin(e.target.value.replace(/\D/g, ""))} placeholder="600054" />
                </div>
              </div>
              <div className="field">
                <label>Address</label>
                <input className="input" value={stAddr} onChange={(e) => setStAddr(e.target.value)} placeholder="CTH Road, Avadi, Chennai – 600054" />
              </div>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 12, fontSize: 13, fontWeight: 700 }}>
                <input type="checkbox" checked={st24x7} onChange={(e) => setSt24x7(e.target.checked)} />
                Open 24 Hours
              </label>
              {stErr && <div className="error-banner">{stErr}</div>}
              <button type="submit" className="btn-primary-full">
                <Plus size={16} /> Add Station
              </button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              Station Directory ({allStations.length})
            </h2>
            <div className="station-list" style={{ maxHeight: 540 }}>
              {allStations.map((s) => (
                <div key={s.id} className="station-card" style={{ cursor: "default", padding: 11 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div>
                      <strong style={{ fontSize: 13 }}>{s.shortName}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{s.zone} · {s.provider}</div>
                    </div>
                    <button
                      type="button"
                      className={`btn-sm ${s.isOpen24x7 ? "btn-sm-primary" : ""}`}
                      onClick={() => toggleStation24x7(s.id)}
                    >
                      {s.isOpen24x7 ? "24×7" : "Day"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: Registered Users */}
      {tab === "users" && <AdminUsersTab />}

      {/* TAB: Vendors Management */}
      {tab === "vendors" && <AdminVendorsTab />}

      {/* TAB: EmailJS Config & Admin Security */}
      {tab === "email" && (
        <div className="workspace-grid">
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>
              <Mail size={19} color="#0b6e4f" /> Live EmailJS Config (Real OTP &amp; 1-Hr Reminders)
            </h2>
            <p style={{ fontSize: 12.5, color: "#475569", marginTop: 0, lineHeight: 1.55 }}>
              Because this app is 100% pure React, connect a free{" "}
              <b>EmailJS</b> account (<code>service_id</code>, <code>public_key</code>,{" "}
              <code>template_id</code>) to send real OTP &amp; 1-hour reminder emails straight
              from the browser. Template variables sent: <code>to_email</code>,{" "}
              <code>to_name</code>, <code>subject</code>, <code>message</code>, <code>otp_code</code>.
            </p>
            <form onSubmit={handleSaveEmailSettings}>
              <label className={`addon-item ${ejEnabled ? "checked" : ""}`} style={{ marginBottom: 12 }}>
                <div className="addon-left">
                  <input type="checkbox" checked={ejEnabled} onChange={(e) => setEjEnabled(e.target.checked)} />
                  <div>
                    <div className="addon-title">Enable Live EmailJS Delivery</div>
                    <div className="addon-desc">OFF = Demo Outbox Preview · ON = Real Email Delivery</div>
                  </div>
                </div>
              </label>

              <div className="field">
                <label>EmailJS Service ID</label>
                <input className="input" placeholder="service_xxxxxxx" value={ejService} onChange={(e) => setEjService(e.target.value)} />
              </div>
              <div className="field">
                <label>EmailJS Public Key</label>
                <input className="input" placeholder="public key" value={ejPublic} onChange={(e) => setEjPublic(e.target.value)} />
              </div>
              <div className="field">
                <label>Default Template ID</label>
                <input className="input" placeholder="template_xxxxxxx" value={ejTemplate} onChange={(e) => setEjTemplate(e.target.value)} />
              </div>
              <div className="two-col">
                <div className="field">
                  <label>OTP Template ID (optional)</label>
                  <input className="input" placeholder="Same as default" value={ejOtpTpl} onChange={(e) => setEjOtpTpl(e.target.value)} />
                </div>
                <div className="field">
                  <label>Reminder Template ID (optional)</label>
                  <input className="input" placeholder="Same as default" value={ejRemTpl} onChange={(e) => setEjRemTpl(e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn-primary-full">
                Save EmailJS Settings
              </button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              <Lock size={19} color="#1a73e8" /> Update Admin Credentials
            </h2>
            <form onSubmit={handleUpdateAdminPass}>
              <div className="field">
                <label>Admin Email</label>
                <input className="input" type="email" value={newAdmEmail} onChange={(e) => setNewAdmEmail(e.target.value)} />
              </div>
              <div className="field">
                <label>New Admin Password</label>
                <input className="input" type="password" placeholder="Min 6 characters" value={newAdmPass} onChange={(e) => setNewAdmPass(e.target.value)} />
              </div>
              {admCredErr && <div className="error-banner">{admCredErr}</div>}
              <button type="submit" className="btn-gpay">
                Update Admin Login
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
