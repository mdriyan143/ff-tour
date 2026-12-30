import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

/** Which sign-in options the server has set up. */
export function useAuthConfig() {
  return useQuery({
    queryKey: ["auth-config"],
    queryFn: () =>
      apiFetch<{ googleClientId: string | null; passwordReset?: boolean }>("/auth/config", { skipAuth: true }),
    staleTime: Infinity,
    retry: 1,
  }).data;
}
