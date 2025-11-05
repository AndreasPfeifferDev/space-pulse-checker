import { supabase } from "@/integrations/supabase/client";

/**
 * SPACE Framework Score Calculations
 * 
 * This module provides functions to calculate SPACE metrics scores
 * based on survey responses and manual metrics.
 */

export interface SpaceDimensionScore {
  dimension: 'satisfaction' | 'performance' | 'activity' | 'communication' | 'efficiency';
  dimensionName: string;
  score: number;
  category: string;
  color: string;
  trend?: number;
}

export interface SpaceScores {
  satisfaction: SpaceDimensionScore;
  performance: SpaceDimensionScore;
  activity: SpaceDimensionScore;
  communication: SpaceDimensionScore;
  efficiency: SpaceDimensionScore;
  overall: number;
}

/**
 * Get score category and color based on score value
 */
export function getScoreCategory(score: number): { category: string; color: string } {
  if (score >= 80) return { category: 'Exzellent', color: 'hsl(142 76% 36%)' };
  if (score >= 60) return { category: 'Gut', color: 'hsl(221 83% 53%)' };
  if (score >= 40) return { category: 'Verbesserungsbedarf', color: 'hsl(39 97% 50%)' };
  return { category: 'Kritisch', color: 'hsl(0 84% 60%)' };
}

/**
 * Create a SpaceDimensionScore object
 */
function createDimensionScore(
  dimension: SpaceDimensionScore['dimension'],
  dimensionName: string,
  score: number,
  trend?: number
): SpaceDimensionScore {
  const { category, color } = getScoreCategory(score);
  return {
    dimension,
    dimensionName,
    score,
    category,
    color,
    trend
  };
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
    const commitScore = Math.min((commitsCount / targetCommits) * 100, 100);
    scores.push(commitScore);
  }
  
  // Normalize pull requests (assume target: 3-5 PRs per person per sprint)
  if (pullRequestsCount !== null) {
    const targetPRs = teamSize * 4;
    const prScore = Math.min((pullRequestsCount / targetPRs) * 100, 100);
    scores.push(prScore);
  }
  
  // Code reviews (assume target: 5-10 reviews per person per sprint)
  if (codeReviewsCount !== null) {
    const targetReviews = teamSize * 7;
    const reviewScore = Math.min((codeReviewsCount / targetReviews) * 100, 100);
    scores.push(reviewScore);
  }
  
  // Deployments (assume target: 2-4 deployments per sprint)
  if (deploymentsCount !== null) {
    const deployScore = Math.min((deploymentsCount / 3) * 100, 100);
    scores.push(deployScore);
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
    scores.satisfaction.score * weights.satisfaction +
    scores.performance.score * weights.performance +
    scores.activity.score * weights.activity +
    scores.communication.score * weights.communication +
    scores.efficiency.score * weights.efficiency;
  
  return Math.round(overall);
}

/**
 * Get SPACE scores for a specific user (latest sprint if no date specified)
 */
