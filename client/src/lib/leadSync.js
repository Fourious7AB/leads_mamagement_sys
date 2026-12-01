import { base44 } from "@/api/base44Client";
import { needsWorkingDay, toWorkingDayInput } from "@/lib/crmConstants";

// The office is closed on Sundays: any follow-up sitting on a Sunday is moved to
// the next office day in the database, so no lead ever comes due on a holiday.
export async function moveSundayFollowUps(leads) {
  const sunday = leads.filter((l) => needsWorkingDay(l.next_follow_up));
  if (!sunday.length) return leads;

  const saved = await Promise.all(
    sunday.map((lead) =>
      base44.entities.Lead
        .update(lead.id, { next_follow_up: toWorkingDayInput(lead.next_follow_up) })
        .then((record) => ({ ...lead, ...record }))
        .catch(() => lead)
    )
  );

  const byId = Object.fromEntries(saved.map((lead) => [lead.id, lead]));
  return leads.map((lead) => byId[lead.id] || lead);
}