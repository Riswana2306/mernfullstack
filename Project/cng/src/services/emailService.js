import { generateId } from "../utils/helpers";

/**
 * Pure-React Email & OTP Service.
 *
 * - Supports REAL email delivery directly from React using EmailJS REST API
 *   (configured in Admin Page → Email & OTP Settings — zero backend needed!).
 * - When EmailJS keys are NOT yet configured, it gracefully logs every email
 *   into the in-app Outbox Preview so users can test OTP & 1-hour reminder
 *   flows immediately with full transparency.
 */

export function generateOtp() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function isEmailJsConfigured(config) {
  return Boolean(
    config &&
      config.enabled &&
      config.serviceId?.trim() &&
      config.publicKey?.trim() &&
      config.templateId?.trim()
  );
}

async function sendViaEmailJs({ config, templateId, templateParams }) {
  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: config.serviceId.trim(),
      template_id: templateId.trim(),
      user_id: config.publicKey.trim(),
      template_params: templateParams,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "EmailJS request failed");
    throw new Error(errText || `HTTP ${res.status}`);
  }
  return true;
}

export async function sendOtpEmail({
  toEmail,
  recipientName = "Customer",
  otp,
  purpose = "Email Verification",
  emailConfig,
}) {
  const subject = `${otp} is your QuickFuel Chennai OTP (${purpose})`;
  const body = `Hi ${recipientName},\n\nYour 6-digit OTP for QuickFuel Chennai (${purpose}) is: ${otp}\n\nThis OTP is valid for 5 minutes. Do not share it with anyone.\n\n— QuickFuel Chennai`;

  const entry = {
    id: generateId("EML"),
    type: "OTP",
    purpose,
    toEmail: toEmail.trim(),
    recipientName,
    subject,
    body,
    otpPreview: otp, // Displayed ONLY in local in-app Demo Outbox when EmailJS is not configured
    timestamp: new Date().toISOString(),
    deliveryMode: "DEMO_OUTBOX",
    status: "Simulated (Outbox Preview)",
    error: null,
  };

  if (isEmailJsConfigured(emailConfig)) {
    const tpl = emailConfig.otpTemplateId?.trim() || emailConfig.templateId.trim();
    try {
      await sendViaEmailJs({
        config: emailConfig,
        templateId: tpl,
        templateParams: {
          to_email: toEmail.trim(),
          to_name: recipientName,
          subject,
          message: body,
          otp_code: otp,
          purpose,
        },
      });
      return {
        ...entry,
        otpPreview: null,
        deliveryMode: "EMAILJS_LIVE",
        status: "Sent via EmailJS",
      };
    } catch (err) {
      return {
        ...entry,
        deliveryMode: "EMAILJS_FAILED",
        status: "EmailJS Error (Shown in Outbox)",
        error: err.message,
      };
    }
  }

  return entry;
}

export async function sendBookingConfirmationEmail({ booking, emailConfig }) {
  const subject = `Booking Confirmed: ${booking.id} — ${booking.stationShort} (${booking.date} ${booking.time})`;
  const body = [
    `Hi ${booking.driverName},`,
    ``,
    `Your QuickFuel Chennai slot is booked!`,
    `• Booking ID: ${booking.id}`,
    `• Station: ${booking.stationName}`,
    `• Fuel: ${booking.quantity} ${booking.unit} ${booking.fuel}`,
    `• Vehicle: ${booking.vehicle}`,
    `• Date & Time: ${booking.date} at ${booking.time}`,
    `• Amount: ₹${Number(booking.bill.total).toFixed(2)} (${booking.payment.status})`,
    ``,
    `Reminder: You will receive a reminder 1 hour before your slot (${booking.time}).`,
    `— QuickFuel Chennai`,
  ].join("\n");

  const entry = {
    id: generateId("EML"),
    type: "CONFIRMATION",
    bookingId: booking.id,
    toEmail: booking.email,
    recipientName: booking.driverName,
    subject,
    body,
    timestamp: new Date().toISOString(),
    deliveryMode: "DEMO_OUTBOX",
    status: "Simulated (Outbox Preview)",
    error: null,
  };

  if (isEmailJsConfigured(emailConfig)) {
    const tpl = emailConfig.reminderTemplateId?.trim() || emailConfig.templateId.trim();
    try {
      await sendViaEmailJs({
        config: emailConfig,
        templateId: tpl,
        templateParams: {
          to_email: booking.email,
          to_name: booking.driverName,
          subject,
          message: body,
          booking_id: booking.id,
          station_name: booking.stationName,
          slot_date: booking.date,
          slot_time: booking.time,
          vehicle: booking.vehicle,
          amount: Number(booking.bill.total).toFixed(2),
        },
      });
      return {
        ...entry,
        deliveryMode: "EMAILJS_LIVE",
        status: "Sent via EmailJS",
      };
    } catch (err) {
      return {
        ...entry,
        deliveryMode: "EMAILJS_FAILED",
        status: "EmailJS Error (Shown in Outbox)",
        error: err.message,
      };
    }
  }

  return entry;
}

export async function sendOneHourReminderEmail({ booking, emailConfig, isManualTest = false }) {
  const subject = `${isManualTest ? "[TEST] " : ""}Reminder: Your CNG Slot is in 1 Hour — ${booking.stationShort} (${booking.time})`;
  const body = [
    `Hi ${booking.driverName},`,
    ``,
    isManualTest
      ? `This is a test preview of your 1-hour-before slot reminder email.`
      : `Friendly reminder! Your booked fuel slot at ${booking.stationName} starts in about 1 hour.`,
    ``,
    `• Booking ID: ${booking.id}`,
    `• Station: ${booking.stationName}`,
    `• Slot: ${booking.date} at ${booking.time}`,
    `• Fuel: ${booking.quantity} ${booking.unit} ${booking.fuel}`,
    `• Vehicle: ${booking.vehicle}`,
    `• Amount: ₹${Number(booking.bill.total).toFixed(2)} (${booking.payment.status})`,
    ``,
    `Please arrive 10 minutes early and show your QR Check-in Pass at the dispenser lane.`,
    `— QuickFuel Chennai`,
  ].join("\n");

  const entry = {
    id: generateId("REM"),
    type: isManualTest ? "REMINDER_TEST" : "REMINDER_1HR",
    bookingId: booking.id,
    toEmail: booking.email,
    recipientName: booking.driverName,
    subject,
    body,
    timestamp: new Date().toISOString(),
    deliveryMode: "DEMO_OUTBOX",
    status: isManualTest
      ? "Simulated Test (Outbox Preview)"
      : "Sent to Outbox (Demo)",
    error: null,
  };

  if (isEmailJsConfigured(emailConfig)) {
    const tpl = emailConfig.reminderTemplateId?.trim() || emailConfig.templateId.trim();
    try {
      await sendViaEmailJs({
        config: emailConfig,
        templateId: tpl,
        templateParams: {
          to_email: booking.email,
          to_name: booking.driverName,
          subject,
          message: body,
          booking_id: booking.id,
          station_name: booking.stationName,
          slot_date: booking.date,
          slot_time: booking.time,
          vehicle: booking.vehicle,
          amount: Number(booking.bill.total).toFixed(2),
        },
      });
      return {
        ...entry,
        deliveryMode: "EMAILJS_LIVE",
        status: isManualTest ? "Test Sent via EmailJS" : "1-Hr Reminder Sent (EmailJS)",
      };
    } catch (err) {
      return {
        ...entry,
        deliveryMode: "EMAILJS_FAILED",
        status: "EmailJS Error (Shown in Outbox)",
        error: err.message,
      };
    }
  }

  return entry;
}
