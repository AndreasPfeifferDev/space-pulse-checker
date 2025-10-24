import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ValidateCodeRequest {
  code: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { code }: ValidateCodeRequest = await req.json();

    if (!code) {
      return new Response(
        JSON.stringify({ valid: false, error: 'Code is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client (anon access for validation)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    console.log('Validating join code:', code);

    // Check if code exists, is active, not expired, and under usage limit
    const { data: joinCode, error } = await supabase
      .from('team_join_codes')
      .select('id, team_id, role, expires_at, max_uses, times_used, teams(name)')
      .eq('code', code)
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error || !joinCode) {
      console.log('Invalid code:', error?.message);
      return new Response(
        JSON.stringify({ valid: false, error: 'Invalid or expired code' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if usage limit reached
    if (joinCode.max_uses !== null && joinCode.times_used >= joinCode.max_uses) {
      console.log('Code usage limit reached');
      return new Response(
        JSON.stringify({ valid: false, error: 'Code usage limit reached' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Code validated successfully:', joinCode);

    return new Response(
      JSON.stringify({
        valid: true,
        team_id: joinCode.team_id,
        team_name: joinCode.teams.name,
        role: joinCode.role,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error validating join code:', error);
    return new Response(
      JSON.stringify({ valid: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
