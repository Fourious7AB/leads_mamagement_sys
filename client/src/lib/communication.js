import { base44 } from "@/api/base44Client";

// Strips everything except digits so the value is safe for tel: and wa.me links.
export function normalizePhone(phone) {
  if (!phone) return "";
  return String(phone).replace(/[^\d]/g, "");
}

export function telHref(phone) {
  const p = normalizePhone(phone);
  return p ? `tel:${p}` : "";
}

export function whatsappHref(phone, message = "") {
  const p = normalizePhone(phone);
  if (!p) return "";
  const base = `https://wa.me/${p}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function mailtoHref(email, subject = "", body = "") {
  if (!email) return "";
  const params = [];
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${email}${params.length ? `?${params.join("&")}` : ""}`;
}

// Replaces {name} {company} {rep} {amount} placeholders with the lead's own values.
export function fillTemplate(text = "", lead = {}) {
  const rep = lead.assigned_to && lead.assigned_to !== "Unassigned" ? lead.assigned_to : "Vais Sales";
  const map = {
    name: (lead.name || "there").trim().split(" ")[0],
    full_name: lead.name || "",
    company: lead.company || "your company",
    rep,
    amount: lead.quotation_amount ? `₹${Number(lead.quotation_amount).toLocaleString("en-IN")}` : "",
  };
  return String(text).replace(/\{(\w+)\}/g, (m, key) => (key in map ? map[key] : m));
}

export const WHATSAPP_TEMPLATES = [
  {
    key: "follow_up",
    label: "Follow-Up",
    message:
      "Hi {name}, just following up on our conversation about {company}. Do you have a few minutes to connect today?\n\n— {rep}",
  },
  {
    key: "quotation",
    label: "Quotation",
    message:
      "Hi {name}, I've shared the quotation for {company}. Please let me know if you'd like any changes.\n\n— {rep}",
  },
  {
    key: "payment",
    label: "Payment Reminder",
    message:
      "Hi {name}, a gentle reminder about the pending payment for {company}. Happy to resend the invoice if needed.\n\n— {rep}",
  },
  {
    key: "meeting",
    label: "Meeting Confirmation",
    message: "Hi {name}, confirming our meeting. Looking forward to speaking with you.\n\n— {rep}",
  },
  {
    key: "general",
    label: "General",
    message: "Hi {name}, hope you're doing well. Reaching out regarding {company}.\n\n— {rep}",
  },
];

export const EMAIL_TEMPLATES = [
  {
    key: "follow_up",
    label: "Sales Follow-Up",
    subject: "Following up — {company}",
    body:
      "Hi {name},\n\nI wanted to follow up on our recent conversation about {company}. I'd be glad to answer any questions or set up a short call.\n\nBest regards,\n{rep}",
  },
  {
    key: "quotation",
    label: "Quotation",
    subject: "Your Quotation — {company}",
    body:
      "Hi {name},\n\nPlease find our quotation for {company} attached. Let me know if you'd like any adjustments.\n\nBest regards,\n{rep}",
  },
  {
    key: "proposal",
    label: "Proposal",
    subject: "Proposal for {company}",
    body:
      "Hi {name},\n\nSharing our proposal for {company}. I'd welcome the chance to walk you through the details.\n\nBest regards,\n{rep}",
  },
  {
    key: "payment",
    label: "Payment Reminder",
    subject: "Payment Reminder — {company}",
    body:
      "Hi {name},\n\nA gentle reminder regarding the pending payment for {company}. Please let me know if you need the invoice resent.\n\nBest regards,\n{rep}",
  },
  {
    key: "general",
    label: "General",
    subject: "Hello from {rep}",
    body:
      "Hi {name},\n\nHope you're doing well. Reaching out regarding {company} — happy to help with anything you need.\n\nBest regards,\n{rep}",
  },
];

const requirementSummary = (lead) =>
  (lead?.requirements || [])
    .filter((r) => r?.item)
    .map((r) => (r.note ? `${r.item} (${r.note})` : r.item))
    .join(", ");

// Records what changed on a customer so every update stays in their history.
// Stage moves are logged by the caller, so they are not repeated here.
export async function logLeadChanges(previous, next) {
  if (!previous?.id || !next) return null;
  const changes = [];

  const remarksBefore = (previous.remarks || "").trim();
  const remarksAfter = (next.remarks || "").trim();
  if (remarksBefore !== remarksAfter) {
    changes.push(remarksAfter ? `Remarks: ${remarksAfter}` : "Remarks cleared");
  }

  const requirementsBefore = requirementSummary(previous);
  const requirementsAfter = requirementSummary(next);
  if (requirementsBefore !== requirementsAfter) {
    changes.push(`Requirements updated: ${requirementsAfter || "none"}`);
  }

  if ((previous.notes || "").trim() !== (next.notes || "").trim()) {
    changes.push("Notes updated");
  }

  [
    ["name", "Name"],
    ["company", "Company"],
    ["phone", "Mobile no."],
    ["email", "Email"],
  ].forEach(([field, label]) => {
    if ((previous[field] || "") !== (next[field] || "")) {
      changes.push(`${label} changed to ${next[field] || "—"}`);
    }
  });

  if (!changes.length) return null;
  return logActivity({ lead: next, type: "note", summary: changes.join(" · ") });
}

// Records a communication entry against the lead so it shows in the CRM timeline.
export async function logActivity({ lead, type, summary, contactedCustomer }) {
  if (!lead?.id || !summary) return null;
  const payload = {
    lead_id: lead.id,
    type,
    summary,
    occurred_at: new Date().toISOString().slice(0, 10),
    logged_by: lead.assigned_to && lead.assigned_to !== "Unassigned" ? lead.assigned_to : "",
  };
  if (typeof contactedCustomer === "boolean") {
    payload.contacted_customer = contactedCustomer;
  }
  return base44.entities.ContactLog.create(payload);
}