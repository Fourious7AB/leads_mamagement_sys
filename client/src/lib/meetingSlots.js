// Meeting scheduling rules: the office is open Monday to Saturday, closed on
// Sundays, working hours 9:00 AM – 6:00 PM, split into fixed 45-minute meeting
// slots. This module is the single source of truth for slot geometry,
// availability and meeting status.
export const WORK_START_MIN = 9 * 60;
export const WORK_END_MIN = 18 * 60;
export const SLOT_MINUTES = 45;

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const pad = (n) => String(n).padStart(2, "0");

export function minutesToTime(mins) {
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
}

export function minutesTo12h(mins) {
  const h24 = Math.floor(mins / 60);
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${pad(mins % 60)} ${suffix}`;
}

// "10:30" -> { text: "10:30", suffix: "AM" }
function parts12(time) {
  const [h, m] = String(time || "").split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { text: `${h12}:${pad(m || 0)}`, suffix };
}

// "10:30–11:15 AM" — the compact range used across the CRM.
export function formatSlotRange(start, end) {
  if (!start || !end) return "—";
  const a = parts12(start);
  const b = parts12(end);
  return a.suffix === b.suffix
    ? `${a.text}–${b.text} ${b.suffix}`
    : `${a.text} ${a.suffix}–${b.text} ${b.suffix}`;
}

// Every bookable 45-minute slot in a working day.
export const SLOTS = (() => {
  const list = [];
  for (let start = WORK_START_MIN; start + SLOT_MINUTES <= WORK_END_MIN; start += SLOT_MINUTES) {
    const end = start + SLOT_MINUTES;
    list.push({
      key: `${minutesToTime(start)}-${minutesToTime(end)}`,
      start: minutesToTime(start),
      end: minutesToTime(end),
      startMin: start,
      endMin: end,
      label: `${minutesTo12h(start)} – ${minutesTo12h(end)}`,
    });
  }
  return list;
})();

export const SLOT_MAP = Object.fromEntries(SLOTS.map((s) => [s.key, s]));

export function meetingSlotKey(meeting) {
  if (!meeting) return "";
  return meeting.slot_key || `${meeting.start_time}-${meeting.end_time}`;
}

export function toDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// 0 = Sunday … 6 = Saturday — the office is closed on Sundays.
export const WORKING_DAYS = [1, 2, 3, 4, 5, 6];

export function isWorkingDay(date) {
  return WORKING_DAYS.includes(new Date(date).getDay());
}

// Rolls a date key forward to the nearest office day (a Sunday becomes Monday).
export function toWorkingDayKey(key) {
  if (!key) return key;
  const d = parseDateKey(key);
  let guard = 0;
  while (!isWorkingDay(d) && guard < 7) {
    d.setDate(d.getDate() + 1);
    guard += 1;
  }
  return toDateKey(d);
}

export function addMonths(date, delta) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

// Six Monday-first weeks covering the given month.
export function monthGridDays(monthDate) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

// First bookable day at or after the given moment.
export function nextWorkingDayKey(from = new Date()) {
  const nowMin = from.getHours() * 60 + from.getMinutes();
  for (let i = 0; i < 8; i += 1) {
    const candidate = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    if (!isWorkingDay(candidate)) continue;
    if (i === 0 && nowMin >= WORK_END_MIN) continue;
    return toDateKey(candidate);
  }
  return toDateKey(from);
}

/* ---------------------------------- labels --------------------------------- */

export function formatMonthLabel(date) {
  return new Date(date).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function formatDayLabel(key) {
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// "08 Oct 2026"
export function formatShortDate(key) {
  if (!key) return "—";
  return parseDateKey(key).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// "08 Oct 2026, 3:40 pm"
export function formatStamp(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

/* ---------------------------------- status --------------------------------- */

export const MEETING_STATUS_META = {
  upcoming: { label: "Upcoming", color: "#525252", textColor: "#525252" },
  today: { label: "Today", color: "#047857", textColor: "#047857" },
  due: { label: "Due", color: "#DC2626", textColor: "#DC2626" },
  missed: { label: "Missed", color: "#DC2626", textColor: "#DC2626" },
  completed: { label: "Completed", color: "#16A34A", textColor: "#15803D" },
  rescheduled: { label: "Rescheduled", color: "#D97706", textColor: "#B45309" },
  cancelled: { label: "Cancelled", color: "#737373", textColor: "#525252" },
};

// Only an untouched "booked" meeting holds its slot. Cancelled, completed,
// missed and rescheduled meetings release it for other leads.
export const OCCUPYING_STATUS = "booked";

export function meetingEnd(meeting) {
  if (!meeting?.date) return null;
  const d = parseDateKey(meeting.date);
  const [h, m] = String(meeting.end_time || meeting.start_time || "00:00").split(":").map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

export function meetingStart(meeting) {
  if (!meeting?.date) return null;
  const d = parseDateKey(meeting.date);
  const [h, m] = String(meeting.start_time || "00:00").split(":").map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

// The effective status shown everywhere: a booking whose time has passed
// without an update is automatically Due, so it stays highlighted until the
// user resolves it.
export function meetingStatus(meeting, now = new Date()) {
  const stored = meeting?.status || "booked";
  if (stored !== "booked") return stored;
  const end = meetingEnd(meeting);
  if (end && end.getTime() < now.getTime()) return "due";
  if (meeting.date === toDateKey(now)) return "today";
  return "upcoming";
}

export function isMeetingActive(meeting, now = new Date()) {
  const s = meetingStatus(meeting, now);
  return s === "today" || s === "upcoming" || s === "due";
}

export function sortMeetingsAsc(a, b) {
  return (meetingStart(a)?.getTime() || 0) - (meetingStart(b)?.getTime() || 0);
}

export function sortMeetingsDesc(a, b) {
  return sortMeetingsAsc(b, a);
}

// Groups a meeting list into the dashboard sections. "missed" and the derived
// "due" share one section since both need the same user action.
export function groupMeetings(meetings, now = new Date()) {
  const groups = { today: [], upcoming: [], due: [], completed: [], rescheduled: [], cancelled: [] };
  meetings.forEach((m) => {
    const status = meetingStatus(m, now);
    const bucket = status === "missed" ? "due" : status;
    (groups[bucket] || groups.upcoming).push(m);
  });
  groups.today.sort(sortMeetingsAsc);
  groups.upcoming.sort(sortMeetingsAsc);
  groups.due.sort(sortMeetingsAsc);
  groups.completed.sort(sortMeetingsDesc);
  groups.rescheduled.sort(sortMeetingsDesc);
  groups.cancelled.sort(sortMeetingsDesc);
  return groups;
}