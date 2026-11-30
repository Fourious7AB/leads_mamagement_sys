import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";

// Resolves the signed-in user so views and actions can be gated by role.
// "admin" is the full-access role; every other account is treated as staff.
export default function useCurrentUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    base44.auth
      .me()
      .then((u) => { if (active) setUser(u); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return { user, loading, isAdmin: user?.role === "admin" };
}