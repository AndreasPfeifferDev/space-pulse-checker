import { supabase } from "@/integrations/supabase/client";

/**
 * SPACE Recommendations
 * 
 * This module provides functions to fetch and manage SPACE recommendations
 * based on dimension scores.
 */

export interface SpaceRecommendation {
  id: string;
  dimension: 'satisfaction' | 'performance' | 'activity' | 'communication' | 'efficiency';
  severity_level: 'critical' | 'high' | 'medium' | 'low';
  scoreRangeMin: number;
  scoreRangeMax: number;
  category: string;
  title_de: string;
  title_en: string;
  description_de: string;
  description_en: string;
  action_items_de: string[];
  action_items_en: string[];
  priority: number;
  is_active: boolean;
}

/**
 * Get recommendations for a specific dimension and score
 */
export async function getRecommendationsForScore(
  dimension: 'satisfaction' | 'performance' | 'activity' | 'communication' | 'efficiency',
  score: number,
  language: 'de' | 'en' = 'de'
): Promise<SpaceRecommendation[]> {
  try {
    const { data, error } = await supabase
      .from('space_recommendations')
      .select('*')
      .eq('dimension', dimension)
      .eq('is_active', true)
      .lte('score_range_min', score)
      .gte('score_range_max', score)
      .order('priority', { ascending: true });

    if (error) {
      console.error('Error fetching recommendations:', error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    // Map to SpaceRecommendation interface
    return data.map(rec => ({
      id: rec.id,
      dimension: rec.dimension as any,
      severity_level: rec.severity_level as any,
      scoreRangeMin: rec.score_range_min,
      scoreRangeMax: rec.score_range_max,
      category: rec.category,
      title_de: rec.title_de,
      title_en: rec.title_en,
      description_de: rec.description_de,
      description_en: rec.description_en,
      action_items_de: (rec.action_items_de || []) as string[],
      action_items_en: (rec.action_items_en || []) as string[],
      priority: rec.priority,
      is_active: rec.is_active
    }));
  } catch (error) {
    console.error('Error in getRecommendationsForScore:', error);
    return [];
  }
}

/**
 * Get all recommendations for multiple dimensions with scores
 */
export async function getRecommendationsForScores(
  scores: Array<{
    dimension: 'satisfaction' | 'performance' | 'activity' | 'communication' | 'efficiency';
    score: number;
  }>,
  language: 'de' | 'en' = 'de'
): Promise<SpaceRecommendation[]> {
  const allRecommendations: SpaceRecommendation[] = [];

  for (const { dimension, score } of scores) {
    const recs = await getRecommendationsForScore(dimension, score, language);
    allRecommendations.push(...recs);
  }

  return allRecommendations;
}

/**
 * Get all active recommendations (for admin management)
 */
export async function getAllRecommendations(
  language: 'de' | 'en' = 'de'
): Promise<SpaceRecommendation[]> {
  try {
    const { data, error } = await supabase
      .from('space_recommendations')
      .select('*')
      .order('dimension', { ascending: true })
      .order('severity_level', { ascending: false })
      .order('priority', { ascending: true });

    if (error) {
      console.error('Error fetching all recommendations:', error);
      return [];
    }

    if (!data) {
      return [];
    }

    return data.map(rec => ({
      id: rec.id,
      dimension: rec.dimension as any,
      severity_level: rec.severity_level as any,
      scoreRangeMin: rec.score_range_min,
      scoreRangeMax: rec.score_range_max,
      category: rec.category,
      title_de: rec.title_de,
      title_en: rec.title_en,
      description_de: rec.description_de,
      description_en: rec.description_en,
      action_items_de: (rec.action_items_de || []) as string[],
      action_items_en: (rec.action_items_en || []) as string[],
      priority: rec.priority,
      is_active: rec.is_active
    }));
  } catch (error) {
    console.error('Error in getAllRecommendations:', error);
    return [];
  }
}

/**
 * Create a new recommendation (Admin only)
 */
export async function createRecommendation(
  recommendation: {
    dimension: string;
    severityLevel: string;
    scoreRangeMin: number;
    scoreRangeMax: number;
    category: string;
    titleDe: string;
    titleEn: string;
    descriptionDe: string;
    descriptionEn: string;
    actionItemsDe: string[];
    actionItemsEn: string[];
    priority: number;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('space_recommendations')
      .insert({
        dimension: recommendation.dimension,
        severity_level: recommendation.severityLevel,
        score_range_min: recommendation.scoreRangeMin,
        score_range_max: recommendation.scoreRangeMax,
        category: recommendation.category,
        title_de: recommendation.titleDe,
        title_en: recommendation.titleEn,
        description_de: recommendation.descriptionDe,
        description_en: recommendation.descriptionEn,
        action_items_de: recommendation.actionItemsDe,
        action_items_en: recommendation.actionItemsEn,
        priority: recommendation.priority,
        is_active: true
      });

    if (error) {
      console.error('Error creating recommendation:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error in createRecommendation:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Update a recommendation (Admin only)
 */
export async function updateRecommendation(
  id: string,
  updates: {
    titleDe?: string;
    titleEn?: string;
    descriptionDe?: string;
    descriptionEn?: string;
    actionItemsDe?: string[];
    actionItemsEn?: string[];
    priority?: number;
    isActive?: boolean;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const updateData: any = {};
    
    if (updates.titleDe !== undefined) updateData.title_de = updates.titleDe;
    if (updates.titleEn !== undefined) updateData.title_en = updates.titleEn;
    if (updates.descriptionDe !== undefined) updateData.description_de = updates.descriptionDe;
    if (updates.descriptionEn !== undefined) updateData.description_en = updates.descriptionEn;
    if (updates.actionItemsDe !== undefined) updateData.action_items_de = updates.actionItemsDe;
    if (updates.actionItemsEn !== undefined) updateData.action_items_en = updates.actionItemsEn;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.isActive !== undefined) updateData.is_active = updates.isActive;

    const { error } = await supabase
      .from('space_recommendations')
      .update(updateData)
      .eq('id', id);

    if (error) {
      console.error('Error updating recommendation:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error in updateRecommendation:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Delete a recommendation (Admin only)
 */
export async function deleteRecommendation(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('space_recommendations')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting recommendation:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error in deleteRecommendation:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Track that a recommendation was shown to a team
 */
export async function trackRecommendationShown(
  teamId: string,
  recommendationId: string
): Promise<void> {
  try {
    await supabase
      .from('space_recommendation_history')
      .insert({
        team_id: teamId,
        recommendation_id: recommendationId,
        shown_at: new Date().toISOString()
      });
  } catch (error) {
    console.error('Error tracking recommendation shown:', error);
  }
}

/**
 * Submit feedback for a recommendation
 */
export async function submitRecommendationFeedback(
  teamId: string,
  recommendationId: string,
  wasHelpful: boolean,
  feedbackNotes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Find the most recent history entry for this team and recommendation
    const { data: history, error: fetchError } = await supabase
      .from('space_recommendation_history')
      .select('id')
      .eq('team_id', teamId)
      .eq('recommendation_id', recommendationId)
      .order('shown_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchError) {
      console.error('Error fetching recommendation history:', fetchError);
      return { success: false, error: fetchError.message };
    }

    if (history) {
      // Update existing history entry
      const { error: updateError } = await supabase
        .from('space_recommendation_history')
        .update({
          was_helpful: wasHelpful,
          feedback_notes: feedbackNotes
        })
        .eq('id', history.id);

      if (updateError) {
        console.error('Error updating recommendation feedback:', updateError);
        return { success: false, error: updateError.message };
      }
    } else {
      // Create new history entry with feedback
      const { error: insertError } = await supabase
        .from('space_recommendation_history')
        .insert({
          team_id: teamId,
          recommendation_id: recommendationId,
          was_helpful: wasHelpful,
          feedback_notes: feedbackNotes,
          shown_at: new Date().toISOString()
        });

      if (insertError) {
        console.error('Error inserting recommendation feedback:', insertError);
        return { success: false, error: insertError.message };
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Error in submitRecommendationFeedback:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}