export async function getUserSpaceScores(
  userId: string,
  sprintDate?: string
): Promise<SpaceScores | null> {
  try {
    // Fetch survey responses
    let query = supabase
      .from('survey_responses')
      .select('*')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('sprint_date', { ascending: false })
      .limit(1);

    if (sprintDate) {
      query = query.eq('sprint_date', sprintDate);
    }

    const { data: surveyData, error: surveyError } = await query.maybeSingle();

    if (surveyError) {
      console.error('Error fetching survey data:', surveyError);
      return null;
    }

    if (!surveyData) {
      return null;
    }

    // Get user's team_id to fetch team manual metrics
    const { data: profile } = await supabase
      .from('profiles')
      .select('team_id')
      .eq('id', userId)
      .maybeSingle();

    // Fetch team manual metrics for performance and activity
    let performanceScore = 0;
    let activityScore = 0;

    if (profile?.team_id) {
      const targetSprintDate = sprintDate || surveyData.sprint_date;
      
      const { data: metricsData } = await supabase
        .from('manual_metrics')
        .select('*')
        .eq('team_id', profile.team_id)
        .eq('sprint_date', targetSprintDate)
        .is('deleted_at', null);

      if (metricsData && metricsData.length > 0) {
        let totalTasks = 0;
        let totalPoints = 0;
        let avgQuality = 0;
        let totalBugs = 0;
        let totalCommits = 0;
        let totalPRs = 0;
        let totalReviews = 0;
        let totalDeploys = 0;
        let qualityCount = 0;

        metricsData.forEach(m => {
          totalTasks += m.tasks_completed || 0;
          totalPoints += m.story_points_completed || 0;
          totalBugs += m.bugs_fixed || 0;
          totalCommits += m.commits_count || 0;
          totalPRs += m.pull_requests_count || 0;
          totalReviews += m.code_reviews_count || 0;
          totalDeploys += m.deployments_count || 0;
          if (m.code_quality_score) {
            avgQuality += m.code_quality_score;
            qualityCount++;
          }
        });
        
        if (qualityCount > 0) {
          avgQuality = avgQuality / qualityCount;
        }

        // Get team size (number of survey responses for this sprint)
        const { data: teamSurveys } = await supabase
          .from('survey_responses')
          .select('user_id')
          .eq('team_id', profile.team_id)
          .eq('sprint_date', targetSprintDate)
          .is('deleted_at', null);

        const teamSize = teamSurveys?.length || 1;

        performanceScore = calculatePerformanceScore(totalTasks, totalPoints, avgQuality, totalBugs, teamSize);
        activityScore = calculateActivityScore(totalCommits, totalPRs, totalReviews, totalDeploys, teamSize);
      }
    }

    // Calculate dimension scores
    const satisfactionScore = calculateSatisfactionScore(
      surveyData.satisfaction_score,
      surveyData.wellbeing_score
    );

    const communicationScore = calculateCommunicationScore(
      surveyData.collaboration_quality,
      surveyData.communication_effectiveness,
      surveyData.information_accessibility
    );

    const efficiencyScore = calculateEfficiencyScore(
      surveyData.workflow_efficiency,
      surveyData.tool_effectiveness,
      surveyData.meeting_efficiency
    );

    const scores: Omit<SpaceScores, 'overall'> = {
      satisfaction: createDimensionScore('satisfaction', 'Satisfaction & Wellbeing', satisfactionScore),
      performance: createDimensionScore('performance', 'Performance', performanceScore),
      activity: createDimensionScore('activity', 'Activity', activityScore),
      communication: createDimensionScore('communication', 'Communication & Collaboration', communicationScore),
      efficiency: createDimensionScore('efficiency', 'Efficiency & Flow', efficiencyScore)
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
 * Get SPACE scores for a team (latest sprint if no date specified)
 */
export async function getTeamSpaceScores(
  teamId: string,
  sprintDate?: string
): Promise<SpaceScores | null> {
  try {
    // Fetch all survey responses for the team
    let surveyQuery = supabase
      .from('survey_responses')
      .select('*')
      .eq('team_id', teamId)
      .is('deleted_at', null);

    if (sprintDate) {
      surveyQuery = surveyQuery.eq('sprint_date', sprintDate);
    } else {
      // Get latest sprint date for the team
      const { data: latestSprint } = await supabase
        .from('survey_responses')
        .select('sprint_date')
        .eq('team_id', teamId)
        .is('deleted_at', null)
        .order('sprint_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestSprint) {
        surveyQuery = surveyQuery.eq('sprint_date', latestSprint.sprint_date);
      }
    }

    const { data: surveyData, error: surveyError } = await surveyQuery;

    if (surveyError) {
      console.error('Error fetching team survey data:', surveyError);
      return null;
    }

    if (!surveyData || surveyData.length === 0) {
      return null;
    }

    const targetSprintDate = sprintDate || surveyData[0].sprint_date;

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
    const { data: metricsData } = await supabase
      .from('manual_metrics')
      .select('*')
      .eq('team_id', teamId)
      .eq('sprint_date', targetSprintDate)
      .is('deleted_at', null);

    let totalTasks = 0;
    let totalPoints = 0;
    let avgQuality = 0;
    let totalBugs = 0;
    let totalCommits = 0;
    let totalPRs = 0;
    let totalReviews = 0;
    let totalDeploys = 0;
    let qualityCount = 0;

    if (metricsData && metricsData.length > 0) {
      metricsData.forEach(m => {
        totalTasks += m.tasks_completed || 0;
        totalPoints += m.story_points_completed || 0;
        totalBugs += m.bugs_fixed || 0;
        totalCommits += m.commits_count || 0;
        totalPRs += m.pull_requests_count || 0;
        totalReviews += m.code_reviews_count || 0;
        totalDeploys += m.deployments_count || 0;
        if (m.code_quality_score) {
          avgQuality += m.code_quality_score;
          qualityCount++;
        }
      });
      
      if (qualityCount > 0) {
        avgQuality = avgQuality / qualityCount;
      }
    }

    // Calculate SPACE dimension scores
    const satisfactionScore = calculateSatisfactionScore(avgSatisfaction, avgWellbeing);
    const performanceScore = calculatePerformanceScore(totalTasks, totalPoints, avgQuality, totalBugs, surveyData.length);
    const activityScore = calculateActivityScore(totalCommits, totalPRs, totalReviews, totalDeploys, surveyData.length);
    const communicationScore = calculateCommunicationScore(avgCollaboration, avgCommunication, avgInformation);
    const efficiencyScore = calculateEfficiencyScore(avgWorkflow, avgTool, avgMeeting);

    const scores: Omit<SpaceScores, 'overall'> = {
      satisfaction: createDimensionScore('satisfaction', 'Satisfaction & Wellbeing', satisfactionScore),
      performance: createDimensionScore('performance', 'Performance', performanceScore),
      activity: createDimensionScore('activity', 'Activity', activityScore),
      communication: createDimensionScore('communication', 'Communication & Collaboration', communicationScore),
      efficiency: createDimensionScore('efficiency', 'Efficiency & Flow', efficiencyScore)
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
 * Get SPACE score trends for a team over multiple sprints
 */
export async function getTeamScoreTrend(
  teamId: string,
  limit: number = 6
): Promise<Array<{ sprint_date: string; satisfaction: number; performance: number; activity: number; communication: number; efficiency: number }>> {
  try {
    // Get last N sprints for the team
    const { data: sprints } = await supabase
      .from('survey_responses')
      .select('sprint_date')
      .eq('team_id', teamId)
      .is('deleted_at', null)
      .order('sprint_date', { ascending: false })
      .limit(limit);

    if (!sprints || sprints.length === 0) {
      return [];
    }

    // Get unique sprint dates
    const uniqueSprints = [...new Set(sprints.map(s => s.sprint_date))];

    // Calculate scores for each sprint
    const trendData = await Promise.all(
      uniqueSprints.map(async (sprintDate) => {
        const scores = await getTeamSpaceScores(teamId, sprintDate);
        return {
          sprint_date: sprintDate,
          satisfaction: scores?.satisfaction.score || 0,
          performance: scores?.performance.score || 0,
          activity: scores?.activity.score || 0,
          communication: scores?.communication.score || 0,
          efficiency: scores?.efficiency.score || 0
        };
      })
    );

    // Sort by date ascending for proper trend display
    return trendData.sort((a, b) => a.sprint_date.localeCompare(b.sprint_date));
  } catch (error) {
    console.error('Error calculating team score trend:', error);
    return [];
  }
}
