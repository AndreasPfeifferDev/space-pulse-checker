import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";

/**
 * Shared authentication hook using React Query
 * Provides cached session, user, and admin status
 */
export const useAuth = () => {
  const queryClient = useQueryClient();

  // Subscribe to auth state changes and invalidate cache
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event);
        
        // Invalidate session cache on any auth change
        queryClient.invalidateQueries({ queryKey: ['session'] });
        
        // If user logged out, also invalidate admin status
        if (event === 'SIGNED_OUT') {
          queryClient.invalidateQueries({ queryKey: ['admin-status'] });
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [queryClient]);

  // Get current session
  const { data: session, isLoading: sessionLoading } = useQuery<Session | null>({
    queryKey: ['session'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      return session;
    },
    staleTime: 1000 * 60 * 5, // Consider fresh for 5 minutes
    gcTime: 1000 * 60 * 10, // Keep in cache for 10 minutes
  });

  // Check admin status (only if user is authenticated)
  const { data: isAdmin = false, isLoading: adminLoading } = useQuery({
    queryKey: ['admin-status', session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) return false;
      
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .eq('role', 'admin')
        .maybeSingle();
      
      return !!data;
    },
    enabled: !!session?.user?.id,
    staleTime: 1000 * 60 * 5, // Consider fresh for 5 minutes
    gcTime: 1000 * 60 * 10, // Keep in cache for 10 minutes
  });

  return {
    session,
    user: session?.user ?? null,
    isAdmin,
    loading: sessionLoading || (session?.user && adminLoading),
  };
};
