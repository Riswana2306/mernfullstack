import {
  FUEL_RATES,
  PROMO_CODES,
  ADDONS,
} from "../data/stations";

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function formatINR(amount, showDecimals = true) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
}

export function getTodayISO() {
  return new Date().toLocaleDateString("en-CA");
}

export function getNextDays(count = 6) {
  const days = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = d.toLocaleDateString("en-CA");
    const weekday =
      i === 0
        ? "Today"
        : i === 1
          ? "Tomorrow"
          : d.toLocaleDateString("en-IN", { weekday: "short" });
    const shortDate = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
    days.push({ iso, weekday, shortDate });
  }
  return days;
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

/**
 * Transparent pricing — ZERO auto-added slot fee and ZERO surprise extra GST.
 * Chennai retail fuel rates are already tax-inclusive.
 * Supports optional customRates override from Admin Panel.
 */
export function calculateBill({
  fuel,
  quantity,
  selectedAddons = [],
  promoCode = "",
  fuelRates = FUEL_RATES,
}) {
  const ratesMap = fuelRates || FUEL_RATES;
  const rate = ratesMap[fuel] || ratesMap.CNG || FUEL_RATES.CNG;
  const petrolRate = ratesMap.Petrol || FUEL_RATES.Petrol;
  const qty = Math.max(0, Number(quantity) || 0);
  const fuelCost = round2(qty * rate.price);

  const addonsTotal = selectedAddons.reduce((sum, id) => {
    const item = ADDONS.find((a) => a.id === id);
    return sum + (item ? item.price : 0);
  }, 0);

  const subtotal = round2(fuelCost + addonsTotal);

  let discount = 0;
  let appliedPromo = null;
  const cleanCode = promoCode.trim().toUpperCase();
  if (cleanCode && fuelCost > 0) {
    const promo = PROMO_CODES.find((p) => p.code === cleanCode);
    if (promo && fuelCost >= promo.minAmount) {
      if (promo.type === "flat") {
        discount = promo.value;
      } else if (promo.type === "percent") {
        discount = round2((fuelCost * promo.value) / 100);
        if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);
      }
      appliedPromo = promo;
    }
  }

  discount = Math.min(discount, subtotal);
  const total = round2(Math.max(0, subtotal - discount));

  const estimatedRangeKm = Math.round(qty * rate.mileageFactor);
  const petrolEquivalentLitres = estimatedRangeKm / petrolRate.mileageFactor;
  const petrolEquivalentCost = round2(petrolEquivalentLitres * petrolRate.price);
  const savingsVsPetrol =
    fuel === "CNG" && qty > 0 ? Math.max(0, round2(petrolEquivalentCost - fuelCost)) : 0;
  const co2SavedKg =
    fuel === "CNG" && qty > 0
      ? Math.max(
          0,
          round2(
            petrolEquivalentLitres * petrolRate.co2PerUnit -
              qty * rate.co2PerUnit
          )
        )
      : 0;

  return {
    unitPrice: rate.price,
    unit: rate.unit,
    quantity: round2(qty),
    fuelCost,
    addonsTotal,
    discount,
    appliedPromo,
    total,
    estimatedRangeKm,
    savingsVsPetrol,
    co2SavedKg,
  };
}

export function normalizeVehicle(vehicle) {
  return (vehicle || "").trim().toUpperCase().replace(/\s+/g, " ");
}

/**
 * Clean NPCI-compliant UPI Deep Link Builder.
 *
 * Why previous QR showed "Scanning Failed" in Google Pay / PhonePe:
 * 1. It used a fake placeholder UPI ID (`quickfuel.chennai@okhdfcbank`).
 * 2. It used `URLSearchParams`, which encodes spaces as `+` instead of `%20` (GPay rejects `+`!).
 * 3. It hardcoded `mc=5541` on personal UPI IDs (personal VPAs fail validation when `mc` is sent!).
 *
 * This builder strictly uses `%20` encoding, clean alphanumeric note (max 45 chars),
 * and only appends `mc` / `tr` when `isMerchant` is true and a valid merchant code is provided.
 */
