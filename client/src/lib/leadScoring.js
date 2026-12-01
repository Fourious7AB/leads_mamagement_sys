// Shared Lead Qualification & Scoring rules mirroring LeadScoringService.java.
// Max positive score = 10 + 20 + 25 + 15 + 25 + 5 = 100.
// Grades: 70–100 Hot | 40–69 Warm | 0–39 Cold.

export const DEFAULT_LEAD_SCORING = {
  responded_to_contact: true, // +10 by default on new lead creation
  interested_in_website: false, // +20
  asked_for_demo: false, // +25
  pricing_settled: false, // +15
  purchase_timeline: "none", // "immediate" (+25) | "reconnect_1_2_days" (+10) | "none" (0)
  client_mood: "interested_unsatisfied", // "calm_good" (+5) | "interested_unsatisfied" (0)
  budget_too_low: false, // -25
  not_interested: false, // -30
  selected_competitor: false, // -25
};

export const LEAD_GRADES = [
  {
    key: "hot",
    label: "Hot",
    range: "70–100",
    min: 70,
    max: 100,
    color: "#DC2626",
    textColor: "#B91C1C",
    bg: "#FEF2F2",
    border: "rgba(220, 38, 38, 0.22)",
    dot: "#DC2626",
  },
  {
    key: "warm",
    label: "Warm",
    range: "40–69",
    min: 40,
    max: 69,
    color: "#D97706",
    textColor: "#B45309",
    bg: "#FFFBEB",
    border: "rgba(217, 119, 6, 0.25)",
    dot: "#D97706",
  },
  {
    key: "cold",
    label: "Cold",
    range: "0–39",
    min: 0,
    max: 39,
    color: "#64748B",
    textColor: "#475569",
    bg: "#F1F5F9",
    border: "rgba(71, 85, 105, 0.22)",
    dot: "#64748B",
  },
];

export const LEAD_GRADE_MAP = Object.fromEntries(LEAD_GRADES.map((g) => [g.key, g]));

export const POSITIVE_QUESTIONS = [
  {
    key: "responded_to_contact",
    label: "Responded to Call / WhatsApp",
    hint: "Set to Yes (+10) by default when creating a new lead",
    points: 10,
    isDefault: true,
  },
  {
    key: "interested_in_website",
    label: "Client interested in making a website?",
    hint: "Confirmed active requirement for a website project",
    points: 20,
  },
  {
    key: "asked_for_demo",
    label: "Asked for a demo?",
    hint: "Requested a walkthrough, portfolio, or live product demo",
    points: 25,
  },
  {
    key: "pricing_settled",
    label: "Pricing settled?",
    hint: "Budget and commercial quotation terms are aligned",
    points: 15,
  },
];

export const PURCHASE_TIMELINE_OPTIONS = [
  { key: "immediate", label: "Immediate", points: 25 },
  { key: "reconnect_1_2_days", label: "Reconnect 1–2 days", points: 10 },
  { key: "none", label: "Not decided", points: 0 },
];

export const CLIENT_MOOD_OPTIONS = [
  { key: "calm_good", label: "Calm & good", points: 5 },
  { key: "interested_unsatisfied", label: "Interested, not satisfied", points: 0 },
];

export const NEGATIVE_QUESTIONS = [
  {
    key: "budget_too_low",
    label: "Budget too low?",
    points: -25,
  },
  {
    key: "not_interested",
    label: "Not interested?",
    points: -30,
  },
  {
    key: "selected_competitor",
    label: "Selected competitors?",
    points: -25,
  },
];

export const OUTREACH_CONTACT_TYPES = new Set([
  "call",
  "whatsapp",
  "sms",
  "email",
  "follow_up",
  "meeting",
]);

export function normalizeLeadScoring(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    responded_to_contact:
      src.responded_to_contact === undefined ? true : Boolean(src.responded_to_contact),
    interested_in_website: Boolean(src.interested_in_website),
    asked_for_demo: Boolean(src.asked_for_demo),
    pricing_settled: Boolean(src.pricing_settled),
    purchase_timeline: ["immediate", "reconnect_1_2_days", "none"].includes(src.purchase_timeline)
      ? src.purchase_timeline
      : "none",
    client_mood: ["calm_good", "interested_unsatisfied"].includes(src.client_mood)
      ? src.client_mood
      : "interested_unsatisfied",
    budget_too_low: Boolean(src.budget_too_low),
    not_interested: Boolean(src.not_interested),
    selected_competitor: Boolean(src.selected_competitor),
  };
}

export function gradeForScore(score) {
  const n = Number(score) || 0;
  if (n >= 70) return "hot";
  if (n >= 40) return "warm";
  return "cold";
}

export function calculateLeadScore(rawScoring, { inactivityPenalty = 0 } = {}) {
  const s = normalizeLeadScoring(rawScoring);

  let positivePoints = 0;
  if (s.responded_to_contact) positivePoints += 10;
  if (s.interested_in_website) positivePoints += 20;
  if (s.asked_for_demo) positivePoints += 25;
  if (s.pricing_settled) positivePoints += 15;
  if (s.purchase_timeline === "immediate") positivePoints += 25;
  else if (s.purchase_timeline === "reconnect_1_2_days") positivePoints += 10;
  if (s.client_mood === "calm_good") positivePoints += 5;

  let manualNegativePoints = 0;
  if (s.budget_too_low) manualNegativePoints -= 25;
  if (s.not_interested) manualNegativePoints -= 30;
  if (s.selected_competitor) manualNegativePoints -= 25;

  const autoPenalty = Number(inactivityPenalty) || 0;
  const rawScore = positivePoints + manualNegativePoints + autoPenalty;
  const score = Math.max(0, Math.min(100, rawScore));
  const grade = gradeForScore(score);

  return {
    scoring: s,
    positivePoints,
    manualNegativePoints,
    inactivityPenalty: autoPenalty,
    rawScore,
    score,
    grade,
    gradeInfo: LEAD_GRADE_MAP[grade],
  };
}

export function getLeadGradeSnapshot(lead) {
  if (!lead) {
    return calculateLeadScore(DEFAULT_LEAD_SCORING);
  }
  const hasExplicitScore = typeof lead.lead_score === "number" && !Number.isNaN(lead.lead_score);
  const inactivityPenalty = Number(lead.inactivity_penalty) || 0;
  const computed = calculateLeadScore(lead.lead_scoring, { inactivityPenalty });

  if (hasExplicitScore) {
    const score = Math.max(0, Math.min(100, Math.round(lead.lead_score)));
    const grade = LEAD_GRADE_MAP[lead.lead_grade] ? lead.lead_grade : gradeForScore(score);
    return {
      ...computed,
      score,
      grade,
      gradeInfo: LEAD_GRADE_MAP[grade],
      daysSinceResponse: Number(lead.days_since_response) || 0,
    };
  }

  return {
    ...computed,
    daysSinceResponse: Number(lead.days_since_response) || 0,
  };
}
