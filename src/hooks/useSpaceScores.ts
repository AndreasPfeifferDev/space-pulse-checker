import { useQuery } from "@tanstack/react-query";
import { getUserSpaceScores, getTeamSpaceScores, getTeamScoreTrend, SpaceScores } from "@/lib/spaceCalculations";

/**
 * Hook to fetch user SPACE scores
 */
export const useUserSpaceScores = (userId?: string, sprintDate?: string) => {
  return useQuery({
    queryKey: ['user-space-scores', userId, sprintDate],
    queryFn: () => getUserSpaceScores(userId!, sprintDate),
    enabled: !!userId,
    staleTime: 1000 * 60 * 2, // Consider fresh for 2 minutes
  });
};

/**
 * Hook to fetch team SPACE scores
 */
export const useTeamSpaceScores = (teamId?: string, sprintDate?: string) => {
  return useQuery({
    queryKey: ['team-space-scores', teamId, sprintDate],
    queryFn: () => getTeamSpaceScores(teamId!, sprintDate),
    enabled: !!teamId,
    staleTime: 1000 * 60 * 2, // Consider fresh for 2 minutes
  });
};

/**
 * Hook to fetch team SPACE score trends
 */
export const useTeamScoreTrend = (teamId?: string, limit: number = 6) => {
  return useQuery({
    queryKey: ['team-score-trend', teamId, limit],
    queryFn: () => getTeamScoreTrend(teamId!, limit),
    enabled: !!teamId,
    staleTime: 1000 * 60 * 5, // Consider fresh for 5 minutes
  });
};
