import { isWorkingDay } from "@/lib/meetingSlots";
export { LEAD_GRADES, LEAD_GRADE_MAP } from "@/lib/leadScoring";

export const STAGES = [
  { key: "new", label: "New Lead", color: "#737373", textColor: "#525252" },
  { key: "contacted", label: "Contacted", color: "#525252", textColor: "#404040" },
  { key: "follow_up", label: "Follow-Up", color: "#D97706", textColor: "#B45309" },
  { key: "quotation_sent", label: "Quotation Sent", color: "#047857", textColor: "#047857" },
  { key: "negotiation", label: "Negotiation", color: "#047857", textColor: "#047857" },
  { key: "won", label: "Won", color: "#16A34A", textColor: "#15803D" },
  { key: "completed", label: "Delivered", color: "#15803D", textColor: "#15803D" },
  { key: "lost", label: "Lost", color: "#DC2626", textColor: "#DC2626" },
];

export const STAGE_MAP = Object.fromEntries(STAGES.map((s) => [s.key, s]));

export const QUOTATION_STATUSES = [
  { key: "draft", label: "Draft", color: "#737373", textColor: "#525252" },
  { key: "sent", label: "Sent", color: "#047857", textColor: "#047857" },
  { key: "viewed", label: "Viewed", color: "#047857", textColor: "#047857" },
  { key: "accepted", label: "Accepted", color: "#16A34A", textColor: "#15803D" },
  { key: "rejected", label: "Rejected", color: "#DC2626", textColor: "#DC2626" },
  { key: "expired", label: "Expired", color: "#D97706", textColor: "#B45309" },
];

export const QUOTATION_MAP = Object.fromEntries(QUOTATION_STATUSES.map((q) => [q.key, q]));

export const REPS = [
  "Unassigned",
  "Ava Mitchell",
  "Jordan Reyes",
  "Priya Nair",
  "Marcus Cole",
  "Sofia Almeida",
];

export const SOURCES = ["Direct", "Website", "Referral", "Cold Outreach", "Event", "LinkedIn"];

export const PRIORITIES = [
  { key: "low", label: "Low", color: "#737373" },
  { key: "medium", label: "Medium", color: "#525252" },
  { key: "high", label: "High", color: "#DC2626" },
];

// Short monospace identifier for a lead record, e.g. #A1B2C3.
export function leadRef(lead) {
  const id = String(lead?.id || "");
  return id ? `#${id.slice(-6).toUpperCase()}` : "—";
}

// All deal values are shown in Indian Rupees, using lakh/crore grouping.
// Exact rupees — never rounded, so a ₹2,500 deal reads ₹2,500 (not ₹3K).
export function formatCurrency(value) {
  const n = Number(value) || 0;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

// Short form for tight spaces such as chart axes.
export function formatCurrencyCompact(value) {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, "")} Cr`;
  if (abs >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")} L`;
  if (abs >= 1000) return `₹${Math.round(n / 1000)}K`;
  return `₹${n.toLocaleString("en-IN")}`;
}

// Formats a date for a <input type="datetime-local"> value.
export function toDateTimeInput(date = new Date()) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// The office is closed on Sundays, so a follow-up that lands on a Sunday rolls
// forward to the next office day, keeping the same time.
export function toWorkingDayInput(value) {
  if (!value) return value;
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  let guard = 0;
  while (!isWorkingDay(d) && guard < 7) {
    d.setDate(d.getDate() + 1);
    guard += 1;
  }
  return toDateTimeInput(d);
}

export function needsWorkingDay(value) {
  if (!value) return false;
  const d = new Date(value);
  return !isNaN(d.getTime()) && !isWorkingDay(d);
}

// Default next follow-up offered after a conversation is completed.
export function suggestNextFollowUp(days = 3) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  return toWorkingDayInput(toDateTimeInput(d));
}

export function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

// Flattens a lead's requirement list into one readable line (each item plus its note).
export function requirementLabel(lead) {
  return (lead?.requirements || [])
    .filter((r) => r?.item)
    .map((r) => (r.note ? `${r.item} (${r.note})` : r.item))
    .join(", ");
}

// A won deal and a delivered project carry no follow-up date at all: it is
// cleared the moment that stage is saved and never shown again.
export function hidesFollowUpDate(lead) {
  return lead?.stage === "won" || lead?.stage === "completed";
}

// Closed deals take no further follow-up activity: Lost, Won and delivered
// projects keep follow-up scheduling locked, and no reminder is generated.
export function isFollowUpLocked(lead) {
  return lead?.stage === "lost" || hidesFollowUpDate(lead);
}

export function isCompleted(lead) {
  return lead?.stage === "completed";
}

export const FOLLOW_UP_LOCKED_NOTE = "Follow-ups are disabled for closed stages.";

export function followUpLockedNote(lead) {
  if (isCompleted(lead)) return "Follow-ups are off — this project is delivered.";
  if (lead?.stage === "won") return "Follow-ups are off — this deal is marked Won.";
  return "Follow-ups are disabled — this lead is marked Lost.";
}

// Buckets a follow-up timestamp into overdue / today / upcoming (next 7 days) / later / none.
export function followUpBucket(value) {
  if (!value) return "none";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "none";
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTomorrow = new Date(startToday);
  startTomorrow.setDate(startToday.getDate() + 1);
  const in7 = new Date(startToday);
  in7.setDate(startToday.getDate() + 7);
  if (d < startToday) return "overdue";
  if (d < startTomorrow) return "today";
  if (d < in7) return "upcoming";
  return "later";
}