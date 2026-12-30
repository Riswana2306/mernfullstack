import React, { useEffect, useMemo, useState } from "react";
import {
  Fuel,
  Calendar,
  Tag,
  Leaf,
  ShieldCheck,
  IndianRupee,
  Clock,
  Smartphone,
  X,
  Mail,
  KeyRound,
  CheckCircle2,
  BellRing,
} from "lucide-react";
import {
  VEHICLE_TYPES,
  TIME_SLOT_GROUPS,
  ADDONS,
  PROMO_CODES,
  ZONES,
} from "../data/stations";
import {
  calculateBill,
  formatINR,
  getNextDays,
  getTodayISO,
  seededSlotTakenCount,
  validateEmail,
} from "../utils/helpers";
import { useApp } from "../context/AppContext";
import FuelSticker from "./FuelSticker";

export default function BookingPanel({
  stations,
  selectedStation,
  onSelectStation,
  fuel,
  onChangeFuel,
  vehicleTypeId,
  onChangeVehicleType,
  amountMode,
  setAmountMode,
  quantity,
  setQuantity,
  budgetAmount,
  setBudgetAmount,
  driverName,
  setDriverName,
  email,
  setEmail,
  emailVerified,
  setEmailVerified,
  phone,
  setPhone,
  sameGpayPhone,
  setSameGpayPhone,
  gpayPhone,
  setGpayPhone,
  vehicleNumber,
  setVehicleNumber,
  date,
  setDate,
  time,
  setTime,
  selectedAddons,
  onToggleAddon,
  promoInput,
  setPromoInput,
  appliedPromoCode,
  onApplyPromo,
  onClearPromo,
  formError,
  bookings,
  onProceedGPay,
  onPayAtStation,
  t,
  lang,
}) {
  const { fuelRates, requestEmailOtp, verifyEmailOtp, setOutboxOpen } = useApp();
  const rate = fuelRates[fuel] || fuelRates.CNG;
  const vehicleObj =
    VEHICLE_TYPES.find((v) => v.id === vehicleTypeId) || null;

  // Booking Email OTP State
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpMsg, setOtpMsg] = useState("");
  const [otpErr, setOtpErr] = useState("");
  const [demoOtpHint, setDemoOtpHint] = useState(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleSendBookingOtp() {
    setOtpErr("");
    setOtpMsg("");
    setDemoOtpHint(null);
    if (!validateEmail(email)) {
      setOtpErr("Enter a valid email address first.");
      return;
    }
    setOtpSending(true);
    const res = await requestEmailOtp({
      email,
      name: driverName || "Customer",
      purpose: "Booking Verification",
    });
    setOtpSending(false);
    if (!res.ok) {
      setOtpErr(res.error);
      return;
    }
    setOtpSent(true);
    setCooldown(25);
    if (res.demoOtp) {
      setDemoOtpHint(res.demoOtp);
      setOtpMsg("Demo OTP generated (EmailJS not configured yet).");
    } else {
      setOtpMsg(`OTP sent to ${email}! Check your inbox.`);
    }
  }

  function handleVerifyBookingOtp() {
    setOtpErr("");
    const res = verifyEmailOtp({
      email,
      purpose: "Booking Verification",
      code: otpInput,
    });
    if (!res.ok) {
      setOtpErr(res.error);
      return;
    }
    setEmailVerified(true);
    setOtpSent(false);
    setDemoOtpHint(null);
    setOtpInput("");
    setOtpMsg("Email verified! 1-hour slot reminder enabled.");
  }

  const effectiveQty = useMemo(() => {
    if (amountMode === "budget") {
      const b = Math.max(0, Number(budgetAmount) || 0);
      return b > 0 ? Number((b / rate.price).toFixed(2)) : 0;
    }
    return Math.max(0, Number(quantity) || 0);
  }, [amountMode, budgetAmount, quantity, rate.price]);

  const bill = useMemo(
    () =>
      calculateBill({
        fuel,
        quantity: effectiveQty,
        selectedAddons,
        promoCode: appliedPromoCode,
        fuelRates,
      }),
    [fuel, effectiveQty, selectedAddons, appliedPromoCode, fuelRates]
  );

  const nextDays = useMemo(() => getNextDays(6), []);
  const availableStations = stations.filter((s) => s.fuels.includes(fuel));
  const groupedZones = ZONES.filter((z) => z !== "All");

  const quickQtyPresets =
    fuel === "CNG" ? [4, 6, 8, 10, 12, 16] : [5, 10, 15, 25, 35];
  const quickBudgetPresets = [200, 500, 750, 1000, 1500];

  function getSlotOccupancy(slotLabel) {
    if (!selectedStation) return { taken: 0, max: 3, full: false };
    const max = selectedStation.dispensers || 3;
    const baseTaken = seededSlotTakenCount(
      selectedStation.id,
      date,
      slotLabel,
      max
    );
    const activeAtSlot = bookings.filter(
      (b) =>
        b.stationId === selectedStation.id &&
        b.date === date &&
        b.time === slotLabel &&
        b.status === "Confirmed"
    ).length;
    const totalTaken = Math.min(max, baseTaken + activeAtSlot);
    return { taken: totalTaken, max, full: totalTaken >= max };
  }

  return (
    <section className="card booking-sticky">
      <div className="card-header">
        <h2 className="card-title">
          <Fuel size={20} color="#0b6e4f" />
          <span>{t.bookingTitle}</span>
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <FuelSticker fuel={fuel} size="xs" />
          <span className="badge badge-green">
            ₹{rate.price.toFixed(2)}/{rate.unit}
          </span>
        </div>
      </div>

      {/* Selected station preview */}
      {selectedStation ? (
        <div className="selected-station-box">
          <div className="ss-title">{selectedStation.name}</div>
          <div className="ss-sub">
            {selectedStation.zone} · {selectedStation.pincode} ·{" "}
            {selectedStation.provider} · {selectedStation.hours}
          </div>
        </div>
      ) : (
        <div
          className="selected-station-box"
          style={{
            background: "#f8fafc",
            borderColor: "var(--border-strong)",
            color: "#475569",
          }}
        >
          <div className="ss-title" style={{ color: "#334155" }}>
            Select a Chennai CNG station to begin
          </div>
          <div className="ss-sub">
            Click any pin on the map, a station card, or pick from the dropdown below.
          </div>
        </div>
      )}

      {/* Station dropdown grouped by ALL Chennai Zones */}
      <div className="field">
        <label>
          <span>{t.stationLabel}</span>
          <span className="field-hint">
            {availableStations.length} stations across Chennai
          </span>
        </label>
        <select
          className="select"
          value={selectedStation?.id || ""}
          onChange={(e) => {
            const val = e.target.value;
            onSelectStation(val ? Number(val) : null);
            setTime("");
          }}
        >
          <option value="">-- Choose a Chennai station --</option>
          {groupedZones.map((zoneName) => {
            const inZone = availableStations.filter((s) => s.zone === zoneName);
            if (inZone.length === 0) return null;
            return (
              <optgroup key={zoneName} label={`${zoneName} Chennai (${inZone.length})`}>
                {inZone.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName} ({s.pincode}) — {s.distanceKm} km · ~{s.avgWaitMins}m
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>

      {/* Fuel Type — Die-Cut SVG Stickers! */}
      <div className="field">
        <label>{t.fuelType}</label>
        <div className="fuel-grid">
          {Object.values(fuelRates).map((item) => (
            <button
              key={item.key}
              type="button"
              className={`fuel-btn sticker-choice-btn ${fuel === item.key ? "active" : ""}`}
              onClick={() => onChangeFuel(item.key)}
            >
              <FuelSticker fuel={item.key} size="sm" />
              <small>
                ₹{item.price.toFixed(2)}/{item.unit}
              </small>
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Type — optional preset */}
      <div className="field">
        <label>{t.vehicleType}</label>
        <div className="vehicle-grid">
          {VEHICLE_TYPES.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`vehicle-btn ${vehicleTypeId === v.id ? "active" : ""}`}
              onClick={() => onChangeVehicleType(v)}
            >
              <span className="v-icon">{v.icon}</span>
              <span>{lang === "ta" ? v.labelTa : v.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quantity vs Budget Mode */}
      <div className="field">
        <label>
          <span>
            {amountMode === "qty"
              ? `Fuel Quantity (${rate.unit})`
              : "Exact Amount (₹)"}
          </span>
          <div className="mode-toggle">
            <button
              type="button"
              className={amountMode === "qty" ? "active" : ""}
              onClick={() => setAmountMode("qty")}
            >
              {t.qtyMode}
            </button>
            <button
              type="button"
              className={amountMode === "budget" ? "active" : ""}
              onClick={() => setAmountMode("budget")}
            >
              {t.budgetMode}
            </button>
          </div>
        </label>

        {amountMode === "qty" ? (
          <>
            <div className="qty-row">
              <input
                type="range"
                className="qty-slider"
                min={0}
                max={rate.maxQty}
                step={rate.step}
                value={Number(quantity) || 0}
                onChange={(e) =>
                  setQuantity(Number(e.target.value) === 0 ? "" : e.target.value)
                }
              />
              <input
                type="number"
                className="input qty-num"
                min={0}
                max={rate.maxQty}
                step={rate.step}
                placeholder={`0 ${rate.unit}`}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="preset-chips">
              {quickQtyPresets.map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`pill ${Number(quantity) === q ? "active" : ""}`}
                  onClick={() => setQuantity(String(q))}
                >
                  {q} {rate.unit}
                </button>
              ))}
              {quantity !== "" && Number(quantity) > 0 && (
                <button
                  type="button"
                  className="pill"
                  onClick={() => setQuantity("")}
                >
                  Clear
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="qty-row">
              <input
                type="range"
                className="qty-slider"
                min={0}
                max={3000}
                step={50}
                value={Number(budgetAmount) || 0}
                onChange={(e) =>
                  setBudgetAmount(
                    Number(e.target.value) === 0 ? "" : e.target.value
                  )
                }
              />
              <input
                type="number"
                className="input qty-num"
                min={0}
                max={5000}
                step={10}
                placeholder="₹0"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
              />
            </div>
            <div className="preset-chips">
              {quickBudgetPresets.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`pill ${Number(budgetAmount) === amt ? "active" : ""}`}
                  onClick={() => setBudgetAmount(String(amt))}
                >
                  ₹{amt}
                </button>
              ))}
              {effectiveQty > 0 && (
                <span className="badge badge-slate">
                  ≈ {effectiveQty.toFixed(2)} {rate.unit} {fuel}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Savings & Mileage Strip */}
      <div className="savings-strip">
        <div>
          <strong>{bill.estimatedRangeKm > 0 ? `~${bill.estimatedRangeKm} km` : "—"}</strong>
          <span>{t.estRange}</span>
        </div>
        <div>
          <strong>
            {fuel === "CNG" && bill.savingsVsPetrol > 0
              ? formatINR(bill.savingsVsPetrol, false)
              : "—"}
          </strong>
          <span>{t.petrolSavings}</span>
        </div>
        <div>
          <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Leaf size={13} />
            {fuel === "CNG" && bill.co2SavedKg > 0 ? `${bill.co2SavedKg} kg` : "—"}
          </strong>
          <span>CO₂ Saved</span>
        </div>
      </div>

      {/* Driver Details */}
      <div className="two-col">
        <div className="field">
          <label>{t.driverName}</label>
          <input
            type="text"
            className="input"
            placeholder="e.g. Karthik Raja"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
        </div>
        <div className="field">
          <label>{t.mobileNumber}</label>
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

      {/* Email + OTP Verification + 1-Hr Reminder */}
      <div className="email-otp-card">
        <div className="field" style={{ marginBottom: 8 }}>
          <label>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <Mail size={14} color="#0b6e4f" /> {t.emailLabel}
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
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailVerified(false);
                setOtpSent(false);
                setOtpMsg("");
                setOtpErr("");
              }}
            />
            <button
              type="button"
              className="btn-sm btn-sm-primary"
              style={{ whiteSpace: "nowrap", padding: "0 12px" }}
              onClick={handleSendBookingOtp}
              disabled={otpSending || cooldown > 0}
            >
              <KeyRound size={13} />
              <span>
                {otpSending
                  ? "Sending…"
                  : cooldown > 0
                    ? `${cooldown}s`
                    : otpSent
                      ? "Resend"
                      : "Send OTP"}
              </span>
            </button>
          </div>
        </div>

        <div className="reminder-inline-hint">
          <BellRing size={13} />
          <span>
            Automatic reminder email is scheduled <strong>1 hour before</strong> your slot!
          </span>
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
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
            />
            <button
              type="button"
              className="btn-sm btn-sm-gpay"
              style={{ whiteSpace: "nowrap", padding: "0 14px" }}
              onClick={handleVerifyBookingOtp}
            >
              Verify OTP
            </button>
          </div>
        )}

        {otpErr && (
          <div style={{ color: "#b91c1c", fontSize: 12, fontWeight: 600, marginTop: 6 }}>
            {otpErr}
          </div>
        )}
        {otpMsg && !otpErr && (
          <div style={{ color: "#0b6e4f", fontSize: 12, fontWeight: 600, marginTop: 6 }}>
            {otpMsg}
          </div>
        )}
      </div>

      <div className="field">
        <label>
          <span>{t.gpayMobile}</span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11.5,
              fontWeight: 600,
              color: "#0b6e4f",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={sameGpayPhone}
              onChange={(e) => {
                setSameGpayPhone(e.target.checked);
                if (e.target.checked) setGpayPhone(phone);
              }}
              style={{ accentColor: "#0b6e4f", width: 14, height: 14 }}
            />
            {t.sameAsDriverMobile}
          </span>
        </label>
        <input
          type="tel"
          className="input"
          maxLength={10}
          placeholder="GPay registered mobile (10 digits)"
          disabled={sameGpayPhone}
          value={sameGpayPhone ? phone : gpayPhone}
          onChange={(e) => setGpayPhone(e.target.value.replace(/\D/g, ""))}
          style={sameGpayPhone ? { background: "#f1f5f9", color: "#475569" } : undefined}
        />
      </div>

      <div className="field">
        <label>
          <span>{t.vehicleNumber}</span>
          <span className="field-hint">Format: TN 01 AB 1234</span>
        </label>
        <input
          type="text"
          className="input"
          placeholder="TN 09 CD 4567"
          value={vehicleNumber}
          onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
        />
      </div>

      {/* Date Picker */}
      <div className="field">
        <label>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Calendar size={14} color="#0b6e4f" /> {t.appointmentDate}
          </span>
          <input
            type="date"
            min={getTodayISO()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setTime("");
            }}
            style={{
              border: "1px solid var(--border-strong)",
              borderRadius: 8,
              padding: "3px 8px",
              fontSize: 12,
            }}
          />
        </label>
        <div className="date-strip">
          {nextDays.map((d) => (
            <button
              key={d.iso}
              type="button"
              className={`date-chip ${date === d.iso ? "active" : ""}`}
              onClick={() => {
                setDate(d.iso);
                setTime("");
              }}
            >
              <span className="wd">{d.weekday}</span>
              <span className="dt">{d.shortDate}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Time Slots */}
      <div className="field">
        <label>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Clock size={14} color="#0b6e4f" /> {t.timeSlot}
          </span>
          <span className="field-hint">
            {!selectedStation
              ? "Select station first"
              : time
                ? `Selected: ${time}`
                : "Pick a slot"}
          </span>
        </label>
        {TIME_SLOT_GROUPS.map((grp) => (
          <div key={grp.group}>
            <div className="slot-group-label">
              {lang === "ta" ? grp.groupTa : grp.group}
            </div>
            <div className="slot-grid">
              {grp.slots.map((slot) => {
                const occ = getSlotOccupancy(slot);
                const left = Math.max(0, occ.max - occ.taken);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={!selectedStation || occ.full}
                    className={`slot-btn ${time === slot ? "active" : ""}`}
                    onClick={() => setTime(slot)}
                  >
                    <span className="st-time">{slot}</span>
                    <span className="st-left">
                      {!selectedStation
                        ? "—"
                        : occ.full
                          ? "Full"
                          : `${left}/${occ.max} free`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Optional Add-ons */}
      <div className="field">
        <label>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <ShieldCheck size={14} color="#0b6e4f" /> {t.optionalAddons}
          </span>
        </label>
        {ADDONS.map((addon) => {
          const checked = selectedAddons.includes(addon.id);
          return (
            <label
              key={addon.id}
              className={`addon-item ${checked ? "checked" : ""}`}
              style={{ marginBottom: 7 }}
            >
              <div className="addon-left">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleAddon(addon.id)}
                />
                <div>
                  <div className="addon-title">
                    {lang === "ta" ? addon.labelTa : addon.label}
                  </div>
                  <div className="addon-desc">{addon.desc}</div>
                </div>
              </div>
              <span className="addon-price">
                {addon.price === 0 ? "FREE" : `+₹${addon.price}`}
              </span>
            </label>
          );
        })}
      </div>

      {/* Promo Code */}
      <div className="field">
        <label>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Tag size={14} color="#0b6e4f" /> {t.promoCode}
          </span>
          {bill.appliedPromo && (
            <button
              type="button"
              className="badge badge-green"
              style={{ border: "none", cursor: "pointer" }}
              onClick={onClearPromo}
              title="Remove promo code"
            >
              {bill.appliedPromo.code} <X size={11} />
            </button>
          )}
        </label>
        <div className="promo-row">
          <input
            type="text"
            className="input"
            placeholder="CNG20 / CHENNAI50 / FIRSTFILL"
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
          />
          <button
            type="button"
            className="btn-sm btn-sm-primary"
            onClick={() => onApplyPromo(promoInput, bill.fuelCost)}
            style={{ whiteSpace: "nowrap", padding: "0 14px" }}
          >
            {t.applyBtn}
          </button>
        </div>
        <div className="preset-chips">
          {PROMO_CODES.map((p) => (
            <button
              key={p.code}
              type="button"
              className={`pill ${appliedPromoCode === p.code ? "active" : ""}`}
              onClick={() => {
                setPromoInput(p.code);
                onApplyPromo(p.code, bill.fuelCost);
              }}
            >
              {p.code}: {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transparent Exact Bill */}
      <div className="bill-box">
        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            color: "#334155",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <IndianRupee size={13} /> {t.costBreakdown}
          </span>
          <span style={{ fontSize: 10.5, color: "#0b6e4f" }}>Tax-inclusive · No extra fee</span>
        </div>

        <div className="bill-line">
          <span>
            {t.fuelCost} ({bill.quantity} {bill.unit} × ₹{bill.unitPrice.toFixed(2)})
          </span>
          <strong>{formatINR(bill.fuelCost)}</strong>
        </div>

        {bill.addonsTotal > 0 && (
          <div className="bill-line">
            <span>{t.addonsFee}</span>
            <strong>{formatINR(bill.addonsTotal)}</strong>
          </div>
        )}

        {bill.discount > 0 && (
          <div className="bill-line discount">
            <span>
              {t.promoDiscount} ({bill.appliedPromo?.code})
            </span>
            <span>−{formatINR(bill.discount)}</span>
          </div>
        )}

        <div className="bill-total">
          <span>{t.totalPayable}</span>
          <span className="amt">{formatINR(bill.total)}</span>
        </div>
      </div>

      {formError && <div className="error-banner">{formError}</div>}

      <button
        type="button"
        className="btn-gpay"
        onClick={() => onProceedGPay(bill, vehicleObj)}
      >
        <Smartphone size={18} />
        <span>
          {t.payWithGpay} · {formatINR(bill.total)}
        </span>
      </button>

      <button
        type="button"
        className="btn-secondary-full"
        onClick={() => onPayAtStation(bill, vehicleObj)}
      >
        {t.payAtStation} ({formatINR(bill.total)})
      </button>
    </section>
  );
}
