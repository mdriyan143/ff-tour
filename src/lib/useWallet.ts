import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export function useWallet() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["wallet"],
    queryFn: () =>
      apiFetch<{ availableBalance: number; lockedBalance: number; totalPrizeWon: number }>("/wallet"),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });
}
