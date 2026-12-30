import React, { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ShieldAlert, Check, Settings } from "lucide-react";
import { formatINR, validateUpiId } from "../utils/helpers";

export default function WalletTab({
  defaultUpiId,
  onUpdateUpiId,
  transactions,
  t,
}) {
  const [upiDraft, setUpiDraft] = useState(defaultUpiId);
  const [upiMsg, setUpiMsg] = useState("");
  const [upiError, setUpiError] = useState("");

  const totalSubmitted = transactions
    .filter((tx) => tx.status.startsWith("UTR Submitted"))
    .reduce((s, tx) => s + tx.amount, 0);
  const totalAwaiting = transactions
    .filter((tx) => tx.status === "Awaiting Phone Approval")
    .reduce((s, tx) => s + tx.amount, 0);
  const totalRefundPending = transactions
    .filter((tx) => tx.status === "Refund Pending")
    .reduce((s, tx) => s + tx.amount, 0);

  function saveUpi() {
    setUpiMsg("");
    setUpiError("");
    if (upiDraft.trim() && !validateUpiId(upiDraft)) {
      setUpiError("Invalid UPI ID format (example: name@okhdfcbank)");
      return;
    }
    onUpdateUpiId(upiDraft.trim());
    setUpiMsg("Saved default UPI ID!");
    setTimeout(() => setUpiMsg(""), 1800);
  }

  return (
    <div>
      <div className="workspace-grid" style={{ gridTemplateColumns: "1fr 1.35fr" }}>
        <div>
          <div className="bank-card">
            <div className="bank-card-top">
              <div>
                <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 700 }}>
                  Google Pay · Phone Approval Tracker
                </div>
                <div style={{ fontSize: 12.5, marginTop: 3 }}>
                  {defaultUpiId ? (
                    <>Default UPI: <code>{defaultUpiId}</code></>
                  ) : (
                    "No UPI ID saved yet"
                  )}
                </div>
              </div>
              <span
                style={{
                  background: "rgba(255,255,255,0.2)",
                  padding: "4px 10px",
                  borderRadius: 99,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                PHONE APPROVAL
              </span>
            </div>

            <div className="bank-balance">{formatINR(totalSubmitted, true)}</div>
            <div style={{ fontSize: 12, opacity: 0.88 }}>
              UTR-submitted amount (pending bank/station verification — never auto-debited)
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginTop: 18,
              }}
            >
              <div
                style={{
                  background: "rgba(255,255,255,0.14)",
                  borderRadius: 12,
                  padding: "10px 12px",
                }}
              >
                <div style={{ fontSize: 11, opacity: 0.85 }}>Awaiting Phone</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>
                  {formatINR(totalAwaiting, true)}
                </div>
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.14)",
                  borderRadius: 12,
                  padding: "10px 12px",
                }}
              >
                <div style={{ fontSize: 11, opacity: 0.85 }}>Refund Pending</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>
                  {formatINR(totalRefundPending, true)}
                </div>
              </div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: 16 }}>
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              <Settings size={18} color="#1a73e8" />
              <span>GPay UPI Preference</span>
            </h3>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Preferred GPay UPI ID (optional)</label>
              <div className="promo-row">
                <input
                  type="text"
                  className="input"
                  placeholder="yourname@okhdfcbank"
                  value={upiDraft}
                  onChange={(e) => {
                    setUpiDraft(e.target.value);
                    setUpiError("");
                  }}
                />
                <button
                  type="button"
                  className="btn-sm btn-sm-primary"
                  onClick={saveUpi}
                  style={{ whiteSpace: "nowrap" }}
                >
                  <Check size={14} /> Save
                </button>
              </div>
              {upiError && (
                <div style={{ fontSize: 12, color: "#b91c1c", marginTop: 5, fontWeight: 600 }}>
                  {upiError}
                </div>
              )}
              {upiMsg && (
                <div style={{ fontSize: 12, color: "#0b6e4f", marginTop: 5, fontWeight: 700 }}>
                  {upiMsg}
                </div>
              )}
            </div>
          </section>

          <div className="demo-warning">
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <ShieldAlert size={14} /> How Live Phone Auto-Push Works
            </strong>
            <div style={{ marginTop: 4 }}>
              To send a real push notification directly to the customer&apos;s Google Pay app
              and verify debit automatically via webhook, connect{" "}
              <code>src/services/paymentService.js</code> to an Express/Node backend using{" "}
              <b>Razorpay UPI Collect</b> or <b>Cashfree PG</b>.
            </div>
          </div>
        </div>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t.gpayPassbook}</h2>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="badge badge-blue">
                UTR Submitted: {formatINR(totalSubmitted, true)}
              </span>
              <span className="badge badge-amber">
                Awaiting: {formatINR(totalAwaiting, true)}
              </span>
            </div>
          </div>

          {transactions.length === 0 ? (
            <div className="empty-state">
              No GPay requests or UTR entries yet. Everything starts cleanly at ₹0.00!
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="txn-table">
                <thead>
                  <tr>
                    <th>Txn / UTR</th>
                    <th>Phone, Vehicle & Details</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const isRefund = tx.status === "Refund Pending";
                    const isSubmitted = tx.status.startsWith("UTR Submitted");
                    return (
                      <tr key={tx.txnId}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 12 }}>
                            {tx.txnId}
                          </div>
                          {tx.utr && (
                            <div style={{ fontSize: 11, color: "#0b6e4f", fontWeight: 700 }}>
                              UTR: {tx.utr}
                            </div>
                          )}
                          <div style={{ fontSize: 11, color: "#64748b" }}>
                            {new Date(tx.timestamp).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{tx.method}</div>
                          <div style={{ fontSize: 11.5, color: "#334155" }}>
                            {tx.gpayPhone ? `+91 ${tx.gpayPhone}` : "—"}
                            {tx.vehicle ? ` · ${tx.vehicle}` : ""}
                          </div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>
                            {tx.note}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              isRefund
                                ? "badge-green"
                                : isSubmitted
                                  ? "badge-blue"
                                  : "badge-amber"
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <span className={isRefund ? "txn-credit" : "txn-debit"}>
                            {isRefund ? (
                              <ArrowDownLeft size={13} style={{ verticalAlign: "middle" }} />
                            ) : (
                              <ArrowUpRight size={13} style={{ verticalAlign: "middle" }} />
                            )}{" "}
                            {formatINR(tx.amount)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
