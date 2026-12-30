import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  X,
  CheckCircle2,
  Copy,
  ExternalLink,
  ShieldAlert,
  Building2,
  RefreshCw,
  Car,
  Link2,
} from "lucide-react";
import { UPI_HANDLES } from "../data/stations";
import {
  buildGPayIntentUri,
  buildPhonePeIntentUri,
  buildUpiUri,
  formatINR,
  generateId,
  validatePhone,
  validateUpiId,
  validateUtr,
} from "../utils/helpers";
import {
  createAwaitingPhoneApprovalRecord,
  createPayAtStationRecord,
  createUpiSubmittedRecord,
} from "../services/paymentService";
import { useApp } from "../context/AppContext";
import FuelSticker from "./FuelSticker";

export default function GPayModal({
  open,
  onClose,
  pendingBooking,
  defaultUpiId,
  onPaymentSuccess,
}) {
  if (!open || !pendingBooking) return null;

  return (
    <GPayModalInner
      key={pendingBooking.id}
      onClose={onClose}
      pendingBooking={pendingBooking}
      defaultUpiId={defaultUpiId}
      onPaymentSuccess={onPaymentSuccess}
    />
  );
}

function GPayModalInner({
  onClose,
  pendingBooking,
  defaultUpiId,
  onPaymentSuccess,
}) {
  const { merchantAccount, saveMerchantAccount } = useApp();
  const [mode, setMode] = useState("qr"); // qr | intent | station
  const [gpayPhone, setGpayPhone] = useState(
    pendingBooking.gpayPhone || pendingBooking.phone || ""
  );
  const [payerUpiId, setPayerUpiId] = useState(defaultUpiId || "");
  const [utr, setUtr] = useState("");
  const [error, setError] = useState("");
  const [qrState, setQrState] = useState({ key: "", url: "" });
  const [txnRef, setTxnRef] = useState(() => generateId("QF"));
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [copied, setCopied] = useState(false);

  // Quick account-link form when owner hasn't linked a real UPI ID yet
  const [linkUpiDraft, setLinkUpiDraft] = useState(merchantAccount?.upiId || "");
  const [linkNameDraft, setLinkNameDraft] = useState(
    merchantAccount?.payeeName || "QuickFuel Chennai"
  );
  const [linkBankDraft, setLinkBankDraft] = useState(
    merchantAccount?.bankName || ""
  );
  const [linkErr, setLinkErr] = useState("");

  const hasLinkedUpi = Boolean(
    merchantAccount?.upiId && validateUpiId(merchantAccount.upiId)
  );
  const amount = pendingBooking.bill.total;
  const paymentNote = `QF ${pendingBooking.stationShort} ${pendingBooking.vehicle}`;

  const uriOpts = {
    payeeUpiId: merchantAccount?.upiId || "",
    payeeName: merchantAccount?.payeeName || "QuickFuel Chennai",
    amount,
    note: paymentNote,
    txnRef,
    isMerchant: Boolean(merchantAccount?.isMerchant),
    mc: merchantAccount?.mc || "",
  };

  const qrKey = hasLinkedUpi ? buildUpiUri(uriOpts) : "";

  useEffect(() => {
    if (!qrKey) return;
    let cancelled = false;
    QRCode.toDataURL(qrKey, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrState({ key: qrKey, url });
      })
      .catch(() => {
        if (!cancelled) setQrState({ key: qrKey, url: "" });
      });
    return () => {
      cancelled = true;
    };
  }, [qrKey]);

  const qrDataUrl = qrKey && qrState.key === qrKey ? qrState.url : "";

  useEffect(() => {
    if (!hasLinkedUpi || mode === "station" || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [hasLinkedUpi, mode, secondsLeft]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const upiUri = hasLinkedUpi ? buildUpiUri(uriOpts) : "";
  const gpayUri = hasLinkedUpi ? buildGPayIntentUri(uriOpts) : "";
  const phonePeUri = hasLinkedUpi ? buildPhonePeIntentUri(uriOpts) : "";

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const qrExpired = secondsLeft === 0;

  function refreshQr() {
    setTxnRef(generateId("QF"));
    setSecondsLeft(300);
  }

  function handleQuickLinkAccount() {
    setLinkErr("");
    if (!validateUpiId(linkUpiDraft)) {
      setLinkErr("Enter a valid UPI ID (e.g. yourname@okaxis or 9876543210@ybl).");
      return;
    }
    const res = saveMerchantAccount({
      ...merchantAccount,
      upiId: linkUpiDraft.trim(),
      payeeName: linkNameDraft.trim() || "QuickFuel Chennai",
      bankName: linkBankDraft.trim(),
      isMerchant: false,
      mc: "",
    });
    if (!res.ok) {
      setLinkErr(res.error);
      return;
    }
    refreshQr();
  }

  function handleSubmitUtr(methodLabel) {
    setError("");
    if (!validatePhone(gpayPhone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!validateUtr(utr)) {
      setError(
        "After payment succeeds in Google Pay / PhonePe, enter the 12-digit UPI Reference / UTR number."
      );
      return;
    }
    const payment = createUpiSubmittedRecord({
      amount,
      gpayPhone,
      upiId: payerUpiId,
      payeeUpiId: merchantAccount?.upiId,
      vehicle: pendingBooking.vehicle,
      utr,
      method: methodLabel,
      note: `${pendingBooking.fuel} (${pendingBooking.quantity} ${pendingBooking.unit}) at ${pendingBooking.stationShort}`,
    });
    onPaymentSuccess(payment);
  }

  function handleSaveAwaiting() {
    const payment = createAwaitingPhoneApprovalRecord({
      amount,
      gpayPhone,
      upiId: payerUpiId,
      payeeUpiId: merchantAccount?.upiId,
      vehicle: pendingBooking.vehicle,
      note: `${pendingBooking.fuel} (${pendingBooking.quantity} ${pendingBooking.unit}) at ${pendingBooking.stationShort}`,
    });
    onPaymentSuccess(payment);
  }

  function handlePayAtStationConfirm() {
    const payment = createPayAtStationRecord({
      amount,
      gpayPhone,
      vehicle: pendingBooking.vehicle,
    });
    onPaymentSuccess(payment);
  }

  function copyMerchantUpi() {
    if (!merchantAccount?.upiId) return;
    navigator.clipboard?.writeText(merchantAccount.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="UPI Scan and Pay"
      >
        <div className="modal-header gpay-theme">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "#fff",
                color: "#1a73e8",
                display: "grid",
                placeItems: "center",
                fontWeight: 900,
                fontSize: 17,
              }}
            >
              G
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>
                UPI Scan &amp; Pay (Fixed QR)
              </div>
              <div style={{ fontSize: 11.5, opacity: 0.92 }}>
                {hasLinkedUpi
                  ? `Credits directly to ${merchantAccount.upiId}`
                  : "Link your real UPI account first to prevent scan failure"}
              </div>
            </div>
          </div>

          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Amount + Sticker + Vehicle Summary */}
          <div className="gpay-amount-banner">
            <div>
              <div className="lbl">
                {pendingBooking.stationShort} · {pendingBooking.time}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                <FuelSticker fuel={pendingBooking.fuel} size="xs" />
                <span style={{ fontSize: 12.5, color: "#334155", fontWeight: 700 }}>
                  {pendingBooking.quantity} {pendingBooking.unit}
                </span>
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 11.5,
                  color: "#1e40af",
                  fontWeight: 700,
                  marginTop: 4,
                }}
              >
                <Car size={13} /> {pendingBooking.vehicle} · +91 {gpayPhone || pendingBooking.phone}
              </div>
            </div>
            <div className="big">{formatINR(amount)}</div>
          </div>

          <div className="gpay-tabs">
            <button
              type="button"
              className={`gpay-tab ${mode === "qr" ? "active" : ""}`}
              onClick={() => {
                setMode("qr");
                setError("");
              }}
            >
              Scan QR
            </button>
            <button
              type="button"
              className={`gpay-tab ${mode === "intent" ? "active" : ""}`}
              onClick={() => {
                setMode("intent");
                setError("");
              }}
            >
              Open App
            </button>
            <button
              type="button"
              className={`gpay-tab ${mode === "station" ? "active" : ""}`}
              onClick={() => {
                setMode("station");
                setError("");
              }}
            >
              Pay at Pump
            </button>
          </div>

          {!hasLinkedUpi && mode !== "station" ? (
            <div className="link-account-box">
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontWeight: 800, color: "#0f1f38", marginBottom: 6 }}>
                <Link2 size={17} color="#0b6e4f" />
                <span>Link Your Real UPI / Bank Account</span>
              </div>
              <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#475569", lineHeight: 1.5 }}>
                Previously, scanning showed <b>&quot;Scanning failed&quot;</b> because the app
                used a fake placeholder ID (<code>quickfuel.chennai@okhdfcbank</code>) with a
                merchant code and <code>+</code> encoding. Enter <b>your own real UPI ID</b>{" "}
                below (or in <b>Admin Panel</b>) so the QR scans cleanly and credits your account!
              </p>

              <div className="field">
                <label>Your UPI ID (GPay / PhonePe / Paytm)</label>
                <input
                  type="text"
                  className="input"
                  placeholder="yourname@okaxis or 9876543210@ybl"
                  value={linkUpiDraft}
                  onChange={(e) => {
                    setLinkUpiDraft(e.target.value);
                    setLinkErr("");
                  }}
                />
                <div className="preset-chips">
                  {UPI_HANDLES.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={`pill ${linkUpiDraft.endsWith(h) ? "active" : ""}`}
                      onClick={() => {
                        const prefix = (linkUpiDraft.split("@")[0] || "yourname").replace(
                          /[^a-zA-Z0-9._-]/g,
                          ""
                        );
                        setLinkUpiDraft(`${prefix}${h}`);
                      }}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Account / Payee Name</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. Karthik Raja"
                    value={linkNameDraft}
                    onChange={(e) => setLinkNameDraft(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Bank Name (optional)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. HDFC / SBI / ICICI"
                    value={linkBankDraft}
                    onChange={(e) => setLinkBankDraft(e.target.value)}
                  />
                </div>
              </div>

              {linkErr && <div className="error-banner">{linkErr}</div>}

              <button
                type="button"
                className="btn-gpay"
                style={{ background: "linear-gradient(135deg,#0b6e4f,#08553d)" }}
                onClick={handleQuickLinkAccount}
              >
                <Link2 size={16} />
                <span>Link Account &amp; Generate Scannable QR</span>
              </button>
            </div>
          ) : null}

          {hasLinkedUpi && mode === "qr" && (
            <div>
              <div className="demo-warning">
                <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <ShieldAlert size={14} /> Linked Account Debit (UPI PIN Required)
                </strong>
                <div style={{ marginTop: 2 }}>
                  Paying via QR debits the payer&apos;s bank and sends <b>{formatINR(amount)}</b>{" "}
                  directly to <code>{merchantAccount.upiId}</code>
                  {merchantAccount.bankName ? ` (${merchantAccount.bankName})` : ""}. Per NPCI
                  rules, confirm with your UPI PIN inside GPay/PhonePe on your phone.
                </div>
              </div>

              <div className="qr-box">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Scannable UPI QR code"
                    style={{
                      width: 210,
                      height: 210,
                      opacity: qrExpired ? 0.22 : 1,
                    }}
                  />
                ) : (
                  <div style={{ padding: 48, fontSize: 12 }}>Generating crisp QR…</div>
                )}
                <div style={{ fontSize: 13, fontWeight: 800, marginTop: 8 }}>
                  {qrExpired
                    ? "QR Expired — click Refresh"
                    : "Scan with GPay, PhonePe, Paytm or BHIM"}
                </div>
                <div style={{ fontSize: 11.5, color: "#475569", marginTop: 3 }}>
                  {qrExpired ? "00:00" : `Expires in ${mm}:${ss}`} · Payee:{" "}
                  <code>{merchantAccount.upiId}</code>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    marginTop: 10,
                    flexWrap: "wrap",
                    justifyContent: "center",
                  }}
                >
                  {qrExpired ? (
                    <button
                      type="button"
                      className="btn-sm btn-sm-primary"
                      onClick={refreshQr}
                    >
                      <RefreshCw size={13} />
                      <span>Refresh QR</span>
                    </button>
                  ) : (
                    <>
                      <button type="button" className="btn-sm" onClick={copyMerchantUpi}>
                        <Copy size={13} />
                        <span>{copied ? "Copied!" : "Copy UPI ID"}</span>
                      </button>
                      <a href={gpayUri} className="btn-sm btn-sm-gpay">
                        <ExternalLink size={13} />
                        <span>Open GPay</span>
                      </a>
                      <a href={upiUri} className="btn-sm">
                        <ExternalLink size={13} />
                        <span>Any UPI App</span>
                      </a>
                    </>
                  )}
                </div>
              </div>

              <div className="field" style={{ marginBottom: 10 }}>
                <label>
                  <span>Paid on your phone? Enter 12-digit UTR to confirm</span>
                </label>
                <input
                  type="text"
                  className="input"
                  maxLength={12}
                  placeholder="Example: 436123456789"
                  value={utr}
                  onChange={(e) => {
                    setUtr(e.target.value.replace(/\D/g, ""));
                    setError("");
                  }}
                />
              </div>

              {error && <div className="error-banner">{error}</div>}

              <button
                type="button"
                className="btn-gpay"
                disabled={qrExpired}
                style={qrExpired ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
                onClick={() => handleSubmitUtr("UPI QR (Linked Account)")}
              >
                <CheckCircle2 size={17} />
                <span>Submit UTR &amp; Confirm Booking</span>
              </button>

              <button
                type="button"
                className="btn-secondary-full"
                onClick={handleSaveAwaiting}
              >
                Save Slot Now — Approve Later on Phone
              </button>
            </div>
          )}

          {hasLinkedUpi && mode === "intent" && (
            <div>
              <div
                style={{
                  background: "#f0f7ff",
                  border: "1.5px solid #bfdbfe",
                  borderRadius: 14,
                  padding: 16,
                  marginBottom: 14,
                  textAlign: "center",
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 15, color: "#172554", marginBottom: 6 }}>
                  Launch Payment App on Mobile
                </div>
                <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#334155" }}>
                  Tap below on your phone to open with <b>{formatINR(amount)}</b> pre-filled to{" "}
                  <code>{merchantAccount.upiId}</code>:
                </p>
                <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                  <a href={gpayUri} className="btn-sm btn-sm-gpay">
                    <ExternalLink size={13} /> Google Pay
                  </a>
                  <a href={phonePeUri} className="btn-sm">
                    <ExternalLink size={13} /> PhonePe
                  </a>
                  <a href={upiUri} className="btn-sm btn-sm-primary">
                    <ExternalLink size={13} /> Any UPI App
                  </a>
                </div>
              </div>

              <div className="field">
                <label>Your Mobile (+91)</label>
                <input
                  type="tel"
                  className="input"
                  maxLength={10}
                  value={gpayPhone}
                  onChange={(e) => setGpayPhone(e.target.value.replace(/\D/g, ""))}
                />
              </div>

              <div className="field">
                <label>Your UPI ID (optional, for record)</label>
                <input
                  type="text"
                  className="input"
                  placeholder="yourname@okhdfcbank"
                  value={payerUpiId}
                  onChange={(e) => setPayerUpiId(e.target.value)}
                />
              </div>

              <div className="field">
                <label>12-digit UTR / UPI Ref Number</label>
                <input
                  type="text"
                  className="input"
                  maxLength={12}
                  placeholder="Example: 436123456789"
                  value={utr}
                  onChange={(e) => {
                    setUtr(e.target.value.replace(/\D/g, ""));
                    setError("");
                  }}
                />
              </div>

              {error && <div className="error-banner">{error}</div>}

              <button
                type="button"
                className="btn-gpay"
                onClick={() => handleSubmitUtr("UPI App Intent (Linked Account)")}
              >
                <CheckCircle2 size={17} />
                <span>Submit UTR &amp; Confirm</span>
              </button>
            </div>
          )}

          {mode === "station" && (
            <div>
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid var(--border-strong)",
                  borderRadius: 12,
                  padding: 14,
                  marginBottom: 14,
                  fontSize: 13,
                  lineHeight: 1.55,
                }}
              >
                <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Building2 size={15} color="#0b6e4f" /> Reserve Slot Now, Pay at Station
                </strong>
                <p style={{ margin: "6px 0 0", color: "#475569" }}>
                  Nothing is debited now. Pay <b>{formatINR(amount)}</b> directly via
                  Cash or UPI at <b>{pendingBooking.stationShort}</b> after filling
                  fuel for <b>{pendingBooking.vehicle}</b>.
                </p>
              </div>

              <button
                type="button"
                className="btn-gpay"
                style={{ background: "linear-gradient(135deg,#0b6e4f,#08553d)" }}
                onClick={handlePayAtStationConfirm}
              >
                Confirm Slot Reservation
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