function sanitizeUpiText(str, maxLen = 40) {
  return (str || "")
    .replace(/[^a-zA-Z0-9 ._-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function buildUpiQueryString({ payeeUpiId, payeeName, amount, note, txnRef, isMerchant, mc }) {
  const cleanPa = (payeeUpiId || "").trim();
  const cleanPn = sanitizeUpiText(payeeName || "QuickFuel Chennai", 40) || "QuickFuel Chennai";
  const cleanTn = sanitizeUpiText(note || "QuickFuel Booking", 45) || "QuickFuel Booking";
  const numAmt = Number(amount);

  const pairs = [
    ["pa", cleanPa],
    ["pn", cleanPn],
    ["cu", "INR"],
  ];

  if (numAmt > 0) {
    pairs.push(["am", numAmt.toFixed(2)]);
  }
  if (cleanTn) {
    pairs.push(["tn", cleanTn]);
  }
  // Only include merchant code (mc) & transaction ref (tr) for registered Business/Merchant UPI accounts!
  if (isMerchant && mc && /^\d{4}$/.test(String(mc).trim())) {
    pairs.push(["mc", String(mc).trim()]);
    if (txnRef) {
      pairs.push(["tr", sanitizeUpiText(txnRef, 30).replace(/\s/g, "")]);
    }
  }

  return pairs
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
}

export function buildUpiUri(opts) {
  if (!validateUpiId(opts?.payeeUpiId || "")) return "";
  return `upi://pay?${buildUpiQueryString(opts)}`;
}

export function buildGPayIntentUri(opts) {
  if (!validateUpiId(opts?.payeeUpiId || "")) return "";
  return `tez://upi/pay?${buildUpiQueryString(opts)}`;
}

export function buildPhonePeIntentUri(opts) {
  if (!validateUpiId(opts?.payeeUpiId || "")) return "";
  return `phonepe://pay?${buildUpiQueryString(opts)}`;
}

export function buildGoogleMapsUrl(station) {
  return `https://www.google.com/maps/search/?api=1&query=${station.lat},${station.lng}`;
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((email || "").trim());
}

export function validateUpiId(upi) {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/.test((upi || "").trim());
}

export function validateUtr(utr) {
  return /^\d{12}$/.test((utr || "").trim());
}

export function validatePhone(phone) {
  const digits = (phone || "").replace(/\D/g, "");
  return digits.length === 10 && /^[6-9]/.test(digits);
}

export function validateVehicleNumber(vehicle) {
  const clean = normalizeVehicle(vehicle);
  return /^[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,3}[\s-]?\d{3,4}$/.test(clean);
}

export function getWaitBadge(mins) {
  if (mins <= 10) return { label: "Low Wait", className: "badge-green" };
  if (mins <= 16) return { label: "Moderate", className: "badge-amber" };
  return { label: "Busy", className: "badge-red" };
}

export function generateId(prefix) {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${Date.now().toString().slice(-6)}${rand}`;
}

export function seededSlotTakenCount(stationId, dateStr, slot, maxDispensers) {
  if (!dateStr) return 0;
  const key = `${stationId}-${dateStr}-${slot}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const peak =
    slot.includes("08:00 AM") ||
    slot.includes("09:00 AM") ||
    slot.includes("06:00 PM") ||
    slot.includes("07:00 PM");
  const mod = peak ? maxDispensers + 1 : Math.max(2, maxDispensers);
  return Math.min(maxDispensers - 1, hash % mod);
}

export function buildWhatsAppShareText(booking) {
  const lines = [
    `QuickFuel Chennai — CNG Booking`,
    `Booking ID: ${booking.id}`,
    `Station: ${booking.stationName}`,
    `Date & Time: ${booking.date} · ${booking.time}`,
    `Fuel: ${booking.quantity} ${booking.unit} ${booking.fuel}`,
    `Vehicle: ${booking.vehicle}`,
    booking.email ? `Email: ${booking.email}` : "",
    booking.payment.gpayPhone ? `GPay Mobile: +91 ${booking.payment.gpayPhone}` : "",
    `Amount: ${formatINR(booking.bill.total)} (${booking.payment.method} - ${booking.payment.status})`,
    booking.payment.utr ? `UTR/Ref: ${booking.payment.utr}` : "",
  ].filter(Boolean);
  return `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
}

/**
 * SHA-256 password hashing using Web Crypto API (with graceful fallback for non-secure origins).
 */
export async function hashPassword(plain, salt = "") {
  const text = `${salt}::${plain}`;
  if (typeof crypto !== "undefined" && crypto.subtle && crypto.subtle.digest) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuf = await crypto.subtle.digest("SHA-256", data);
    const hashArr = Array.from(new Uint8Array(hashBuf));
    return hashArr.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Simple fallback if subtle crypto unavailable
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

export function exportRowsToCsv(filename, headers, rows) {
  const escape = (val) => {
    const s = val === null || val === undefined ? "" : String(val);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
