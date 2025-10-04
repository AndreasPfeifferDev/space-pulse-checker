-- Grant admin role to apfeiffer1604@gmail.com
-- This ensures the account has admin access to the admin panel

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role
FROM auth.users
WHERE email = 'apfeiffer1604@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;