import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ApplyCodeRequest {
  code: string;
  user_id: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { code, user_id }: ApplyCodeRequest = await req.json();

    if (!code || !user_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'Code and user_id are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user_id matches authenticated user
    if (user.id !== user_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'User ID mismatch' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Applying join code:', code, 'for user:', user_id);

    // Validate code again (race condition protection)
    const { data: joinCode, error: codeError } = await supabaseAdmin
      .from('team_join_codes')
      .select('id, team_id, role, expires_at, max_uses, times_used, is_active, teams(name)')
      .eq('code', code)
      .single();

    if (codeError || !joinCode) {
      console.error('Code not found:', codeError?.message);
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid code' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate code is still active and not expired
    if (!joinCode.is_active || new Date(joinCode.expires_at) < new Date()) {
      console.error('Code is inactive or expired');
      return new Response(
        JSON.stringify({ success: false, error: 'Code is no longer valid' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check usage limit
    if (joinCode.max_uses !== null && joinCode.times_used >= joinCode.max_uses) {
      console.error('Code usage limit reached');
      return new Response(
        JSON.stringify({ success: false, error: 'Code usage limit reached' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Increment usage count
    const newUsageCount = joinCode.times_used + 1;
    const shouldDeactivate = joinCode.max_uses !== null && newUsageCount >= joinCode.max_uses;

    const { error: updateError } = await supabaseAdmin
      .from('team_join_codes')
      .update({
        times_used: newUsageCount,
        is_active: shouldDeactivate ? false : joinCode.is_active,
      })
      .eq('id', joinCode.id);

    if (updateError) {
      console.error('Error updating code usage:', updateError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to update code usage' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update user profile with team
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ team_id: joinCode.team_id })
      .eq('id', user_id);

    if (profileError) {
      console.error('Error updating profile:', profileError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to assign team' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create user role entry
    const { error: roleError } = await supabaseAdmin
      .from('user_roles')
      .upsert(
        { user_id, role: joinCode.role },
        { onConflict: 'user_id,role' }
      );

    if (roleError) {
      console.error('Error creating user role:', roleError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to assign role' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Successfully applied join code for user:', user_id);

    return new Response(
      JSON.stringify({
        success: true,
        team_name: joinCode.teams.name,
        role: joinCode.role,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error applying join code:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
