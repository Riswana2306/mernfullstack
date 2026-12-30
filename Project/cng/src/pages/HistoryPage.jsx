import React, { useMemo, useState } from "react";
import {
  History,
  Download,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  BellRing,
  Mail,
  QrCode,
  KeyRound,
  CheckCircle2,
  Receipt,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { exportRowsToCsv, formatINR } from "../utils/helpers";
import { formatReminderCountdown } from "../services/reminderService";
import FuelSticker from "../components/FuelSticker";

export default function HistoryPage({ onViewPass }) {
  const {
    bookings,
    transactions,
    emailLogs,
    merchantAccount,
    triggerReminderNow,
  } = useApp();

  const [tab, setTab] = useState("bookings"); // bookings | payments | emails
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "All" && b.status !== statusFilter) return false;
      if (!q) return true;
      return `${b.id} ${b.stationName} ${b.vehicle} ${b.driverName} ${b.email || ""} ${b.fuel}`
        .toLowerCase()
        .includes(q);
    });
  }, [bookings, search, statusFilter]);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (!q) return true;
      return `${tx.txnId} ${tx.utr || ""} ${tx.vehicle || ""} ${tx.gpayPhone || ""} ${tx.status} ${tx.note || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [transactions, search]);

  const filteredEmails = useMemo(() => {
    const q = search.trim().toLowerCase();
    return emailLogs.filter((l) => {
      if (!q) return true;
      return `${l.toEmail} ${l.subject} ${l.type} ${l.status}`.toLowerCase().includes(q);
    });
  }, [emailLogs, search]);

  const totalSpent = transactions
    .filter(
      (tx) =>
        tx.status === "Paid / Verified" || tx.status.startsWith("UTR Submitted")
    )
    .reduce((s, tx) => s + tx.amount, 0);
  const verifiedTotal = transactions
    .filter((tx) => tx.status === "Paid / Verified")
    .reduce((s, tx) => s + tx.amount, 0);
  const refundPending = transactions
    .filter((tx) => tx.status === "Refund Pending")
    .reduce((s, tx) => s + tx.amount, 0);

  function handleExportCsv() {
    if (tab === "bookings") {
      exportRowsToCsv(
        "quickfuel-booking-history.csv",
        [
          "Booking ID",
          "Date",
          "Slot",
          "Station",
          "Fuel",
          "Quantity",
          "Vehicle",
          "Driver",
          "Email",
          "Total INR",
          "Status",
          "Payment Status",
          "UTR",
          "Reminder Status",
        ],
        filteredBookings.map((b) => [
          b.id,
          b.date,
          b.time,
          b.stationName,
          b.fuel,
          `${b.quantity} ${b.unit}`,
          b.vehicle,
          b.driverName,
          b.email || "",
          b.bill.total,
          b.status,
          b.payment.status,
          b.payment.utr || "",
          b.reminder?.status || "—",
        ])
      );
    } else if (tab === "payments") {
      exportRowsToCsv(
        "quickfuel-payment-history.csv",
        ["Txn ID", "UTR", "Date", "Method", "Vehicle", "Phone", "Payee UPI", "Status", "Amount INR"],
        filteredTxns.map((tx) => [
          tx.txnId,
          tx.utr || "",
          tx.timestamp,
          tx.method,
          tx.vehicle || "",
          tx.gpayPhone || "",
          tx.payeeUpiId || "",
          tx.status,
          tx.amount,
        ])
      );
    } else {
      exportRowsToCsv(
        "quickfuel-email-logs.csv",
        ["ID", "Timestamp", "Type", "To Email", "Subject", "Status"],
        filteredEmails.map((l) => [l.id, l.timestamp, l.type, l.toEmail, l.subject, l.status])
      );
    }
  }

  return (
    <div>
      <section className="page-banner">
        <div>
          <div className="hero-pill" style={{ marginBottom: 8 }}>
            <History size={13} />
            <span>Complete Records &amp; Audit Trail</span>
          </div>
          <h1>Booking, Payment &amp; Email History</h1>
          <p>
            Track all fuel fills, linked-UPI debit records ({merchantAccount?.upiId || "no UPI linked yet"}),
            OTP emails, and 1-hour slot reminders in one place.
          </p>
        </div>
        <button type="button" className="btn-hero btn-hero-primary" onClick={handleExportCsv}>
          <Download size={16} />
          <span>Export CSV</span>
        </button>
      </section>

      <div className="stats-grid">
        <div className="kpi-card">
          <div className="k-lbl">Total Bookings</div>
          <div className="k-val">{bookings.length}</div>
          <div className="k-sub">{bookings.filter((b) => b.status === "Confirmed").length} active</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">UTR / Paid Volume</div>
          <div className="k-val">{formatINR(totalSpent, true)}</div>
          <div className="k-sub">Verified: {formatINR(verifiedTotal, true)}</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Refund Pending</div>
          <div className="k-val">{formatINR(refundPending, true)}</div>
          <div className="k-sub">{transactions.filter((t) => t.status === "Refund Pending").length} requests</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Emails / OTPs Logged</div>
          <div className="k-val">{emailLogs.length}</div>
          <div className="k-sub">{emailLogs.filter((e) => e.type.startsWith("REMINDER")).length} reminders</div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div className="history-tabs">
            <button
              type="button"
              className={`pill ${tab === "bookings" ? "active" : ""}`}
              onClick={() => setTab("bookings")}
            >
              <History size={13} /> Bookings ({bookings.length})
            </button>
            <button
              type="button"
              className={`pill ${tab === "payments" ? "active" : ""}`}
              onClick={() => setTab("payments")}
            >
              <Receipt size={13} /> Payments &amp; UPI ({transactions.length})
            </button>
            <button
              type="button"
              className={`pill ${tab === "emails" ? "active" : ""}`}
              onClick={() => setTab("emails")}
            >
              <Mail size={13} /> Email / OTP / Reminders ({emailLogs.length})
            </button>
          </div>

          {tab === "bookings" && (
            <div className="filter-pills" style={{ margin: 0 }}>
              {["All", "Confirmed", "Completed", "Cancelled"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`pill ${statusFilter === st ? "active" : ""}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="search-row" style={{ marginBottom: 16 }}>
          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking ID, UTR, vehicle, email, station…"
            />
          </div>
        </div>

        {tab === "bookings" && (
          filteredBookings.length === 0 ? (
            <div className="empty-state">No booking history records match your filter.</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="txn-table">
                <thead>
                  <tr>
                    <th>ID / Date</th>
                    <th>Station &amp; Fuel</th>
                    <th>Driver / Email</th>
                    <th>Reminder</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Amount &amp; Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.id}</strong>
                        <div style={{ fontSize: 11.5, color: "#64748b" }}>
                          {b.date} · {b.time}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 12.5 }}>{b.stationShort}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3 }}>
                          <FuelSticker fuel={b.fuel} size="xs" />
                          <span style={{ fontSize: 11.5, color: "#475569" }}>
                            {b.quantity} {b.unit}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.driverName}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{b.vehicle}</div>
                        {b.email && (
                          <div style={{ fontSize: 11, color: "#0b6e4f" }}>{b.email}</div>
                        )}
                      </td>
                      <td>
                        {b.reminder ? (
                          <div>
                            <span
                              className={`badge ${
                                b.reminder.status === "Sent"
                                  ? "badge-green"
                                  : b.reminder.status === "Skipped"
                                    ? "badge-slate"
                                    : "badge-amber"
                              }`}
                            >
                              {b.reminder.status === "Sent"
                                ? "Sent"
                                : b.reminder.status === "Skipped"
                                  ? "Cancelled"
                                  : formatReminderCountdown(b.reminder.scheduledFor)}
                            </span>
                            {b.status === "Confirmed" && (
                              <button
                                type="button"
                                className="btn-link-inline"
                                style={{ display: "block", marginTop: 4 }}
                                onClick={() => triggerReminderNow(b.id, true)}
                              >
                                Test Send Now
                              </button>
                            )}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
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
                        <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 3 }}>
                          {b.payment.status}
                        </div>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 800, color: "#0b6e4f" }}>
                          {formatINR(b.bill.total)}
                        </div>
                        <button
                          type="button"
                          className="btn-sm"
                          style={{ marginTop: 5 }}
                          onClick={() => onViewPass(b)}
                        >
                          <QrCode size={12} /> Pass
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {tab === "payments" && (
          filteredTxns.length === 0 ? (
            <div className="empty-state">No UPI / payment transactions logged yet.</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="txn-table">
                <thead>
                  <tr>
                    <th>Txn / UTR</th>
                    <th>Details &amp; Linked Payee</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTxns.map((tx) => {
                    const isRefund = tx.status.startsWith("Refund");
                    const isVerified = tx.status === "Paid / Verified";
                    return (
                      <tr key={tx.txnId}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 12 }}>{tx.txnId}</div>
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
                          {tx.payeeUpiId && (
                            <div style={{ fontSize: 11, color: "#1a73e8" }}>
                              To: <code>{tx.payeeUpiId}</code>
                            </div>
                          )}
                          <div style={{ fontSize: 11, color: "#64748b" }}>{tx.note}</div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              isVerified || tx.status === "Refund Completed"
                                ? "badge-green"
                                : isRefund
                                  ? "badge-amber"
                                  : tx.status === "Payment Rejected"
                                    ? "badge-red"
                                    : "badge-blue"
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
          )
        )}

        {tab === "emails" && (
          filteredEmails.length === 0 ? (
            <div className="empty-state">No OTP or reminder emails recorded yet.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filteredEmails.map((log) => (
                <div className="outbox-item" key={log.id}>
                  <div className="outbox-item-top">
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <span
                        className={`badge ${
                          log.type === "OTP"
                            ? "badge-blue"
                            : log.type.startsWith("REMINDER")
                              ? "badge-amber"
                              : "badge-green"
                        }`}
                      >
                        {log.type === "OTP" ? (
                          <KeyRound size={11} />
                        ) : log.type.startsWith("REMINDER") ? (
                          <BellRing size={11} />
                        ) : (
                          <CheckCircle2 size={11} />
                        )}
                        {log.type.replace("_", " ")}
                      </span>
                      <span className="badge badge-slate">{log.status}</span>
                    </div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      {new Date(log.timestamp).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 6 }}>
                    To: <span style={{ color: "#0b6e4f" }}>{log.toEmail}</span> — {log.subject}
                  </div>
                  <pre className="outbox-body">{log.body}</pre>
                </div>
              ))}
            </div>
          )
        )}
      </section>
    </div>
  );
}
