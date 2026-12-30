import { generateId, round2 } from "../utils/helpers";

/**
 * Payment service for QuickFuel Chennai.
 *
 * Payments use REAL UPI QR & Intent links pointing directly to the merchant/owner's
 * LINKED UPI ID (configured in Admin Page → Linked Bank / UPI Account).
 *
 * Note on NPCI UPI Security:
 * - Pure React browser code cannot silently auto-debit a customer's bank account.
 * - Scanning the fixed QR opens Google Pay / PhonePe / Paytm with the exact amount
 *   pre-filled to your linked account. The payer confirms with their UPI PIN on their
 *   phone, money debits directly to your linked account, and they submit the 12-digit
 *   UTR for verification inside the Admin Page.
 * - For webhook-based instant auto-verification without UTR entry, plug a backend
 *   with Razorpay / Cashfree UPI orders.
 */
export const PAYMENT_MODE = "LINKED_ACCOUNT_UPI";

export function createUpiSubmittedRecord({
  amount,
  gpayPhone,
  upiId,
  vehicle,
  utr,
  payeeUpiId,
  method = "Google Pay / UPI (Scan QR)",
  note = "",
}) {
  return {
    success: true,
    txnId: generateId("GP"),
    utr: utr.trim(),
    method,
    gpayPhone: (gpayPhone || "").trim(),
    upiId: (upiId || "").trim() || null,
    payeeUpiId: (payeeUpiId || "").trim() || null,
    vehicle: (vehicle || "").trim(),
    amount: round2(amount),
    note,
    timestamp: new Date().toISOString(),
    status: "UTR Submitted (Pending Admin Verify)",
    verified: false,
  };
}

export function createAwaitingPhoneApprovalRecord({
  amount,
  gpayPhone,
  upiId,
  payeeUpiId,
  vehicle,
  note = "",
}) {
  return {
    success: true,
    txnId: generateId("REQ"),
    utr: null,
    method: "UPI Request (Phone Approval)",
    gpayPhone: (gpayPhone || "").trim(),
    upiId: (upiId || "").trim() || null,
    payeeUpiId: (payeeUpiId || "").trim() || null,
    vehicle: (vehicle || "").trim(),
    amount: round2(amount),
    note,
    timestamp: new Date().toISOString(),
    status: "Awaiting Phone Payment",
    verified: false,
  };
}

export function createPayAtStationRecord({ amount, gpayPhone, vehicle }) {
  return {
    success: true,
    txnId: generateId("PAS"),
    utr: null,
    method: "Pay at Station",
    gpayPhone: (gpayPhone || "").trim() || null,
    upiId: null,
    payeeUpiId: null,
    vehicle: (vehicle || "").trim(),
    amount: round2(amount),
    timestamp: new Date().toISOString(),
    status: "Pay at Station",
    verified: false,
  };
}

export function createCancellationRefundRequest({ booking }) {
  const refundAmount = round2(booking.bill.total);
  return {
    txnId: generateId("RF"),
    utr: booking.payment.utr || null,
    method: "UPI Refund Request",
    gpayPhone: booking.payment.gpayPhone || booking.phone,
    upiId: booking.payment.upiId || null,
    payeeUpiId: booking.payment.payeeUpiId || null,
    vehicle: booking.vehicle,
    amount: refundAmount,
    timestamp: new Date().toISOString(),
    status: "Refund Pending",
    bookingId: booking.id,
    note: `Refund pending for cancelled booking ${booking.id} (${booking.vehicle})`,
    verified: false,
  };
}
