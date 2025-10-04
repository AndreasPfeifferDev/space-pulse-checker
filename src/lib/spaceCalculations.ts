import { supabase } from "@/integrations/supabase/client";

/**
 * SPACE Framework Score Calculations
 * 
 * This module provides functions to calculate SPACE metrics scores
 * based on survey responses and manual metrics.
 */

export interface SpaceDimensionScore {
  dimension: 'satisfaction' | 'performance' | 'activity' | 'communication' | 'efficiency';
  score: number;
  label: string;
}

export interface SpaceScores {
  satisfaction: number;
  performance: number;
  activity: number;
  communication: number;
  efficiency: number;
  overall: number;
}

/**
 * Calculate Satisfaction & Wellbeing score
 * Based on: satisfaction_score, wellbeing_score
 */
export function calculateSatisfactionScore(
  satisfactionScore: number | null,
  wellbeingScore: number | null
): number {
  const scores = [satisfactionScore, wellbeingScore].filter((s): s is number => s !== null);
  
  if (scores.length === 0) return 0;
  
  const average = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  // Convert from 1-5 scale to 0-100
  return Math.round(((average - 1) / 4) * 100);
}

/**
 * Calculate Performance score
 * Based on: tasks_completed, story_points_completed, code_quality_score, bugs_fixed
 */
export function calculatePerformanceScore(
  tasksCompleted: number | null,
  storyPointsCompleted: number | null,
  codeQualityScore: number | null,
  bugsFixed: number | null,
  teamSize: number = 5 // Default team size for normalization
): number {
  const scores: number[] = [];
  
  // Normalize tasks completed (assume target: 3-5 tasks per person per sprint)
  if (tasksCompleted !== null) {
    const targetTasks = teamSize * 4; // Target: 4 tasks per person
    const taskScore = Math.min((tasksCompleted / targetTasks) * 100, 100);
    scores.push(taskScore);
  }
  
  // Normalize story points (assume target: 20-30 points per person per sprint)
  if (storyPointsCompleted !== null) {
    const targetPoints = teamSize * 25; // Target: 25 points per person
    const pointsScore = Math.min((storyPointsCompleted / targetPoints) * 100, 100);
    scores.push(pointsScore);
  }
  
  // Code quality score (1-5 scale)
  if (codeQualityScore !== null) {
    scores.push(((codeQualityScore - 1) / 4) * 100);
  }
  
  // Bugs fixed (normalize, assume 5-10 bugs per sprint is good)
  if (bugsFixed !== null) {
    const bugsScore = Math.min((bugsFixed / 10) * 100, 100);
    scores.push(bugsScore);
  }
  
  if (scores.length === 0) return 0;
  
  return Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
}

/**
 * Calculate Activity score
 * Based on: commits_count, pull_requests_count, code_reviews_count, deployments_count
 */
export function calculateActivityScore(
  commitsCount: number | null,
  pullRequestsCount: number | null,
  codeReviewsCount: number | null,
  deploymentsCount: number | null,
  teamSize: number = 5
): number {
  const scores: number[] = [];
  
  // Normalize commits (assume target: 10-20 commits per person per sprint)
  if (commitsCount !== null) {
    const targetCommits = teamSize * 15;
    const commitsScore = Math.min((commitsCount / targetCommits) * 100, 100);
    scores.push(commitsScore);
  }
  
  // Normalize PRs (assume target: 2-4 PRs per person per sprint)
  if (pullRequestsCount !== null) {
    const targetPRs = teamSize * 3;
    const prScore = Math.min((pullRequestsCount / targetPRs) * 100, 100);
    scores.push(prScore);
  }
  
  // Normalize code reviews (assume target: 3-5 reviews per person per sprint)
  if (codeReviewsCount !== null) {
    const targetReviews = teamSize * 4;
    const reviewScore = Math.min((codeReviewsCount / targetReviews) * 100, 100);
    scores.push(reviewScore);
  }
  
  // Normalize deployments (assume target: 5-10 deployments per sprint)
  if (deploymentsCount !== null) {
    const targetDeployments = 7;
    const deploymentScore = Math.min((deploymentsCount / targetDeployments) * 100, 100);
    scores.push(deploymentScore);
  }
  
  if (scores.length === 0) return 0;
  
  return Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
}

/**
 * Calculate Communication & Collaboration score
 * Based on: collaboration_quality, communication_effectiveness, information_accessibility
 */
