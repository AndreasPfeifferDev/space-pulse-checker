-- Security Fix: Restrict profiles table access to prevent email enumeration
-- Only allow users to view their own profile and admins to view all profiles
-- This prevents non-admin users from querying profiles by team_id or other fields

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- Recreate with explicit restrictions
-- Policy 1: Users can ONLY view their own profile (no other filters allowed)
CREATE POLICY "Users can view only their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Policy 2: Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Note: These policies work together - RLS applies the USING clause as a filter
-- on ALL queries, so even if a user tries .eq('team_id', 'X'), they will only
-- see rows where auth.uid() = id (their own profile) unless they're an admin.