import { useAuth } from "@/lib/AuthContext";

// Resolves the signed-in user from AuthContext so views and actions share one source of truth.
// "admin" is the full-access role; every other account is treated as staff.
export default function useCurrentUser() {
  const { user, isLoadingAuth } = useAuth();
  return { user, loading: isLoadingAuth, isAdmin: user?.role === "admin" };
}