export function calculateCommunicationScore(
  collaborationQuality: number | null,
  communicationEffectiveness: number | null,
  informationAccessibility: number | null
): number {
  const scores = [
    collaborationQuality,
    communicationEffectiveness,
    informationAccessibility
  ].filter((s): s is number => s !== null);
  
  if (scores.length === 0) return 0;
  
  const average = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  // Convert from 1-5 scale to 0-100
  return Math.round(((average - 1) / 4) * 100);
}

/**
 * Calculate Efficiency & Flow score
 * Based on: workflow_efficiency, tool_effectiveness, meeting_efficiency
 */
export function calculateEfficiencyScore(
  workflowEfficiency: number | null,
  toolEffectiveness: number | null,
  meetingEfficiency: number | null
): number {
  const scores = [
    workflowEfficiency,
    toolEffectiveness,
    meetingEfficiency
  ].filter((s): s is number => s !== null);
  
  if (scores.length === 0) return 0;
  
  const average = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  // Convert from 1-5 scale to 0-100
  return Math.round(((average - 1) / 4) * 100);
}

/**
 * Calculate overall SPACE score (weighted average)
 */
export function calculateOverallSpaceScore(scores: Omit<SpaceScores, 'overall'>): number {
  // Equal weighting for all dimensions
  const weights = {
    satisfaction: 0.2,
    performance: 0.2,
    activity: 0.2,
    communication: 0.2,
    efficiency: 0.2
  };
  
  const overall = 
    scores.satisfaction * weights.satisfaction +
    scores.performance * weights.performance +
    scores.activity * weights.activity +
    scores.communication * weights.communication +
    scores.efficiency * weights.efficiency;
  
  return Math.round(overall);
}

/**
 * Get SPACE scores for a specific user and sprint
 */
export async function getUserSpaceScores(
  userId: string,
  sprintDate: string
): Promise<SpaceScores | null> {
  try {
    // Fetch survey responses
    const { data: surveyData, error: surveyError } = await supabase
      .from('survey_responses')
      .select('*')
      .eq('user_id', userId)
      .eq('sprint_date', sprintDate)
      .is('deleted_at', null)
      .maybeSingle();

    if (surveyError) {
      console.error('Error fetching survey data:', surveyError);
      return null;
    }

    if (!surveyData) {
      return null;
    }

    // Calculate dimension scores
    const satisfaction = calculateSatisfactionScore(
      surveyData.satisfaction_score,
      surveyData.wellbeing_score
    );

    const communication = calculateCommunicationScore(
      surveyData.collaboration_quality,
      surveyData.communication_effectiveness,
      surveyData.information_accessibility
    );

    const efficiency = calculateEfficiencyScore(
      surveyData.workflow_efficiency,
      surveyData.tool_effectiveness,
      surveyData.meeting_efficiency
    );

    // For individual users, performance and activity come from team metrics
    // For now, we'll use placeholder values (0) - these will be calculated at team level
    const scores: Omit<SpaceScores, 'overall'> = {
      satisfaction,
      performance: 0,
      activity: 0,
      communication,
      efficiency
    };

    return {
      ...scores,
      overall: calculateOverallSpaceScore(scores)
    };
  } catch (error) {
    console.error('Error calculating user SPACE scores:', error);
    return null;
  }
}

/**
 * Get SPACE scores for a team and sprint
 */
