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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      custom_workout_exercises: {
        Row: {
          custom_workout_id: string
          duration_seconds: number | null
          exercise_slug: string
          id: string
          repetitions: number | null
          rest_seconds: number | null
          sets: number | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          custom_workout_id: string
          duration_seconds?: number | null
          exercise_slug: string
          id?: string
          repetitions?: number | null
          rest_seconds?: number | null
          sets?: number | null
          sort_order: number
        }
        Update: {
          custom_workout_id?: string
          duration_seconds?: number | null
          exercise_slug?: string
          id?: string
          repetitions?: number | null
          rest_seconds?: number | null
          sets?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_workout_exercises_custom_workout_id_fkey"
            columns: ["custom_workout_id"]
            isOneToOne: false
            referencedRelation: "custom_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_workouts: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birth_year: number | null
          created_at: string
          current_weight_kg: number | null
          display_name: string | null
          fitness_goal: string | null
          fitness_level: string | null
          gender: string | null
          height_cm: number | null
          id: string
          target_weight_kg: number | null
          updated_at: string
          workouts_per_week: number | null
        }
        ComputedFields: never
        Insert: {
          birth_year?: number | null
          created_at?: string
          current_weight_kg?: number | null
          display_name?: string | null
          fitness_goal?: string | null
          fitness_level?: string | null
          gender?: string | null
          height_cm?: number | null
          id: string
          target_weight_kg?: number | null
          updated_at?: string
          workouts_per_week?: number | null
        }
        Update: {
          birth_year?: number | null
          created_at?: string
          current_weight_kg?: number | null
          display_name?: string | null
          fitness_goal?: string | null
          fitness_level?: string | null
          gender?: string | null
          height_cm?: number | null
          id?: string
          target_weight_kg?: number | null
          updated_at?: string
          workouts_per_week?: number | null
        }
        Relationships: []
      }
      program_day_exercises: {
        Row: {
          coaching_note: string | null
          duration_seconds: number | null
          exercise_slug: string
          id: string
          program_day_id: string
          repetitions: number | null
          rest_seconds: number | null
          sets: number | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          coaching_note?: string | null
          duration_seconds?: number | null
          exercise_slug: string
          id?: string
          program_day_id: string
          repetitions?: number | null
          rest_seconds?: number | null
          sets?: number | null
          sort_order: number
        }
        Update: {
          coaching_note?: string | null
          duration_seconds?: number | null
          exercise_slug?: string
          id?: string
          program_day_id?: string
          repetitions?: number | null
          rest_seconds?: number | null
          sets?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "program_day_exercises_program_day_id_fkey"
            columns: ["program_day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
        ]
      }
      program_days: {
        Row: {
          day_number: number
          id: string
          is_rest_day: boolean
          phase_id: string | null
          program_id: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          day_number: number
          id?: string
          is_rest_day?: boolean
          phase_id?: string | null
          program_id: string
          title?: string | null
        }
        Update: {
          day_number?: number
          id?: string
          is_rest_day?: boolean
          phase_id?: string | null
          program_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_days_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "program_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_days_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_phases: {
        Row: {
          id: string
          program_id: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          program_id: string
          sort_order: number
          title: string
        }
        Update: {
          id?: string
          program_id?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_phases_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_purchases: {
        Row: {
          amount_etb: number
          billing_country_code: string
          created_at: string
          currency_code: string
          id: string
          paid_at: string | null
          program_id: string
          provider: string | null
          provider_payment_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_etb: number
          billing_country_code?: string
          created_at?: string
          currency_code?: string
          id?: string
          paid_at?: string | null
          program_id: string
          provider?: string | null
          provider_payment_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_etb?: number
          billing_country_code?: string
          created_at?: string
          currency_code?: string
          id?: string
          paid_at?: string | null
          program_id?: string
          provider?: string | null
          provider_payment_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_purchases_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          access_tier: string
          allow_individual_purchase: boolean
          created_at: string
          description: string | null
          duration_days: number
          id: string
          individual_price_etb: number | null
          is_published: boolean
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_tier: string
          allow_individual_purchase?: boolean
          created_at?: string
          description?: string | null
          duration_days?: number
          id?: string
          individual_price_etb?: number | null
          is_published?: boolean
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          access_tier?: string
          allow_individual_purchase?: boolean
          created_at?: string
          description?: string | null
          duration_days?: number
          id?: string
          individual_price_etb?: number | null
          is_published?: boolean
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          amount_etb: number
          available_country_code: string
          code: string
          display_name: string
          is_active: boolean
          trial_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_etb: number
          available_country_code?: string
          code: string
          display_name: string
          is_active?: boolean
          trial_days?: number
          updated_at?: string
        }
        Update: {
          amount_etb?: number
          available_country_code?: string
          code?: string
          display_name?: string
          is_active?: boolean
          trial_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount_etb: number
          billing_country_code: string
          cancel_at_period_end: boolean
          created_at: string
          currency_code: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan_code: string
          provider: string | null
          provider_subscription_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_etb: number
          billing_country_code?: string
          cancel_at_period_end?: boolean
          created_at?: string
          currency_code?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_code: string
          provider?: string | null
          provider_subscription_id?: string | null
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_etb?: number
          billing_country_code?: string
          cancel_at_period_end?: boolean
          created_at?: string
          currency_code?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_code?: string
          provider?: string | null
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["code"]
          },
        ]
      }
      user_preferences: {
        Row: {
          autoplay_enabled: boolean
          created_at: string
          language_code: string
          preparation_seconds: number
          reminder_days: number[]
          reminder_enabled: boolean
          reminder_time: string | null
          rest_seconds: number
          timezone: string | null
          unit_system: string
          updated_at: string
          user_id: string
          vibration_enabled: boolean
          voice_coaching_enabled: boolean
          workout_mode: string
        }
        ComputedFields: never
        Insert: {
          autoplay_enabled?: boolean
          created_at?: string
          language_code?: string
          preparation_seconds?: number
          reminder_days?: number[]
          reminder_enabled?: boolean
          reminder_time?: string | null
          rest_seconds?: number
          timezone?: string | null
          unit_system?: string
          updated_at?: string
          user_id: string
          vibration_enabled?: boolean
          voice_coaching_enabled?: boolean
          workout_mode?: string
        }
        Update: {
          autoplay_enabled?: boolean
          created_at?: string
          language_code?: string
          preparation_seconds?: number
          reminder_days?: number[]
          reminder_enabled?: boolean
          reminder_time?: string | null
          rest_seconds?: number
          timezone?: string | null
          unit_system?: string
          updated_at?: string
          user_id?: string
          vibration_enabled?: boolean
          voice_coaching_enabled?: boolean
          workout_mode?: string
        }
        Relationships: []
      }
      user_program_enrollments: {
        Row: {
          completed_at: string | null
          created_at: string
          current_day: number
          id: string
          program_id: string
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_day?: number
          id?: string
          program_id: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_day?: number
          id?: string
          program_id?: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_program_enrollments_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      weight_logs: {
        Row: {
          created_at: string
          id: string
          recorded_at: string
          user_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recorded_at?: string
          user_id: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          id?: string
          recorded_at?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      workout_session_exercises: {
        Row: {
          completed_duration_seconds: number | null
          completed_repetitions: number | null
          completed_sets: number | null
          exercise_slug: string
          id: string
          session_id: string
          skipped: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          completed_duration_seconds?: number | null
          completed_repetitions?: number | null
          completed_sets?: number | null
          exercise_slug: string
          id?: string
          session_id: string
          skipped?: boolean
          sort_order: number
        }
        Update: {
          completed_duration_seconds?: number | null
          completed_repetitions?: number | null
          completed_sets?: number | null
          exercise_slug?: string
          id?: string
          session_id?: string
          skipped?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_session_exercises_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          custom_workout_id: string | null
          duration_seconds: number | null
          enrollment_id: string | null
          feeling: string | null
          id: string
          notes: string | null
          program_day_id: string | null
          started_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          custom_workout_id?: string | null
          duration_seconds?: number | null
          enrollment_id?: string | null
          feeling?: string | null
          id?: string
          notes?: string | null
          program_day_id?: string | null
          started_at?: string
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          custom_workout_id?: string | null
          duration_seconds?: number | null
          enrollment_id?: string | null
          feeling?: string | null
          id?: string
          notes?: string | null
          program_day_id?: string | null
          started_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_custom_workout_id_fkey"
            columns: ["custom_workout_id"]
            isOneToOne: false
            referencedRelation: "custom_workouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "user_program_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_program_day_id_fkey"
            columns: ["program_day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_program: { Args: { p_program_id: string }; Returns: boolean }
      record_app_activity: { Args: Record<string, never>; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
