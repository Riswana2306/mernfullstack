import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  X,
  Printer,
  Share2,
  ExternalLink,
  CheckCircle2,
  Clock,
  XCircle,
  BellRing,
  Mail,
} from "lucide-react";
import {
  buildGoogleMapsUrl,
  buildWhatsAppShareText,
  formatINR,
} from "../utils/helpers";
import { formatReminderCountdown } from "../services/reminderService";
import FuelSticker from "./FuelSticker";

export default function ReceiptModal({ booking, station, onClose }) {
  const [passQr, setPassQr] = useState("");

  useEffect(() => {
    if (!booking) return;
    const payload = JSON.stringify({
      id: booking.id,
      station: booking.stationShort,
      fuel: booking.fuel,
      qty: `${booking.quantity}${booking.unit}`,
      vehicle: booking.vehicle,
      slot: `${booking.date} ${booking.time}`,
      amount: booking.bill.total,
      txn: booking.payment.txnId,
      status: booking.payment.status,
    });
    let cancelled = false;
    QRCode.toDataURL(payload, { width: 160, margin: 1 })
      .then((u) => {
        if (!cancelled) setPassQr(u);
      })
      .catch(() => {
        if (!cancelled) setPassQr("");
      });
    return () => {
      cancelled = true;
    };
  }, [booking]);

  useEffect(() => {
    if (!booking) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booking, onClose]);

  if (!booking) return null;

  const isConfirmed = booking.status === "Confirmed";
  const isCancelled = booking.status === "Cancelled";
  const isVerifiedPaid = booking.payment.status === "Paid / Verified";

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card wide" role="dialog" aria-modal="true">
        <div className="modal-header no-print">
          <div style={{ fontWeight: 800, fontSize: 16 }}>
            Digital CNG Check-in Pass
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="receipt-pass printable-receipt">
            <div className="receipt-qr-row">
              {passQr && <img src={passQr} alt="Station check-in QR code" />}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                  <span
                    className={`badge ${
                      isCancelled
                        ? "badge-red"
                        : isConfirmed
                          ? "badge-green"
                          : "badge-blue"
                    }`}
                  >
                    {isCancelled ? (
                      <XCircle size={12} />
                    ) : isConfirmed ? (
                      <CheckCircle2 size={12} />
                    ) : (
                      <Clock size={12} />
                    )}
                    {booking.status}
                  </span>
                  <span className={`badge ${isVerifiedPaid ? "badge-green" : "badge-blue"}`}>
                    {booking.payment.method}
                  </span>
                </div>
                <h3 style={{ margin: "0 0 4px", fontSize: 18 }}>
                  {booking.stationName}
                </h3>
                <div style={{ fontSize: 12.5, color: "#475569" }}>
                  Booking ID: <strong>{booking.id}</strong>
                </div>
                <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <FuelSticker fuel={booking.fuel} size="sm" />
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Show this QR at the dispenser lane.
                  </span>
                </div>
              </div>
            </div>

            <div className="booking-meta-grid">
              <div>
                <span className="bm-lbl">Driver</span>
                <strong>{booking.driverName}</strong>
              </div>
              <div>
                <span className="bm-lbl">Mobile</span>
                <strong>+91 {booking.phone}</strong>
              </div>
              {booking.email && (
                <div>
                  <span className="bm-lbl" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <Mail size={10} /> Email
                  </span>
                  <strong style={{ wordBreak: "break-word" }}>{booking.email}</strong>
                </div>
              )}
              <div>
                <span className="bm-lbl">Vehicle</span>
                <strong>{booking.vehicle}</strong>
              </div>
              <div>
                <span className="bm-lbl">Fuel</span>
                <strong>
                  {booking.quantity} {booking.unit} {booking.fuel}
                </strong>
              </div>
              <div>
                <span className="bm-lbl">Date</span>
                <strong>{booking.date}</strong>
              </div>
              <div>
                <span className="bm-lbl">Time Slot</span>
                <strong>{booking.time}</strong>
              </div>
              <div>
                <span className="bm-lbl">Total Amount</span>
                <strong style={{ color: "#0b6e4f" }}>
                  {formatINR(booking.bill.total)}
                </strong>
              </div>
              <div>
                <span className="bm-lbl">Payment Status</span>
                <strong>{booking.payment.status}</strong>
              </div>
            </div>

            {booking.reminder && (
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: 10,
                  padding: "8px 12px",
                  marginBottom: 12,
                  fontSize: 12,
                  color: "#92400e",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <BellRing size={14} />
                <span>
                  1-Hr Email Reminder ({booking.reminder.email}):{" "}
                  <strong>
                    {booking.reminder.status === "Sent"
                      ? "Sent!"
                      : booking.reminder.status === "Skipped"
                        ? "Cancelled"
                        : `Scheduled (${formatReminderCountdown(booking.reminder.scheduledFor)})`}
                  </strong>
                </span>
              </div>
            )}

            <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.6 }}>
              <div>
                <strong>Txn ID:</strong> <code>{booking.payment.txnId}</code>
                {booking.payment.utr && (
                  <>
                    {" "}
                    · <strong>UTR:</strong> <code>{booking.payment.utr}</code>
                  </>
                )}
              </div>
              {booking.payment.payeeUpiId && (
                <div>
                  <strong>Paid To (Linked Account):</strong>{" "}
                  <code>{booking.payment.payeeUpiId}</code>
                </div>
              )}
              <div>
                <strong>Breakdown:</strong> Fuel {formatINR(booking.bill.fuelCost)}
                {booking.bill.addonsTotal > 0
                  ? ` + Add-ons ${formatINR(booking.bill.addonsTotal)}`
                  : ""}
                {booking.bill.discount > 0
                  ? ` − Discount ${formatINR(booking.bill.discount)}`
                  : ""}{" "}
                (No extra slot fee / tax-inclusive)
              </div>
            </div>
          </div>

          <div
            className="no-print"
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              marginTop: 16,
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-sm btn-sm-primary"
                onClick={() => window.print()}
              >
                <Printer size={14} />
                <span>Print / PDF Receipt</span>
              </button>

              <a
                href={buildWhatsAppShareText(booking)}
                target="_blank"
                rel="noreferrer"
                className="btn-sm"
              >
                <Share2 size={14} />
                <span>WhatsApp</span>
              </a>

              {station && (
                <a
                  href={buildGoogleMapsUrl(station)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-sm"
                >
                  <ExternalLink size={14} />
                  <span>Maps</span>
                </a>
              )}
            </div>

            <button type="button" className="btn-sm" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
