import React from "react";
import { X, Mail, KeyRound, BellRing, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function OutboxModal() {
  const { outboxOpen, setOutboxOpen, emailLogs, clearEmailLogs } = useApp();
  if (!outboxOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOutboxOpen(false);
      }}
    >
      <div className="modal-card wide" role="dialog" aria-modal="true" aria-label="Email & OTP Outbox">
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 16 }}>
            <Mail size={19} color="#0b6e4f" />
            <span>Email, OTP & 1-Hr Reminder Outbox</span>
            <span className="badge badge-green">{emailLogs.length}</span>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {emailLogs.length > 0 && (
              <button
                type="button"
                className="btn-sm btn-sm-danger"
                onClick={clearEmailLogs}
                title="Clear outbox"
              >
                <Trash2 size={13} /> Clear
              </button>
            )}
            <button
              type="button"
              className="modal-close"
              onClick={() => setOutboxOpen(false)}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="demo-warning" style={{ marginBottom: 14 }}>
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <AlertCircle size={14} /> Pure-React Email Preview
            </strong>
            <div style={{ marginTop: 2 }}>
              When <b>EmailJS</b> isn&apos;t configured in <b>Admin → Email Settings</b>, every
              OTP, confirmation & 1-hour reminder email is previewed here so you can test the
              full flow immediately.
            </div>
          </div>

          {emailLogs.length === 0 ? (
            <div className="empty-state">
              No emails sent yet. Request an OTP or confirm a booking to see messages here!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {emailLogs.map((log) => {
                const isOtp = log.type === "OTP";
                const isReminder = log.type.startsWith("REMINDER");
                return (
                  <div key={log.id} className="outbox-item">
                    <div className="outbox-item-top">
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span
                          className={`badge ${
                            isOtp ? "badge-blue" : isReminder ? "badge-amber" : "badge-green"
                          }`}
                        >
                          {isOtp ? (
                            <KeyRound size={11} />
                          ) : isReminder ? (
                            <BellRing size={11} />
                          ) : (
                            <CheckCircle2 size={11} />
                          )}
                          {log.type.replace("_", " ")}
                        </span>
                        <span className="badge badge-slate">{log.status}</span>
                      </div>
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        {new Date(log.timestamp).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 6 }}>
                      To: <span style={{ color: "#0b6e4f" }}>{log.toEmail}</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0f1f38", marginTop: 2 }}>
                      {log.subject}
                    </div>
                    {log.otpPreview && (
                      <div className="otp-preview-pill">
                        OTP Code: <strong>{log.otpPreview}</strong>
                      </div>
                    )}
                    <pre className="outbox-body">{log.body}</pre>
                    {log.error && (
                      <div style={{ fontSize: 11.5, color: "#b91c1c", marginTop: 4 }}>
                        Error: {log.error}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
