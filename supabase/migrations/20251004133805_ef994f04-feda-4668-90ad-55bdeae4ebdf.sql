-- Add invitation tracking columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN invitation_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN invitation_accepted_at TIMESTAMP WITH TIME ZONE;

-- Create function to mark invitation as accepted on first login
CREATE OR REPLACE FUNCTION public.handle_invitation_accepted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If this is the first time the user is logging in after invitation
  -- (invitation_sent_at is set but invitation_accepted_at is not)
  IF EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = NEW.id 
    AND invitation_sent_at IS NOT NULL 
    AND invitation_accepted_at IS NULL
  ) THEN
    UPDATE public.profiles 
    SET invitation_accepted_at = now()
    WHERE id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to run on user login (when last_sign_in_at is updated)
CREATE OR REPLACE FUNCTION public.check_user_login()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.last_sign_in_at IS DISTINCT FROM OLD.last_sign_in_at THEN
    PERFORM public.handle_invitation_accepted();
  END IF;
  RETURN NEW;
END;
$$;

-- Note: We cannot create triggers on auth.users table as it's in a protected schema
-- The invitation_accepted_at will be updated via the edge function on first successful auth