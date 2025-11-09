import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRetryOperation } from "./useRetryOperation";

export interface ActionItem {
  id: string;
  title_de: string;
  title_en: string;
  description_de?: string;
  description_en?: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  space_dimension?: string;
  space_score?: number;
  assigned_to?: string;
  assigned_to_email?: string;
  due_date?: string;
  estimated_effort_hours?: number;
  actual_effort_hours?: number;
  created_at: string;
  completed_at?: string;
  comment_count?: number;
}

/**
 * Hook to fetch action items for a team and sprint date
 */
export const useActionItems = (teamId: string, sprintDate?: string) => {
  return useQuery({
    queryKey: ['action-items', teamId, sprintDate],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const targetDate = sprintDate || today;

      // Optimized query: Get items with comment counts in a single query
      // using a LEFT JOIN with aggregation
      const { data, error } = await supabase
        .from('sprint_action_items')
        .select(`
          *,
          profiles!sprint_action_items_assigned_to_fkey(email),
          comment_count:sprint_action_item_comments(count)
        `)
        .eq('team_id', teamId)
        .eq('sprint_date', targetDate)
        .is('deleted_at', null)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform the data
      const items: ActionItem[] = (data || []).map((item: any) => ({
        id: item.id,
        title_de: item.title_de,
        title_en: item.title_en,
        description_de: item.description_de || undefined,
        description_en: item.description_en || undefined,
        status: item.status as 'todo' | 'in_progress' | 'done',
        priority: item.priority as 'low' | 'medium' | 'high',
        space_dimension: item.space_dimension || undefined,
        space_score: item.space_score || undefined,
        assigned_to: item.assigned_to || undefined,
        assigned_to_email: item.profiles?.email || undefined,
        due_date: item.due_date || undefined,
        estimated_effort_hours: item.estimated_effort_hours || undefined,
        actual_effort_hours: item.actual_effort_hours || undefined,
        created_at: item.created_at,
        completed_at: item.completed_at || undefined,
        comment_count: item.comment_count?.[0]?.count || 0,
      }));

      return items;
    },
    staleTime: 1000 * 30, // Consider fresh for 30 seconds
  });
};

/**
 * Hook to update action item status
 */
export const useUpdateActionItemStatus = () => {
  const queryClient = useQueryClient();
  const { executeWithRetry } = useRetryOperation();

  return useMutation({
    mutationFn: async ({
      itemId,
      newStatus,
    }: {
      itemId: string;
      newStatus: 'todo' | 'in_progress' | 'done';
    }) => {
      return executeWithRetry(async () => {
        const updateData: any = { status: newStatus };

        if (newStatus === 'done') {
          updateData.completed_at = new Date().toISOString();
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            updateData.completed_by = user.id;
          }
        } else if (newStatus === 'in_progress') {
          updateData.completed_at = null;
          updateData.completed_by = null;
        }

        const { error } = await supabase
          .from('sprint_action_items')
          .update(updateData)
          .eq('id', itemId);

        if (error) throw error;
        return {};
      });
    },
    onSuccess: () => {
      // Invalidate all action items queries to refetch
      queryClient.invalidateQueries({ queryKey: ['action-items'] });
    },
  });
};