export async function getTeamSpaceScores(
  teamId: string,
  sprintDate: string
): Promise<SpaceScores | null> {
  try {
    // Fetch all survey responses for the team
    const { data: surveyData, error: surveyError } = await supabase
      .from('survey_responses')
      .select('*')
      .eq('team_id', teamId)
      .eq('sprint_date', sprintDate)
      .is('deleted_at', null);

    if (surveyError) {
      console.error('Error fetching team survey data:', surveyError);
      return null;
    }

    if (!surveyData || surveyData.length === 0) {
      return null;
    }

    // Calculate average survey scores
    const avgSatisfaction = surveyData.reduce((sum, s) => sum + (s.satisfaction_score || 0), 0) / surveyData.length;
    const avgWellbeing = surveyData.reduce((sum, s) => sum + (s.wellbeing_score || 0), 0) / surveyData.length;
    const avgCollaboration = surveyData.reduce((sum, s) => sum + (s.collaboration_quality || 0), 0) / surveyData.length;
    const avgCommunication = surveyData.reduce((sum, s) => sum + (s.communication_effectiveness || 0), 0) / surveyData.length;
    const avgInformation = surveyData.reduce((sum, s) => sum + (s.information_accessibility || 0), 0) / surveyData.length;
    const avgWorkflow = surveyData.reduce((sum, s) => sum + (s.workflow_efficiency || 0), 0) / surveyData.length;
    const avgTool = surveyData.reduce((sum, s) => sum + (s.tool_effectiveness || 0), 0) / surveyData.length;
    const avgMeeting = surveyData.reduce((sum, s) => sum + (s.meeting_efficiency || 0), 0) / surveyData.length;

    // Fetch manual metrics for the team
    const { data: metricsData, error: metricsError } = await supabase
      .from('manual_metrics')
      .select('*')
      .eq('team_id', teamId)
      .eq('sprint_date', sprintDate)
      .is('deleted_at', null)
      .maybeSingle();

    if (metricsError) {
      console.error('Error fetching team metrics:', metricsError);
    }

    // Get team size (number of team members)
    const { count: teamSize } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('team_id', teamId);

    const actualTeamSize = teamSize || 5;

    // Calculate dimension scores
    const satisfaction = calculateSatisfactionScore(avgSatisfaction, avgWellbeing);

    const performance = calculatePerformanceScore(
      metricsData?.tasks_completed || null,
      metricsData?.story_points_completed || null,
      metricsData?.code_quality_score || null,
      metricsData?.bugs_fixed || null,
      actualTeamSize
    );

    const activity = calculateActivityScore(
      metricsData?.commits_count || null,
      metricsData?.pull_requests_count || null,
      metricsData?.code_reviews_count || null,
      metricsData?.deployments_count || null,
      actualTeamSize
    );

    const communication = calculateCommunicationScore(
      avgCollaboration,
      avgCommunication,
      avgInformation
    );

    const efficiency = calculateEfficiencyScore(
      avgWorkflow,
      avgTool,
      avgMeeting
    );

    const scores: Omit<SpaceScores, 'overall'> = {
      satisfaction,
      performance,
      activity,
      communication,
      efficiency
    };

    return {
      ...scores,
      overall: calculateOverallSpaceScore(scores)
    };
  } catch (error) {
    console.error('Error calculating team SPACE scores:', error);
    return null;
  }
}

/**
 * Get score trend for a team over multiple sprints
 */
export async function getTeamScoreTrend(
  teamId: string,
  numberOfSprints: number = 4
): Promise<Array<{ sprintDate: string; scores: SpaceScores }>> {
  try {
    // Fetch unique sprint dates for the team
    const { data: sprintDates, error } = await supabase
      .from('survey_responses')
      .select('sprint_date')
      .eq('team_id', teamId)
      .is('deleted_at', null)
      .order('sprint_date', { ascending: false })
      .limit(numberOfSprints);

    if (error) {
      console.error('Error fetching sprint dates:', error);
      return [];
    }

    if (!sprintDates || sprintDates.length === 0) {
      return [];
    }

    // Get unique sprint dates
    const uniqueDates = Array.from(new Set(sprintDates.map(d => d.sprint_date)));

    // Calculate scores for each sprint
    const trends = await Promise.all(
      uniqueDates.map(async (date) => {
        const scores = await getTeamSpaceScores(teamId, date);
        return {
          sprintDate: date,
          scores: scores || {
            satisfaction: 0,
            performance: 0,
            activity: 0,
            communication: 0,
            efficiency: 0,
            overall: 0
          }
        };
      })
    );

    return trends;
  } catch (error) {
    console.error('Error calculating team score trend:', error);
    return [];
  }
}

/**
 * Get score category label and color
 */
export function getScoreCategory(score: number): {
  label: string;
  color: string;
  severity: 'excellent' | 'good' | 'needs_attention' | 'critical';
} {
  if (score >= 80) {
    return {
      label: 'Excellent',
      color: 'text-green-600 dark:text-green-400',
      severity: 'excellent'
    };
  } else if (score >= 60) {
    return {
      label: 'Good',
      color: 'text-lime-600 dark:text-lime-400',
      severity: 'good'
    };
  } else if (score >= 40) {
    return {
      label: 'Needs Attention',
      color: 'text-orange-600 dark:text-orange-400',
      severity: 'needs_attention'
    };
  } else {
    return {
      label: 'Critical',
      color: 'text-red-600 dark:text-red-400',
      severity: 'critical'
    };
  }
}
