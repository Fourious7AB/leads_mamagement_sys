import { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { OCCUPYING_STATUS, sortMeetingsDesc } from "@/lib/meetingSlots";

// Single live source of truth for meetings. Every consumer loads the same
// collection and stays in sync through realtime events, so a slot booked in one
// view is immediately unavailable everywhere else.
export default function useMeetings() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    return base44.entities.Meeting.list("-date", 500)
      .then((data) => setMeetings(data))
      .catch(() => setError("Could not load meetings."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    base44.entities.Meeting.list("-date", 500)
      .then((data) => { if (active) setMeetings(data); })
      .catch(() => { if (active) setError("Could not load meetings."); })
      .finally(() => { if (active) setLoading(false); });

    const unsubscribe = base44.entities.Meeting.subscribe((event) => {
      setMeetings((prev) => {
        const rest = prev.filter((m) => m.id !== event.id);
        if (event.type === "delete" || !event.data) return rest;
        return [...rest, event.data];
      });
    });

    return () => { active = false; unsubscribe(); };
  }, []);

  // Merge freshly written records locally so the UI reacts instantly, ahead of
  // the realtime echo.
  const upsert = useCallback((records) => {
    const list = (Array.isArray(records) ? records : [records]).filter(Boolean);
    if (!list.length) return;
    setMeetings((prev) => {
      let next = prev;
      list.forEach((rec) => {
        next = next.some((m) => m.id === rec.id)
          ? next.map((m) => (m.id === rec.id ? rec : m))
          : [...next, rec];
      });
      return next;
    });
  }, []);

  const remove = useCallback((id) => {
    setMeetings((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const bookedSlots = useMemo(() => {
    const set = new Set();
    meetings.forEach((m) => {
      if (m.status === OCCUPYING_STATUS && m.date && m.slot_key) set.add(`${m.date}|${m.slot_key}`);
    });
    return set;
  }, [meetings]);

  const isSlotTaken = useCallback(
    (dateKey, slotKey) => bookedSlots.has(`${dateKey}|${slotKey}`),
    [bookedSlots]
  );

  const forLead = useCallback(
    (leadId) => meetings.filter((m) => m.lead_id === leadId).sort(sortMeetingsDesc),
    [meetings]
  );

  return { meetings, loading, error, reload: load, bookedSlots, isSlotTaken, forLead, upsert, remove };
}