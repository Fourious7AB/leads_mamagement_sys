import { normalizePhone } from "./communication";

// The last 10 digits let "+91 98765 43210", "098765-43210" and "9876543210" match.
export function phoneTail(phone) {
  return normalizePhone(phone).slice(-10);
}

const requirementList = (lead) => (lead?.requirements || []).filter((r) => r?.item);

// Scores a customer against a free-text query across mobile number, name, company,
// email and requirement keywords. Returns null when nothing matches; lower scores
// are better matches.
export function matchCustomer(lead, query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return null;

  const digits = q.replace(/\D/g, "");
  const phoneQuery = digits.length > 10 ? digits.slice(-10) : digits;
  const hasDigits = phoneQuery.length >= 3;

  const phone = phoneTail(lead?.phone);
  const name = (lead?.name || "").toLowerCase();
  const company = (lead?.company || "").toLowerCase();
  const email = (lead?.email || "").toLowerCase();
  const requirements = requirementList(lead);
  const requirement =
    requirements.find((r) => `${r.item} ${r.note || ""}`.toLowerCase().includes(q)) || null;

  if (hasDigits && phone === phoneQuery) return { score: 0, requirement };
  if (name.startsWith(q)) return { score: 0, requirement };
  if (hasDigits && phone.includes(phoneQuery)) return { score: 1, requirement };
  if (name.includes(q)) return { score: 1, requirement };
  if (company.includes(q)) return { score: 2, requirement };
  if (email.includes(q)) return { score: 2, requirement };
  if (requirement) return { score: 3, requirement };
  if (hasDigits && normalizePhone(lead?.phone).includes(phoneQuery)) return { score: 3, requirement };
  return null;
}