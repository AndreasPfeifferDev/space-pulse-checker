import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailRecipient {
  email: string;
  teamName: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting survey reminder process...");

    // Get all users with their teams
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('email, team_id, teams(name)')
      .not('team_id', 'is', null);

    if (profilesError) {
      console.error("Error fetching profiles:", profilesError);
      throw profilesError;
    }

    console.log(`Found ${profiles?.length || 0} users with teams`);

    if (!profiles || profiles.length === 0) {
      return new Response(
        JSON.stringify({ message: "No users found to send reminders to" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Prepare email recipients
    const recipients: EmailRecipient[] = profiles.map((profile) => ({
      email: profile.email,
      teamName: (profile.teams as any)?.name || "Ihr Team",
    }));

    // Get sprint length from settings
    const { data: settings } = await supabase
      .from('system_settings')
      .select('setting_value')
      .eq('setting_key', 'sprint_length_days')
      .maybeSingle();

    const sprintLength = settings?.setting_value || "14";

    // Send emails
    let successCount = 0;
    let errorCount = 0;

    for (const recipient of recipients) {
      try {
        const emailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: "SPACE Metrics <onboarding@resend.dev>",
            to: [recipient.email],
            subject: "⏰ Zeit für Ihre SPACE Metrics Umfrage",
            html: `
            <!DOCTYPE html>
            <html>
              <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
              </head>
              <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background-color: #f8f9fa; border-radius: 8px; padding: 30px; margin-bottom: 20px;">
                  <h1 style="color: #2563eb; margin-top: 0;">SPACE Metrics Umfrage</h1>
                  <p style="font-size: 16px; margin-bottom: 20px;">
                    Hallo,
                  </p>
                  <p style="font-size: 16px; margin-bottom: 20px;">
                    Es ist wieder Zeit für Ihre regelmäßige SPACE Metrics Umfrage für <strong>${recipient.teamName}</strong>.
                  </p>
                  <p style="font-size: 16px; margin-bottom: 20px;">
                    Ihre Antworten helfen uns, die Teamproduktivität und das Wohlbefinden zu messen und kontinuierlich zu verbessern.
                  </p>
                  <p style="font-size: 16px; margin-bottom: 30px;">
                    Die Umfrage dauert nur wenige Minuten und umfasst folgende Bereiche:
                  </p>
                  <ul style="font-size: 16px; margin-bottom: 30px; padding-left: 20px;">
                    <li><strong>Satisfaction</strong> - Ihre Zufriedenheit</li>
                    <li><strong>Well-being</strong> - Ihr Wohlbefinden</li>
                    <li><strong>Collaboration</strong> - Teamzusammenarbeit</li>
                    <li><strong>Communication</strong> - Kommunikationseffektivität</li>
                    <li><strong>Efficiency</strong> - Workflow-Effizienz</li>
                  </ul>
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${supabaseUrl.replace('.supabase.co', '.lovable.app')}/survey" 
                       style="display: inline-block; background-color: #2563eb; color: white; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: 600; font-size: 16px;">
                      Zur Umfrage
                    </a>
                  </div>
                  <p style="font-size: 14px; color: #666; margin-top: 30px;">
                    Diese Erinnerung wird alle ${sprintLength} Tage verschickt.
                  </p>
                </div>
                <div style="text-align: center; font-size: 12px; color: #999; margin-top: 20px;">
                  <p>SPACE Metrics Tool - Produktivität messbar machen</p>
                </div>
              </body>
            </html>
          `,
          }),
        });

        if (emailResponse.ok) {
          const data = await emailResponse.json();
          console.log(`Email sent to ${recipient.email}:`, data);
          successCount++;
        } else {
          const errorData = await emailResponse.json();
          console.error(`Failed to send email to ${recipient.email}:`, errorData);
          errorCount++;
        }
      } catch (emailError: any) {
        console.error(`Failed to send email to ${recipient.email}:`, emailError);
        errorCount++;
      }
    }

    console.log(`Email sending completed. Success: ${successCount}, Errors: ${errorCount}`);

    return new Response(
      JSON.stringify({
        message: "Survey reminders sent",
        sent: successCount,
        failed: errorCount,
        total: recipients.length,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-survey-reminders function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
