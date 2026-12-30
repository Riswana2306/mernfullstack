import React, { useState } from "react";
import {
  QrCode,
  CalendarClock,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
  Search,
  BellRing,
  Mail,
} from "lucide-react";
import { ALL_SLOTS } from "../data/stations";
import {
  buildGoogleMapsUrl,
  formatINR,
  getTodayISO,
  seededSlotTakenCount,
} from "../utils/helpers";
import { formatReminderCountdown } from "../services/reminderService";
import { useApp } from "../context/AppContext";
import FuelSticker from "./FuelSticker";

export default function BookingsTab({
  bookings,
  stations,
  onViewPass,
  onCancelBooking,
  onCompleteBooking,
  onRescheduleBooking,
  t,
}) {
  const { triggerReminderNow } = useApp();
  const [statusFilter, setStatusFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [rescheduleId, setRescheduleId] = useState(null);
  const [newDate, setNewDate] = useState(getTodayISO());
  const [newSlot, setNewSlot] = useState("");
  const [rescheduleError, setRescheduleError] = useState("");

  const filtered = bookings.filter((b) => {
    const matchStatus = statusFilter === "All" || b.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      b.id.toLowerCase().includes(q) ||
      b.stationName.toLowerCase().includes(q) ||
      b.vehicle.toLowerCase().includes(q) ||
      b.driverName.toLowerCase().includes(q) ||
      (b.email || "").toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const confirmedCount = bookings.filter((b) => b.status === "Confirmed").length;
  const completedCount = bookings.filter((b) => b.status === "Completed").length;
  const totalSaved = bookings
    .filter((b) => b.status !== "Cancelled")
    .reduce((sum, b) => sum + (b.bill.savingsVsPetrol || 0), 0);
  const totalCngKg = bookings
    .filter((b) => b.status !== "Cancelled" && b.fuel === "CNG")
    .reduce((sum, b) => sum + (b.quantity || 0), 0);

  function saveReschedule(booking) {
    setRescheduleError("");
    if (!newDate || newDate < getTodayISO()) {
      setRescheduleError("Please select today or a future date.");
      return;
    }
    if (!newSlot) {
      setRescheduleError("Please select a time slot.");
      return;
    }
    const station = stations.find((s) => s.id === booking.stationId);
    const max = station?.dispensers || 3;
    const baseTaken = seededSlotTakenCount(booking.stationId, newDate, newSlot, max);
    const otherActive = bookings.filter(
      (x) =>
        x.id !== booking.id &&
        x.stationId === booking.stationId &&
        x.date === newDate &&
        x.time === newSlot &&
        x.status === "Confirmed"
    ).length;
    if (baseTaken + otherActive >= max) {
      setRescheduleError("That slot is full. Choose another time.");
      return;
    }
    const dupVehicle = bookings.some(
      (x) =>
        x.id !== booking.id &&
        x.stationId === booking.stationId &&
        x.date === newDate &&
        x.time === newSlot &&
        x.vehicle === booking.vehicle &&
        x.status === "Confirmed"
    );
    if (dupVehicle) {
      setRescheduleError("This vehicle already has a booking in that slot.");
      return;
    }
    onRescheduleBooking(booking.id, newDate, newSlot);
    setRescheduleId(null);
  }

  return (
    <div>
      <div className="stats-grid">
        <div className="kpi-card">
          <div className="k-lbl">Active Bookings</div>
          <div className="k-val">{confirmedCount}</div>
          <div className="k-sub">Ready for check-in</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Completed Fills</div>
          <div className="k-val">{completedCount}</div>
          <div className="k-sub">{bookings.length} total orders</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Total CNG Booked</div>
          <div className="k-val">{totalCngKg.toFixed(1)} kg</div>
          <div className="k-sub">Greater Chennai</div>
        </div>
        <div className="kpi-card">
          <div className="k-lbl">Saved vs Petrol</div>
          <div className="k-val">{formatINR(totalSaved, false)}</div>
          <div className="k-sub">Est. fuel savings</div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t.myBookings}</h2>
          <div className="filter-pills" style={{ margin: 0 }}>
            {[
              { id: "All", label: t.all },
              { id: "Confirmed", label: t.confirmed },
              { id: "Completed", label: t.completed },
              { id: "Cancelled", label: t.cancelled },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill ${statusFilter === tab.id ? "active" : ""}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="search-row" style={{ marginBottom: 16 }}>
          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search booking ID, vehicle number, email, or station…"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">{t.emptyBookings}</div>
        ) : (
          filtered.map((b) => {
            const station = stations.find((s) => s.id === b.stationId);
            const isEditingSlot = rescheduleId === b.id;

            return (
              <div className="booking-card" key={b.id}>
                <div className="booking-card-top">
                  <div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 6 }}>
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
                      <span className="badge badge-slate">{b.id}</span>
                      <span className="badge badge-blue">{b.payment.method}</span>
                      <FuelSticker fuel={b.fuel} size="xs" />
                    </div>
                    <h3 style={{ margin: 0, fontSize: 16 }}>{b.stationName}</h3>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#0b6e4f" }}>
                      {formatINR(b.bill.total)}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>
                      {b.payment.status}
                    </div>
                  </div>
                </div>

                <div className="booking-meta-grid">
                  <div>
                    <span className="bm-lbl">Fuel &amp; Qty</span>
                    <strong>
                      {b.quantity} {b.unit} {b.fuel}
                    </strong>
                  </div>
                  <div>
                    <span className="bm-lbl">Vehicle / Driver</span>
                    <strong>
                      {b.vehicle} · {b.driverName}
                    </strong>
                  </div>
                  <div>
                    <span className="bm-lbl">Date &amp; Slot</span>
                    <strong>
                      {b.date} · {b.time}
                    </strong>
                  </div>
                  <div>
                    <span className="bm-lbl" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                      <Mail size={10} /> Email &amp; 1-Hr Reminder
                    </span>
                    <strong style={{ fontSize: 11.5, wordBreak: "break-word" }}>
                      {b.email ? (
                        <>
                          {b.email}
                          {b.reminder && (
                            <span
                              style={{
                                display: "block",
                                fontSize: 10.5,
                                color:
                                  b.reminder.status === "Sent" ? "#0b6e4f" : "#b45309",
                              }}
                            >
                              {b.reminder.status === "Sent"
                                ? "Reminder Sent"
                                : b.reminder.status === "Skipped"
                                  ? "Cancelled"
                                  : `Due: ${formatReminderCountdown(b.reminder.scheduledFor)}`}
                            </span>
                          )}
                        </>
                      ) : (
                        "—"
                      )}
                    </strong>
                  </div>
                </div>

                {isEditingSlot && (
                  <div
                    style={{
                      background: "#f8fafc",
                      padding: 12,
                      borderRadius: 10,
                      marginBottom: 12,
                      border: "1px solid var(--border-strong)",
                    }}
                  >
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <input
                        type="date"
                        className="select-inline"
                        min={getTodayISO()}
                        value={newDate}
                        onChange={(e) => setNewDate(e.target.value)}
                      />
                      <select
                        className="select-inline"
                        value={newSlot}
                        onChange={(e) => setNewSlot(e.target.value)}
                      >
                        {ALL_SLOTS.map((sl) => {
                          const max = station?.dispensers || 3;
                          const taken =
                            seededSlotTakenCount(b.stationId, newDate, sl, max) +
                            bookings.filter(
                              (x) =>
                                x.id !== b.id &&
                                x.stationId === b.stationId &&
                                x.date === newDate &&
                                x.time === sl &&
                                x.status === "Confirmed"
                            ).length;
                          const full = taken >= max;
                          return (
                            <option key={sl} value={sl} disabled={full}>
                              {sl} {full ? "(Full)" : `(${max - taken} free)`}
                            </option>
                          );
                        })}
                      </select>
                      <button
                        type="button"
                        className="btn-sm btn-sm-primary"
                        onClick={() => saveReschedule(b)}
                      >
                        Save Slot
                      </button>
                      <button
                        type="button"
                        className="btn-sm"
                        onClick={() => {
                          setRescheduleId(null);
                          setRescheduleError("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                    {rescheduleError && (
                      <div style={{ color: "#b91c1c", fontSize: 12, fontWeight: 600, marginTop: 6 }}>
                        {rescheduleError}
                      </div>
                    )}
                  </div>
                )}

                <div className="booking-actions">
                  <button
                    type="button"
                    className="btn-sm btn-sm-primary"
                    onClick={() => onViewPass(b)}
                  >
                    <QrCode size={14} />
                    <span>{t.viewPass}</span>
                  </button>

                  {b.email && b.status === "Confirmed" && (
                    <button
                      type="button"
                      className="btn-sm"
                      onClick={() => triggerReminderNow(b.id, true)}
                      title="Preview 1-hour-before reminder email right now"
                    >
                      <BellRing size={14} />
                      <span>Test Reminder</span>
                    </button>
                  )}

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

                  {b.status === "Confirmed" && (
                    <>
                      <button
                        type="button"
                        className="btn-sm"
                        onClick={() => {
                          setRescheduleId(b.id);
                          setNewDate(b.date);
                          setNewSlot(b.time);
                          setRescheduleError("");
                        }}
                      >
                        <CalendarClock size={14} />
                        <span>{t.reschedule}</span>
                      </button>

                      <button
                        type="button"
                        className="btn-sm btn-sm-gpay"
                        onClick={() => onCompleteBooking(b.id)}
                      >
                        <CheckCircle2 size={14} />
                        <span>{t.markDone}</span>
                      </button>

                      <button
                        type="button"
                        className="btn-sm btn-sm-danger"
                        onClick={() => onCancelBooking(b.id)}
                      >
                        <RotateCcw size={14} />
                        <span>
                          {b.payment.status.startsWith("UTR Submitted") ||
                          b.payment.status === "Paid / Verified"
                            ? t.cancelRefund
                            : "Cancel Booking"}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
