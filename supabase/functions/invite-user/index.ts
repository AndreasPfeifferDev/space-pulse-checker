import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InviteUserRequest {
  email: string;
  teamId?: string;
  role: "admin" | "moderator" | "user";
}

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // SECURITY: Verify caller is authenticated and has admin role
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("Missing authorization header");
      return new Response(
        JSON.stringify({ error: "Unauthorized - Authentication required" }),
        { 
          status: 401, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Invalid authentication token:", authError);
      return new Response(
        JSON.stringify({ error: "Unauthorized - Invalid token" }),
        { 
          status: 401, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // SECURITY: Verify user has admin role
    const { data: adminRole, error: adminCheckError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (adminCheckError || !adminRole) {
      console.error("User is not an admin:", user.id);
      return new Response(
        JSON.stringify({ error: "Forbidden - Admin access required" }),
        { 
          status: 403, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    console.log("Admin verified:", user.id);

    const { email, teamId, role }: InviteUserRequest = await req.json();

    console.log("Inviting user:", { email, teamId, role });

    // Get the origin from the request to construct the redirect URL
    const origin = req.headers.get("origin") || req.headers.get("referer")?.split("/").slice(0, 3).join("/");
    const redirectUrl = origin ? `${origin}/auth?invited=true` : `${Deno.env.get("SUPABASE_URL")}/auth/v1/verify`;
    
    console.log("Redirect URL:", redirectUrl);

    // Check if user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = existingUsers?.users.find((u) => u.email === email);

    let inviteData;
    let isResend = false;
    let userId: string;

    if (existingUser) {
      // User already exists - this is a resend scenario
      isResend = true;
      userId = existingUser.id;
      console.log("User already exists, sending password reset link:", userId);

      // Send password reset email (which acts as invitation for existing users)
      const { error: resetError } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });

      if (resetError) {
        console.error("Error sending password reset:", resetError);
        return new Response(
          JSON.stringify({ error: resetError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      inviteData = { user: existingUser };
      console.log("Password reset link sent successfully");
    } else {
      // New user - send invitation
      const { data: newInviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: redirectUrl,
      });

      if (inviteError) {
        console.error("Error inviting user:", inviteError);
        return new Response(
          JSON.stringify({ error: inviteError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      inviteData = newInviteData;
      userId = inviteData.user.id;
      console.log("User invited successfully:", userId);
    }

    // Get team name if teamId provided
    let teamName = "No team assigned";
    if (teamId) {
      const { data: team } = await supabaseAdmin
        .from("teams")
        .select("name")
        .eq("id", teamId)
        .single();
      teamName = team?.name || teamName;
    }

    // Update profile with team and invitation timestamp
    const profileUpdateData: any = {
      invitation_sent_at: new Date().toISOString(),
    };
    
    // Only update team_id for new users or if teamId is provided
    if (teamId || !isResend) {
      profileUpdateData.team_id = teamId || null;
    }

    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update(profileUpdateData)
      .eq("id", userId);

    if (profileError) {
      console.error("Error updating profile:", profileError);
    }

    // Add or update user role
    if (!isResend) {
      // For new users, insert the role
      const { error: roleError } = await supabaseAdmin
        .from("user_roles")
        .insert({
          user_id: userId,
          role: role,
        });

      if (roleError) {
        console.error("Error adding user role:", roleError);
      }
    } else {
      // For resends, check if role needs to be updated
      const { data: existingRoles } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      const hasRole = existingRoles?.some((r) => r.role === role);
      
      if (!hasRole) {
        // Add the role if it doesn't exist
        const { error: roleError } = await supabaseAdmin
          .from("user_roles")
          .insert({
            user_id: userId,
            role: role,
          });

        if (roleError) {
          console.error("Error adding user role:", roleError);
        }
      }
    }

    // Send custom invitation email via Resend
    const emailSubject = isResend 
      ? "Reminder: Complete your SPACE Metrics Tool setup" 
      : "You're invited to join the SPACE Metrics Tool";
    
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px;">${isResend ? "Reminder" : "You're Invited!"}</h1>
            </div>
            
            <div style="padding: 40px 30px;">
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">Hello,</p>
              
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                ${isResend 
                  ? "This is a reminder to complete your account setup for the <strong>SPACE Metrics Tool</strong>." 
                  : "You've been invited to join the <strong>SPACE Metrics Tool</strong> – a platform designed to measure and improve developer productivity and satisfaction using the SPACE framework (Satisfaction, Performance, Activity, Communication, and Efficiency)."}
              </p>
              
              <div style="background-color: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 30px 0;">
                <h3 style="color: #333333; margin: 0 0 15px 0; font-size: 16px;">Your Account Details:</h3>
                <p style="color: #555555; margin: 8px 0; font-size: 14px;"><strong>Email:</strong> ${email}</p>
                <p style="color: #555555; margin: 8px 0; font-size: 14px;"><strong>Team:</strong> ${teamName}</p>
                <p style="color: #555555; margin: 8px 0; font-size: 14px;"><strong>Role:</strong> ${role}</p>
              </div>
              
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                ${isResend 
                  ? "Click the link in the authentication email you'll receive shortly to set up your password and access your account." 
                  : "To get started, please click the button below to set up your account and create your password:"}
              </p>
              
              <div style="text-align: center; margin: 40px 0;">
                <p style="color: #666666; font-size: 14px; margin-bottom: 15px;">
                  You will receive a separate email with your account setup link from our authentication system.
                </p>
              </div>
              
              <div style="background-color: #fff3cd; border: 1px solid #ffc107; border-radius: 6px; padding: 15px; margin: 30px 0;">
                <p style="color: #856404; margin: 0; font-size: 14px;">
                  ⏱️ This invitation link will expire in <strong>7 days</strong>. If you don't complete the setup within this timeframe, please contact your administrator for a new invitation.
                </p>
              </div>
              
              <div style="margin: 30px 0;">
                <h3 style="color: #333333; font-size: 18px; margin-bottom: 15px;">What's next?</h3>
                <ol style="color: #555555; font-size: 15px; line-height: 1.8; padding-left: 20px;">
                  <li>Check your email for the setup link</li>
                  <li>Create your secure password</li>
                  <li>Start accessing team metrics and surveys</li>
                  <li>You'll receive regular survey reminders to provide feedback on your team's productivity</li>
                </ol>
              </div>
              
              <p style="color: #666666; font-size: 14px; line-height: 1.6; margin-top: 30px;">
                If you didn't expect this invitation or have any questions, please contact your team administrator.
              </p>
              
              <p style="color: #333333; font-size: 15px; margin-top: 30px;">
                Best regards,<br>
                <strong>The SPACE Metrics Team</strong>
              </p>
            </div>
            
            <div style="background-color: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #e9ecef;">
              <p style="color: #6c757d; font-size: 12px; margin: 0;">
                © 2025 SPACE Metrics Tool. All rights reserved.
              </p>
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: "SPACE Metrics <onboarding@resend.dev>",
          to: [email],
          subject: emailSubject,
          html: emailHtml,
        }),
      });

      if (!resendResponse.ok) {
        const errorData = await resendResponse.json();
        console.error("Error sending email via Resend:", errorData);
      } else {
        console.log("Invitation email sent successfully");
      }
    } catch (emailError: any) {
      console.error("Error sending email:", emailError);
      // Don't fail the request if email fails, user is still invited
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        user: inviteData.user,
        isResend: isResend,
        message: isResend 
          ? "Password reset link sent successfully" 
          : "User invited successfully"
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("Error in invite-user function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});