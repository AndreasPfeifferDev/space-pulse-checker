export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      anonymous_links: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          link_token: string
          team_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          link_token: string
          team_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          link_token?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anonymous_links_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_anonymous_links_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_metrics: {
        Row: {
          bugs_fixed: number | null
          code_quality_score: number | null
          code_reviews_count: number | null
          commits_count: number | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deployments_count: number | null
          id: string
          notes: string | null
          pull_requests_count: number | null
          sprint_date: string
          story_points_completed: number | null
          tasks_completed: number | null
          team_id: string
          updated_at: string
        }
        Insert: {
          bugs_fixed?: number | null
          code_quality_score?: number | null
          code_reviews_count?: number | null
          commits_count?: number | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deployments_count?: number | null
          id?: string
          notes?: string | null
          pull_requests_count?: number | null
          sprint_date?: string
          story_points_completed?: number | null
          tasks_completed?: number | null
          team_id: string
          updated_at?: string
        }
        Update: {
          bugs_fixed?: number | null
          code_quality_score?: number | null
          code_reviews_count?: number | null
          commits_count?: number | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deployments_count?: number | null
          id?: string
          notes?: string | null
          pull_requests_count?: number | null
          sprint_date?: string
          story_points_completed?: number | null
          tasks_completed?: number | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_manual_metrics_created_by"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_manual_metrics_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_metrics_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          invitation_accepted_at: string | null
          invitation_sent_at: string | null
          organization_id: string | null
          preferences: Json | null
          team_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          invitation_accepted_at?: string | null
          invitation_sent_at?: string | null
          organization_id?: string | null
          preferences?: Json | null
          team_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invitation_accepted_at?: string | null
          invitation_sent_at?: string | null
          organization_id?: string | null
          preferences?: Json | null
          team_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_profiles_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      space_recommendation_history: {
        Row: {
          feedback_notes: string | null
          id: string
          recommendation_id: string | null
          shown_at: string | null
          team_id: string | null
          was_helpful: boolean | null
        }
        Insert: {
          feedback_notes?: string | null
          id?: string
          recommendation_id?: string | null
          shown_at?: string | null
          team_id?: string | null
          was_helpful?: boolean | null
        }
        Update: {
          feedback_notes?: string | null
          id?: string
          recommendation_id?: string | null
          shown_at?: string | null
          team_id?: string | null
          was_helpful?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_recommendation_history_recommendation"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "space_recommendations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_recommendation_history_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_recommendation_history_recommendation_id_fkey"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "space_recommendations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_recommendation_history_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      space_recommendations: {
        Row: {
          action_items_de: Json | null
          action_items_en: Json | null
          category: string
          created_at: string | null
          description_de: string
          description_en: string
          dimension: string
          id: string
          is_active: boolean | null
          priority: number | null
          score_range_max: number
          score_range_min: number
          severity_level: string
          title_de: string
          title_en: string
          updated_at: string | null
        }
        Insert: {
          action_items_de?: Json | null
          action_items_en?: Json | null
          category: string
          created_at?: string | null
          description_de: string
          description_en: string
          dimension: string
          id?: string
          is_active?: boolean | null
          priority?: number | null
          score_range_max: number
          score_range_min: number
          severity_level: string
          title_de: string
          title_en: string
          updated_at?: string | null
        }
        Update: {
          action_items_de?: Json | null
          action_items_en?: Json | null
          category?: string
          created_at?: string | null
          description_de?: string
          description_en?: string
          dimension?: string
          id?: string
          is_active?: boolean | null
          priority?: number | null
          score_range_max?: number
          score_range_min?: number
          severity_level?: string
          title_de?: string
          title_en?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      sprint_action_item_comments: {
        Row: {
          action_item_id: string
          comment_text: string
          created_at: string | null
          id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          action_item_id: string
          comment_text: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          action_item_id?: string
          comment_text?: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_comments_action_item"
            columns: ["action_item_id"]
            isOneToOne: false
            referencedRelation: "sprint_action_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_comments_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_item_comments_action_item_id_fkey"
            columns: ["action_item_id"]
            isOneToOne: false
            referencedRelation: "sprint_action_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_item_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sprint_action_item_reminders: {
        Row: {
          action_item_id: string
          created_at: string | null
          created_by: string
          error_message: string | null
          id: string
          recipient_id: string
          reminder_type: string
          scheduled_for: string
          sent_at: string | null
          status: string | null
        }
        Insert: {
          action_item_id: string
          created_at?: string | null
          created_by: string
          error_message?: string | null
          id?: string
          recipient_id: string
          reminder_type: string
          scheduled_for: string
          sent_at?: string | null
          status?: string | null
        }
        Update: {
          action_item_id?: string
          created_at?: string | null
          created_by?: string
          error_message?: string | null
          id?: string
          recipient_id?: string
          reminder_type?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_reminders_action_item"
            columns: ["action_item_id"]
            isOneToOne: false
            referencedRelation: "sprint_action_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_reminders_created_by"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_reminders_recipient"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_item_reminders_action_item_id_fkey"
            columns: ["action_item_id"]
            isOneToOne: false
            referencedRelation: "sprint_action_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_item_reminders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_item_reminders_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sprint_action_items: {
        Row: {
          actual_effort_hours: number | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_to: string | null
          completed_at: string | null
          completed_by: string | null
          completion_notes: string | null
          created_at: string | null
          created_by: string
          deleted_at: string | null
          description_de: string | null
          description_en: string | null
          due_date: string | null
          estimated_effort_hours: number | null
          id: string
          priority: string | null
          recommendation_id: string | null
          space_dimension: string | null
          space_score: number | null
          sprint_date: string
          status: string | null
          team_id: string
          title_de: string
          title_en: string
          updated_at: string | null
        }
        Insert: {
          actual_effort_hours?: number | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_notes?: string | null
          created_at?: string | null
          created_by: string
          deleted_at?: string | null
          description_de?: string | null
          description_en?: string | null
          due_date?: string | null
          estimated_effort_hours?: number | null
          id?: string
          priority?: string | null
          recommendation_id?: string | null
          space_dimension?: string | null
          space_score?: number | null
          sprint_date: string
          status?: string | null
          team_id: string
          title_de: string
          title_en: string
          updated_at?: string | null
        }
        Update: {
          actual_effort_hours?: number | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_notes?: string | null
          created_at?: string | null
          created_by?: string
          deleted_at?: string | null
          description_de?: string | null
          description_en?: string | null
          due_date?: string | null
          estimated_effort_hours?: number | null
          id?: string
          priority?: string | null
          recommendation_id?: string | null
          space_dimension?: string | null
          space_score?: number | null
          sprint_date?: string
          status?: string | null
          team_id?: string
          title_de?: string
          title_en?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_sprint_action_items_assigned_by"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_sprint_action_items_assigned_to"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_sprint_action_items_completed_by"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_sprint_action_items_created_by"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_sprint_action_items_recommendation"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "space_recommendations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_sprint_action_items_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_items_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_items_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_items_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_items_recommendation_id_fkey"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "space_recommendations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_action_items_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      sprint_completions: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          completed_items: number
          completion_rate: number | null
          id: string
          improvement_percentage: number | null
          retrospective_notes: string | null
          space_score_after: Json | null
          space_score_before: Json | null
          sprint_date: string
          team_id: string
          total_items: number
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          completed_items?: number
          completion_rate?: number | null
          id?: string
          improvement_percentage?: number | null
          retrospective_notes?: string | null
          space_score_after?: Json | null
          space_score_before?: Json | null
          sprint_date: string
          team_id: string
          total_items?: number
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          completed_items?: number
          completion_rate?: number | null
          id?: string
          improvement_percentage?: number | null
          retrospective_notes?: string | null
          space_score_after?: Json | null
          space_score_before?: Json | null
          sprint_date?: string
          team_id?: string
          total_items?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_sprint_completions_completed_by"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_sprint_completions_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_completions_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_completions_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          collaboration_quality: number
          comments: string | null
          communication_effectiveness: number | null
          created_at: string
          deleted_at: string | null
          id: string
          information_accessibility: number | null
          link_token: string | null
          meeting_efficiency: number | null
          metadata: Json | null
          satisfaction_score: number
          sprint_date: string
          team_id: string
          tool_effectiveness: number | null
          user_id: string | null
          wellbeing_score: number
          workflow_efficiency: number | null
        }
        Insert: {
          collaboration_quality: number
          comments?: string | null
          communication_effectiveness?: number | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          information_accessibility?: number | null
          link_token?: string | null
          meeting_efficiency?: number | null
          metadata?: Json | null
          satisfaction_score: number
          sprint_date?: string
          team_id: string
          tool_effectiveness?: number | null
          user_id?: string | null
          wellbeing_score: number
          workflow_efficiency?: number | null
        }
        Update: {
          collaboration_quality?: number
          comments?: string | null
          communication_effectiveness?: number | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          information_accessibility?: number | null
          link_token?: string | null
          meeting_efficiency?: number | null
          metadata?: Json | null
          satisfaction_score?: number
          sprint_date?: string
          team_id?: string
          tool_effectiveness?: number | null
          user_id?: string | null
          wellbeing_score?: number
          workflow_efficiency?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_survey_responses_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_survey_responses_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          created_at: string
          id: string
          setting_key: string
          setting_value: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          setting_key: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      team_join_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          is_active: boolean
          max_uses: number | null
          role: Database["public"]["Enums"]["app_role"]
          team_id: string
          times_used: number
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          is_active?: boolean
          max_uses?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          team_id: string
          times_used?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          is_active?: boolean
          max_uses?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          team_id?: string
          times_used?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_join_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_join_codes_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string | null
          settings: Json | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id?: string | null
          settings?: Json | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string | null
          settings?: Json | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      execute_validation_query: { Args: { query_text: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
