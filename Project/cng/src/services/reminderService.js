/**
 * Parse a booking date ("YYYY-MM-DD") and slot label ("09:00 AM", "06:00 PM")
 * into a local Date object.
 */
export function parseSlotDateTime(dateStr, timeLabel) {
  if (!dateStr || !timeLabel) return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const timeMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeLabel.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  let hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const ampm = timeMatch[3].toUpperCase();

  if (ampm === "PM" && hour < 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;

  return new Date(year, month, day, hour, minute, 0, 0);
}

/**
 * Returns the exact ISO timestamp exactly 1 hour (60 minutes) before the booked slot.
 */
export function getOneHourReminderTime(dateStr, timeLabel) {
  const slotDt = parseSlotDateTime(dateStr, timeLabel);
  if (!slotDt) return null;
  return new Date(slotDt.getTime() - 60 * 60 * 1000);
}

/**
 * Determine if a confirmed booking's 1-hour-before reminder is due now.
 */
export function isReminderDue(booking, nowMs = Date.now()) {
  if (!booking || booking.status !== "Confirmed") return false;
  if (!booking.email || !booking.reminder) return false;
  if (booking.reminder.status === "Sent" || booking.reminder.status === "Skipped") {
    return false;
  }
  const slotDt = parseSlotDateTime(booking.date, booking.time);
  const remindAt = booking.reminder.scheduledFor
    ? new Date(booking.reminder.scheduledFor)
    : getOneHourReminderTime(booking.date, booking.time);
  if (!slotDt || !remindAt) return false;

  // Send if current time >= (slot - 60 mins) and slot hasn't passed by more than 15 mins
  return nowMs >= remindAt.getTime() && nowMs <= slotDt.getTime() + 15 * 60 * 1000;
}

export function formatReminderCountdown(scheduledForIso) {
  if (!scheduledForIso) return "—";
  const target = new Date(scheduledForIso).getTime();
  const diffMs = target - Date.now();
  if (diffMs <= 0) return "Due now";
  const mins = Math.ceil(diffMs / 60000);
  if (mins < 60) return `In ${mins} min`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs < 24) return `In ${hrs}h ${remMins}m`;
  const days = Math.floor(hrs / 24);
  return `In ${days}d ${hrs % 24}h`;
}
