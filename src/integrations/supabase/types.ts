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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      adhd_assessments: {
        Row: {
          ai_report: string | null
          completed_by: string
          created_at: string
          id: string
          instrument: string
          raw_responses: NonNullable<Json>
          scores: NonNullable<Json>
          severity: string | null
          subject_age: number | null
          subtype: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_report?: string | null
          completed_by?: string
          created_at?: string
          id?: string
          instrument: string
          raw_responses?: NonNullable<Json>
          scores?: NonNullable<Json>
          severity?: string | null
          subject_age?: number | null
          subtype?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_report?: string | null
          completed_by?: string
          created_at?: string
          id?: string
          instrument?: string
          raw_responses?: NonNullable<Json>
          scores?: NonNullable<Json>
          severity?: string | null
          subject_age?: number | null
          subtype?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      adhd_daily_reports: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          overall_rating: number | null
          report_date: string
          targets: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          overall_rating?: number | null
          report_date?: string
          targets?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          overall_rating?: number | null
          report_date?: string
          targets?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      adhd_day_reports: {
        Row: {
          ai_report: string | null
          created_at: string
          day_id: string
          id: string
          metrics: Json | null
          program_id: string
          recommendations: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_report?: string | null
          created_at?: string
          day_id: string
          id?: string
          metrics?: Json | null
          program_id: string
          recommendations?: string | null
          user_id: string
        }
        Update: {
          ai_report?: string | null
          created_at?: string
          day_id?: string
          id?: string
          metrics?: Json | null
          program_id?: string
          recommendations?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "adhd_day_reports_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "adhd_program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adhd_day_reports_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "adhd_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      adhd_diagnostic_reports: {
        Row: {
          ai_report: string | null
          battery_session_ids: string[]
          child_profile_id: string | null
          created_at: string
          dsm_category: string | null
          id: string
          metrics: NonNullable<Json>
          recommendations: Json | null
          screening_id: string | null
          share_token: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_report?: string | null
          battery_session_ids?: string[]
          child_profile_id?: string | null
          created_at?: string
          dsm_category?: string | null
          id?: string
          metrics?: NonNullable<Json>
          recommendations?: Json | null
          screening_id?: string | null
          share_token?: string | null
          user_id: string
        }
        Update: {
          ai_report?: string | null
          battery_session_ids?: string[]
          child_profile_id?: string | null
          created_at?: string
          dsm_category?: string | null
          id?: string
          metrics?: NonNullable<Json>
          recommendations?: Json | null
          screening_id?: string | null
          share_token?: string | null
          user_id?: string
        }
        Relationships: []
      }
      adhd_game_sessions: {
        Row: {
          child_profile_id: string | null
          created_at: string
          difficulty: number | null
          duration_ms: number | null
          ended_at: string | null
          events: NonNullable<Json>
          game_key: string
          id: string
          metrics: NonNullable<Json>
          mode: string
          program_game_id: string | null
          score: number | null
          started_at: string
          summary: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          child_profile_id?: string | null
          created_at?: string
          difficulty?: number | null
          duration_ms?: number | null
          ended_at?: string | null
          events?: NonNullable<Json>
          game_key: string
          id?: string
          metrics?: NonNullable<Json>
          mode?: string
          program_game_id?: string | null
          score?: number | null
          started_at?: string
          summary?: NonNullable<Json>
          user_id: string
        }
        Update: {
          child_profile_id?: string | null
          created_at?: string
          difficulty?: number | null
          duration_ms?: number | null
          ended_at?: string | null
          events?: NonNullable<Json>
          game_key?: string
          id?: string
          metrics?: NonNullable<Json>
          mode?: string
          program_game_id?: string | null
          score?: number | null
          started_at?: string
          summary?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      adhd_interventions: {
        Row: {
          active: boolean
          category: string
          created_at: string
          details: NonNullable<Json>
          ended_at: string | null
          id: string
          started_at: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          details?: NonNullable<Json>
          ended_at?: string | null
          id?: string
          started_at?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          details?: NonNullable<Json>
          ended_at?: string | null
          id?: string
          started_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      adhd_neuro_tests: {
        Row: {
          created_at: string
          duration_seconds: number
          id: string
          metrics: NonNullable<Json>
          test_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds?: number
          id?: string
          metrics?: NonNullable<Json>
          test_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          id?: string
          metrics?: NonNullable<Json>
          test_type?: string
          user_id?: string
        }
        Relationships: []
      }
      adhd_program_days: {
        Row: {
          created_at: string
          day_index: number
          id: string
          program_id: string
          scheduled_for: string | null
          status: string
          summary: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_index: number
          id?: string
          program_id: string
          scheduled_for?: string | null
          status?: string
          summary?: Json | null
        }
        Update: {
          created_at?: string
          day_index?: number
          id?: string
          program_id?: string
          scheduled_for?: string | null
          status?: string
          summary?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "adhd_program_days_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "adhd_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      adhd_program_games: {
        Row: {
          best_score: number | null
          completed: boolean
          created_at: string
          day_id: string
          description: string | null
          game_key: string
          id: string
          order_index: number
          params: Json | null
          target_metric: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          best_score?: number | null
          completed?: boolean
          created_at?: string
          day_id: string
          description?: string | null
          game_key: string
          id?: string
          order_index?: number
          params?: Json | null
          target_metric?: string | null
          title?: string | null
        }
        Update: {
          best_score?: number | null
          completed?: boolean
          created_at?: string
          day_id?: string
          description?: string | null
          game_key?: string
          id?: string
          order_index?: number
          params?: Json | null
          target_metric?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "adhd_program_games_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "adhd_program_days"
            referencedColumns: ["id"]
          },
        ]
      }
      adhd_programs: {
        Row: {
          ai_plan: Json | null
          child_age: number | null
          child_name: string | null
          child_profile_id: string | null
          created_at: string
          daily_minutes: number | null
          focus_areas: string[] | null
          id: string
          share_token: string | null
          status: string
          updated_at: string
          user_id: string
          weeks: number
        }
        ComputedFields: never
        Insert: {
          ai_plan?: Json | null
          child_age?: number | null
          child_name?: string | null
          child_profile_id?: string | null
          created_at?: string
          daily_minutes?: number | null
          focus_areas?: string[] | null
          id?: string
          share_token?: string | null
          status?: string
          updated_at?: string
          user_id: string
          weeks?: number
        }
        Update: {
          ai_plan?: Json | null
          child_age?: number | null
          child_name?: string | null
          child_profile_id?: string | null
          created_at?: string
          daily_minutes?: number | null
          focus_areas?: string[] | null
          id?: string
          share_token?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          weeks?: number
        }
        Relationships: []
      }
      adhd_training_sessions: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          duration_seconds: number
          exercise: string
          id: string
          level: number
          score: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          duration_seconds?: number
          exercise: string
          id?: string
          level?: number
          score?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          duration_seconds?: number
          exercise?: string
          id?: string
          level?: number
          score?: number | null
          user_id?: string
        }
        Relationships: []
      }
      admin_audit_logs: {
        Row: {
          action: string
          created_at: string | null
          description: string
          id: string
          metadata: Json | null
          module: string
          severity: string | null
          user_info: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          description: string
          id?: string
          metadata?: Json | null
          module: string
          severity?: string | null
          user_info?: Json | null
        }
        Update: {
          action?: string
          created_at?: string | null
          description?: string
          id?: string
          metadata?: Json | null
          module?: string
          severity?: string | null
          user_info?: Json | null
        }
        Relationships: []
      }
      admin_brain_memory: {
        Row: {
          created_at: string
          created_by: string | null
          fact: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          fact: string
          id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          fact?: string
          id?: string
        }
        Relationships: []
      }
      admin_teacher_access: {
        Row: {
          access_level: Database["public"]["Enums"]["admin_teacher_access_level"]
          created_at: string
          created_by: string | null
          email: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_level?: Database["public"]["Enums"]["admin_teacher_access_level"]
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          user_id?: string | null
        }
        Update: {
          access_level?: Database["public"]["Enums"]["admin_teacher_access_level"]
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ai_builder_conversations: {
        Row: {
          code_changes: Json | null
          content: string
          created_at: string | null
          id: string
          project_id: string | null
          role: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          code_changes?: Json | null
          content: string
          created_at?: string | null
          id?: string
          project_id?: string | null
          role: string
          tenant_id?: string | null
        }
        Update: {
          code_changes?: Json | null
          content?: string
          created_at?: string | null
          id?: string
          project_id?: string | null
          role?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_builder_conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_builder_conversations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_builder_files: {
        Row: {
          content: string
          created_at: string | null
          file_name: string
          file_path: string
          file_type: string
          id: string
          project_id: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          file_name: string
          file_path: string
          file_type: string
          id?: string
          project_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          file_name?: string
          file_path?: string
          file_type?: string
          id?: string
          project_id?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_builder_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_builder_files_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_builder_projects: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_published: boolean | null
          project_type: string | null
          publish_slug: string | null
          settings: Json | null
          supabase_anon_key: string | null
          supabase_connected: boolean | null
          supabase_url: string | null
          tenant_id: string | null
          thumbnail: string | null
          title: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          project_type?: string | null
          publish_slug?: string | null
          settings?: Json | null
          supabase_anon_key?: string | null
          supabase_connected?: boolean | null
          supabase_url?: string | null
          tenant_id?: string | null
          thumbnail?: string | null
          title: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          project_type?: string | null
          publish_slug?: string | null
          settings?: Json | null
          supabase_anon_key?: string | null
          supabase_connected?: boolean | null
          supabase_url?: string | null
          tenant_id?: string | null
          thumbnail?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_builder_projects_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_exam_packages: {
        Row: {
          academic_year: string | null
          created_at: string | null
          created_by: string | null
          duration_minutes: number | null
          exam_data: NonNullable<Json>
          exam_title: string
          grade_level: string
          id: string
          registration_config: Json | null
          school_name: string | null
          source_document_name: string | null
          subject: string
          topic: string
          total_marks: number | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          created_at?: string | null
          created_by?: string | null
          duration_minutes?: number | null
          exam_data: NonNullable<Json>
          exam_title: string
          grade_level: string
          id: string
          registration_config?: Json | null
          school_name?: string | null
          source_document_name?: string | null
          subject: string
          topic: string
          total_marks?: number | null
        }
        Update: {
          academic_year?: string | null
          created_at?: string | null
          created_by?: string | null
          duration_minutes?: number | null
          exam_data?: NonNullable<Json>
          exam_title?: string
          grade_level?: string
          id?: string
          registration_config?: Json | null
          school_name?: string | null
          source_document_name?: string | null
          subject?: string
          topic?: string
          total_marks?: number | null
        }
        Relationships: []
      }
      ai_exam_submissions: {
        Row: {
          answers: NonNullable<Json>
          exam_id: string
          id: string
          percentage: number
          school_name: string | null
          score: number
          seat_number: string | null
          section: string | null
          student_class: string | null
          student_name: string
          submitted_at: string | null
          time_taken_minutes: number | null
          total_possible: number
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          exam_id: string
          id: string
          percentage: number
          school_name?: string | null
          score: number
          seat_number?: string | null
          section?: string | null
          student_class?: string | null
          student_name: string
          submitted_at?: string | null
          time_taken_minutes?: number | null
          total_possible: number
        }
        Update: {
          answers?: NonNullable<Json>
          exam_id?: string
          id?: string
          percentage?: number
          school_name?: string | null
          score?: number
          seat_number?: string | null
          section?: string | null
          student_class?: string | null
          student_name?: string
          submitted_at?: string | null
          time_taken_minutes?: number | null
          total_possible?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_exam_submissions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "ai_exam_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_log: {
        Row: {
          chars: number
          cost_usd: number
          created_at: string
          fn: string
          id: number
          kind: string
          model: string | null
          provider: string | null
          tokens_in: number
          tokens_out: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          chars?: number
          cost_usd?: number
          created_at?: string
          fn: string
          id?: number
          kind?: string
          model?: string | null
          provider?: string | null
          tokens_in?: number
          tokens_out?: number
          user_id?: string | null
        }
        Update: {
          chars?: number
          cost_usd?: number
          created_at?: string
          fn?: string
          id?: number
          kind?: string
          model?: string | null
          provider?: string | null
          tokens_in?: number
          tokens_out?: number
          user_id?: string | null
        }
        Relationships: []
      }
      art_project_comments: {
        Row: {
          comment: string
          created_at: string
          id: string
          project_id: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          id?: string
          project_id: string
          user_id: string
          username: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          project_id?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "art_project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "art_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      art_project_likes: {
        Row: {
          created_at: string
          id: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "art_project_likes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "art_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      art_projects: {
        Row: {
          artist_name: string
          created_at: string
          description: string
          id: string
          image_url: string
          likes_count: number | null
          project_title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artist_name: string
          created_at?: string
          description: string
          id?: string
          image_url: string
          likes_count?: number | null
          project_title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          artist_name?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string
          likes_count?: number | null
          project_title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      artists: {
        Row: {
          art_style: string | null
          biography: string
          birth_year: string | null
          created_at: string
          death_year: string | null
          famous_works: string[] | null
          id: string
          image_url: string | null
          name: string
          nationality: string | null
        }
        ComputedFields: never
        Insert: {
          art_style?: string | null
          biography: string
          birth_year?: string | null
          created_at?: string
          death_year?: string | null
          famous_works?: string[] | null
          id?: string
          image_url?: string | null
          name: string
          nationality?: string | null
        }
        Update: {
          art_style?: string | null
          biography?: string
          birth_year?: string | null
          created_at?: string
          death_year?: string | null
          famous_works?: string[] | null
          id?: string
          image_url?: string | null
          name?: string
          nationality?: string | null
        }
        Relationships: []
      }
      assignment_status: {
        Row: {
          assignment_id: string
          confirmed_at: string | null
          confirmed_by: string | null
          done_at: string
          student_user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          done_at?: string
          student_user_id: string
        }
        Update: {
          assignment_id?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          done_at?: string
          student_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_status_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "class_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      autism_child_profiles: {
        Row: {
          age_track: string | null
          age_years: number | null
          child_name: string
          cognitive_profile: string | null
          created_at: string
          functional_profile: string | null
          id: string
          intake_answers: Json | null
          last_report: Json | null
          parent_email: string | null
          parent_name: string | null
          parent_phone: string | null
          support_level: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age_track?: string | null
          age_years?: number | null
          child_name: string
          cognitive_profile?: string | null
          created_at?: string
          functional_profile?: string | null
          id?: string
          intake_answers?: Json | null
          last_report?: Json | null
          parent_email?: string | null
          parent_name?: string | null
          parent_phone?: string | null
          support_level?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age_track?: string | null
          age_years?: number | null
          child_name?: string
          cognitive_profile?: string | null
          created_at?: string
          functional_profile?: string | null
          id?: string
          intake_answers?: Json | null
          last_report?: Json | null
          parent_email?: string | null
          parent_name?: string | null
          parent_phone?: string | null
          support_level?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      autism_day_reports: {
        Row: {
          day_id: string
          generated_at: string
          id: string
          improvement_by_game: Json | null
          raw: Json | null
          recommendations_ar: Json | null
          score: number | null
          strengths_ar: Json | null
          summary_ar: string | null
          user_id: string
          weaknesses_ar: Json | null
        }
        ComputedFields: never
        Insert: {
          day_id: string
          generated_at?: string
          id?: string
          improvement_by_game?: Json | null
          raw?: Json | null
          recommendations_ar?: Json | null
          score?: number | null
          strengths_ar?: Json | null
          summary_ar?: string | null
          user_id: string
          weaknesses_ar?: Json | null
        }
        Update: {
          day_id?: string
          generated_at?: string
          id?: string
          improvement_by_game?: Json | null
          raw?: Json | null
          recommendations_ar?: Json | null
          score?: number | null
          strengths_ar?: Json | null
          summary_ar?: string | null
          user_id?: string
          weaknesses_ar?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "autism_day_reports_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: true
            referencedRelation: "autism_program_days"
            referencedColumns: ["id"]
          },
        ]
      }
      autism_email_log: {
        Row: {
          child_profile_id: string | null
          created_at: string
          error: string | null
          id: string
          kind: string
          metadata: Json | null
          provider_message_id: string | null
          recipient_email: string
          status: string
          subject: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          child_profile_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          kind: string
          metadata?: Json | null
          provider_message_id?: string | null
          recipient_email: string
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          child_profile_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          metadata?: Json | null
          provider_message_id?: string | null
          recipient_email?: string
          status?: string
          subject?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      autism_game_moves: {
        Row: {
          created_at: string
          event_type: string
          id: string
          is_correct: boolean | null
          payload: Json | null
          program_game_id: string | null
          session_id: string | null
          t_ms: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          is_correct?: boolean | null
          payload?: Json | null
          program_game_id?: string | null
          session_id?: string | null
          t_ms?: number
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          is_correct?: boolean | null
          payload?: Json | null
          program_game_id?: string | null
          session_id?: string | null
          t_ms?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "autism_game_moves_program_game_id_fkey"
            columns: ["program_game_id"]
            isOneToOne: false
            referencedRelation: "autism_program_games"
            referencedColumns: ["id"]
          },
        ]
      }
      autism_game_sessions: {
        Row: {
          abandoned: boolean | null
          accuracy: number | null
          child_profile_id: string | null
          created_at: string
          day_id: string | null
          difficulty: string | null
          duration_sec: number | null
          id: string
          move_count: number | null
          notes: string | null
          plan_id: string | null
          program_game_id: string | null
          program_id: string | null
          raw_metrics: Json | null
          stage: number | null
          template_id: string
          time_to_first_action_ms: number | null
          user_id: string
          wrong_attempts: number | null
        }
        ComputedFields: never
        Insert: {
          abandoned?: boolean | null
          accuracy?: number | null
          child_profile_id?: string | null
          created_at?: string
          day_id?: string | null
          difficulty?: string | null
          duration_sec?: number | null
          id?: string
          move_count?: number | null
          notes?: string | null
          plan_id?: string | null
          program_game_id?: string | null
          program_id?: string | null
          raw_metrics?: Json | null
          stage?: number | null
          template_id: string
          time_to_first_action_ms?: number | null
          user_id: string
          wrong_attempts?: number | null
        }
        Update: {
          abandoned?: boolean | null
          accuracy?: number | null
          child_profile_id?: string | null
          created_at?: string
          day_id?: string | null
          difficulty?: string | null
          duration_sec?: number | null
          id?: string
          move_count?: number | null
          notes?: string | null
          plan_id?: string | null
          program_game_id?: string | null
          program_id?: string | null
          raw_metrics?: Json | null
          stage?: number | null
          template_id?: string
          time_to_first_action_ms?: number | null
          user_id?: string
          wrong_attempts?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "autism_game_sessions_child_profile_id_fkey"
            columns: ["child_profile_id"]
            isOneToOne: false
            referencedRelation: "autism_child_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autism_game_sessions_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "autism_program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autism_game_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "autism_therapy_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autism_game_sessions_program_game_id_fkey"
            columns: ["program_game_id"]
            isOneToOne: false
            referencedRelation: "autism_program_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autism_game_sessions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "autism_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      autism_program_days: {
        Row: {
          created_at: string
          day_index: number
          focus_skill_ar: string | null
          id: string
          program_id: string
          rationale_ar: string | null
          theme_ar: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_index: number
          focus_skill_ar?: string | null
          id?: string
          program_id: string
          rationale_ar?: string | null
          theme_ar?: string | null
        }
        Update: {
          created_at?: string
          day_index?: number
          focus_skill_ar?: string | null
          id?: string
          program_id?: string
          rationale_ar?: string | null
          theme_ar?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "autism_program_days_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "autism_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      autism_program_games: {
        Row: {
          adaptations_ar: Json | null
          ai_config: Json | null
          created_at: string
          day_id: string
          difficulty: string | null
          duration_sec: number | null
          id: string
          instructions_ar: string | null
          order_index: number
          success_criteria_ar: string | null
          target_skill_ar: string | null
          template_id: string
          title_ar: string
        }
        ComputedFields: never
        Insert: {
          adaptations_ar?: Json | null
          ai_config?: Json | null
          created_at?: string
          day_id: string
          difficulty?: string | null
          duration_sec?: number | null
          id?: string
          instructions_ar?: string | null
          order_index: number
          success_criteria_ar?: string | null
          target_skill_ar?: string | null
          template_id: string
          title_ar: string
        }
        Update: {
          adaptations_ar?: Json | null
          ai_config?: Json | null
          created_at?: string
          day_id?: string
          difficulty?: string | null
          duration_sec?: number | null
          id?: string
          instructions_ar?: string | null
          order_index?: number
          success_criteria_ar?: string | null
          target_skill_ar?: string | null
          template_id?: string
          title_ar?: string
        }
        Relationships: [
          {
            foreignKeyName: "autism_program_games_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "autism_program_days"
            referencedColumns: ["id"]
          },
        ]
      }
      autism_programs: {
        Row: {
          child_profile_id: string
          created_at: string
          id: string
          share_token: string
          start_date: string
          status: string
          summary_ar: string | null
          title_ar: string | null
          total_days: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          child_profile_id: string
          created_at?: string
          id?: string
          share_token?: string
          start_date?: string
          status?: string
          summary_ar?: string | null
          title_ar?: string | null
          total_days?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          child_profile_id?: string
          created_at?: string
          id?: string
          share_token?: string
          start_date?: string
          status?: string
          summary_ar?: string | null
          title_ar?: string | null
          total_days?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "autism_programs_child_profile_id_fkey"
            columns: ["child_profile_id"]
            isOneToOne: false
            referencedRelation: "autism_child_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      autism_therapy_plans: {
        Row: {
          child_profile_id: string | null
          created_at: string
          id: string
          plan: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          child_profile_id?: string | null
          created_at?: string
          id?: string
          plan: NonNullable<Json>
          user_id: string
        }
        Update: {
          child_profile_id?: string | null
          created_at?: string
          id?: string
          plan?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "autism_therapy_plans_child_profile_id_fkey"
            columns: ["child_profile_id"]
            isOneToOne: false
            referencedRelation: "autism_child_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blind_eye_emergency_contacts: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          name: string
          phone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          name: string
          phone: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          name?: string
          phone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      blind_eye_user_prefs: {
        Row: {
          created_at: string
          detail_level: string
          disclaimer_accepted: boolean
          haptics_enabled: boolean
          id: string
          onboarding_completed: boolean
          preferred_ear: string
          updated_at: string
          user_id: string
          walking_speed: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail_level?: string
          disclaimer_accepted?: boolean
          haptics_enabled?: boolean
          id?: string
          onboarding_completed?: boolean
          preferred_ear?: string
          updated_at?: string
          user_id: string
          walking_speed?: string
        }
        Update: {
          created_at?: string
          detail_level?: string
          disclaimer_accepted?: boolean
          haptics_enabled?: boolean
          id?: string
          onboarding_completed?: boolean
          preferred_ear?: string
          updated_at?: string
          user_id?: string
          walking_speed?: string
        }
        Relationships: []
      }
      bridge_conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          parent_user_id: string
          student_user_id: string
          teacher_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          parent_user_id: string
          student_user_id: string
          teacher_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          parent_user_id?: string
          student_user_id?: string
          teacher_user_id?: string
        }
        Relationships: []
      }
      bridge_devices: {
        Row: {
          auth_hash: string
          created_at: string
          id: string
          info: NonNullable<Json>
          last_seen_at: string | null
          name: string
          revoked: boolean
        }
        ComputedFields: never
        Insert: {
          auth_hash: string
          created_at?: string
          id?: string
          info?: NonNullable<Json>
          last_seen_at?: string | null
          name: string
          revoked?: boolean
        }
        Update: {
          auth_hash?: string
          created_at?: string
          id?: string
          info?: NonNullable<Json>
          last_seen_at?: string | null
          name?: string
          revoked?: boolean
        }
        Relationships: []
      }
      bridge_job_chunks: {
        Row: {
          created_at: string
          data: string
          id: number
          job_id: string
          stream: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          id?: number
          job_id: string
          stream: string
        }
        Update: {
          created_at?: string
          data?: string
          id?: number
          job_id?: string
          stream?: string
        }
        Relationships: [
          {
            foreignKeyName: "bridge_job_chunks_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "bridge_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      bridge_jobs: {
        Row: {
          awaiting_input: boolean
          claude_session: string | null
          cost_usd: number | null
          created_at: string
          device_id: string
          error: string | null
          exit_code: number | null
          finished_at: string | null
          id: string
          input: string
          is_principal: boolean
          issued_at: number
          kind: string
          limits: Json | null
          log_id: number | null
          pending_input: string | null
          project: string
          resume_session: string | null
          session_id: string
          signature: string
          started_at: string | null
          status: string
          tokens_estimated: boolean
          tokens_in: number | null
          tokens_out: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awaiting_input?: boolean
          claude_session?: string | null
          cost_usd?: number | null
          created_at?: string
          device_id: string
          error?: string | null
          exit_code?: number | null
          finished_at?: string | null
          id: string
          input: string
          is_principal: boolean
          issued_at: number
          kind: string
          limits?: Json | null
          log_id?: number | null
          pending_input?: string | null
          project?: string
          resume_session?: string | null
          session_id: string
          signature: string
          started_at?: string | null
          status?: string
          tokens_estimated?: boolean
          tokens_in?: number | null
          tokens_out?: number | null
          user_id: string
        }
        Update: {
          awaiting_input?: boolean
          claude_session?: string | null
          cost_usd?: number | null
          created_at?: string
          device_id?: string
          error?: string | null
          exit_code?: number | null
          finished_at?: string | null
          id?: string
          input?: string
          is_principal?: boolean
          issued_at?: number
          kind?: string
          limits?: Json | null
          log_id?: number | null
          pending_input?: string | null
          project?: string
          resume_session?: string | null
          session_id?: string
          signature?: string
          started_at?: string | null
          status?: string
          tokens_estimated?: boolean
          tokens_in?: number | null
          tokens_out?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bridge_jobs_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "bridge_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bridge_jobs_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "terminal_command_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bridge_jobs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "user_terminal_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      bridge_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: number
          image_url: string | null
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          conversation_id: string
          created_at?: string
          id?: never
          image_url?: string | null
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: never
          image_url?: string | null
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bridge_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "bridge_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      bridge_project_grants: {
        Row: {
          created_at: string
          granted_by: string | null
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          project_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bridge_project_grants_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "bridge_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      bridge_projects: {
        Row: {
          agent_only: string | null
          approval_mode: string
          batch_claimed_at: string | null
          batch_note: string | null
          batch_requested_at: string | null
          created_at: string
          created_by: string | null
          db_public_key: string | null
          db_url: string | null
          description: string | null
          device_id: string | null
          id: string
          local_path: string | null
          name: string
          preview_enabled: boolean
          preview_status: string | null
          preview_updated_at: string | null
          preview_url: string | null
          repo_url: string | null
          slug: string
          source: string
          status: string
          status_detail: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_only?: string | null
          approval_mode?: string
          batch_claimed_at?: string | null
          batch_note?: string | null
          batch_requested_at?: string | null
          created_at?: string
          created_by?: string | null
          db_public_key?: string | null
          db_url?: string | null
          description?: string | null
          device_id?: string | null
          id?: string
          local_path?: string | null
          name: string
          preview_enabled?: boolean
          preview_status?: string | null
          preview_updated_at?: string | null
          preview_url?: string | null
          repo_url?: string | null
          slug: string
          source: string
          status?: string
          status_detail?: string | null
          updated_at?: string
        }
        Update: {
          agent_only?: string | null
          approval_mode?: string
          batch_claimed_at?: string | null
          batch_note?: string | null
          batch_requested_at?: string | null
          created_at?: string
          created_by?: string | null
          db_public_key?: string | null
          db_url?: string | null
          description?: string | null
          device_id?: string | null
          id?: string
          local_path?: string | null
          name?: string
          preview_enabled?: boolean
          preview_status?: string | null
          preview_updated_at?: string | null
          preview_url?: string | null
          repo_url?: string | null
          slug?: string
          source?: string
          status?: string
          status_detail?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bridge_projects_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "bridge_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      btec_custom_platforms: {
        Row: {
          created_at: string | null
          custom_code: string
          description: string
          id: string
          is_rendered: boolean | null
          language: string
          name: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          custom_code: string
          description: string
          id?: string
          is_rendered?: boolean | null
          language: string
          name: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          custom_code?: string
          description?: string
          id?: string
          is_rendered?: boolean | null
          language?: string
          name?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      btec_project_comments: {
        Row: {
          comment: string
          created_at: string
          id: string
          project_id: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          id?: string
          project_id: string
          user_id: string
          username: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          project_id?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "btec_project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "btec_student_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      btec_project_likes: {
        Row: {
          created_at: string | null
          id: string
          project_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          project_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          project_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "btec_project_likes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "btec_student_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      btec_student_projects: {
        Row: {
          created_at: string | null
          id: string
          likes_count: number | null
          programming_languages: string[]
          project_description: string
          project_idea: string
          project_images: string[] | null
          project_link: string | null
          project_name: string
          student_name: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          likes_count?: number | null
          programming_languages?: string[]
          project_description: string
          project_idea: string
          project_images?: string[] | null
          project_link?: string | null
          project_name: string
          student_name: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          likes_count?: number | null
          programming_languages?: string[]
          project_description?: string
          project_idea?: string
          project_images?: string[] | null
          project_link?: string | null
          project_name?: string
          student_name?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      builder_app_comments: {
        Row: {
          builder_project_id: string
          comment_text: string
          content_id: string | null
          created_at: string | null
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          builder_project_id: string
          comment_text: string
          content_id?: string | null
          created_at?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          builder_project_id?: string
          comment_text?: string
          content_id?: string | null
          created_at?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "builder_app_comments_builder_project_id_fkey"
            columns: ["builder_project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "builder_app_comments_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "builder_app_content"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "builder_app_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "builder_app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_app_content: {
        Row: {
          author_id: string | null
          builder_project_id: string
          category: string | null
          content: string | null
          content_type: string | null
          created_at: string | null
          id: string
          image_url: string | null
          is_published: boolean | null
          likes_count: number | null
          metadata: Json | null
          title: string
          updated_at: string | null
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          builder_project_id: string
          category?: string | null
          content?: string | null
          content_type?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          likes_count?: number | null
          metadata?: Json | null
          title: string
          updated_at?: string | null
          views_count?: number | null
        }
        Update: {
          author_id?: string | null
          builder_project_id?: string
          category?: string | null
          content?: string | null
          content_type?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          likes_count?: number | null
          metadata?: Json | null
          title?: string
          updated_at?: string | null
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "builder_app_content_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "builder_app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "builder_app_content_builder_project_id_fkey"
            columns: ["builder_project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_app_files: {
        Row: {
          builder_project_id: string
          created_at: string | null
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          folder: string | null
          id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          builder_project_id: string
          created_at?: string | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          folder?: string | null
          id?: string
          uploaded_by?: string | null
        }
        Update: {
          builder_project_id?: string
          created_at?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          folder?: string | null
          id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "builder_app_files_builder_project_id_fkey"
            columns: ["builder_project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "builder_app_files_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "builder_app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_app_likes: {
        Row: {
          builder_project_id: string
          content_id: string | null
          created_at: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          builder_project_id: string
          content_id?: string | null
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          builder_project_id?: string
          content_id?: string | null
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "builder_app_likes_builder_project_id_fkey"
            columns: ["builder_project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "builder_app_likes_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "builder_app_content"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "builder_app_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "builder_app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_app_sessions: {
        Row: {
          builder_project_id: string
          created_at: string | null
          expires_at: string
          id: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          builder_project_id: string
          created_at?: string | null
          expires_at: string
          id?: string
          token: string
          user_id: string
        }
        Update: {
          builder_project_id?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "builder_app_sessions_builder_project_id_fkey"
            columns: ["builder_project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "builder_app_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "builder_app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_app_settings: {
        Row: {
          builder_project_id: string
          created_at: string | null
          custom_css: string | null
          custom_js: string | null
          features: Json | null
          id: string
          primary_color: string | null
          secondary_color: string | null
          site_description: string | null
          site_logo: string | null
          site_name: string | null
          social_links: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          builder_project_id: string
          created_at?: string | null
          custom_css?: string | null
          custom_js?: string | null
          features?: Json | null
          id?: string
          primary_color?: string | null
          secondary_color?: string | null
          site_description?: string | null
          site_logo?: string | null
          site_name?: string | null
          social_links?: Json | null
          updated_at?: string | null
        }
        Update: {
          builder_project_id?: string
          created_at?: string | null
          custom_css?: string | null
          custom_js?: string | null
          features?: Json | null
          id?: string
          primary_color?: string | null
          secondary_color?: string | null
          site_description?: string | null
          site_logo?: string | null
          site_name?: string | null
          social_links?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "builder_app_settings_builder_project_id_fkey"
            columns: ["builder_project_id"]
            isOneToOne: true
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_app_users: {
        Row: {
          avatar_url: string | null
          builder_project_id: string
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          last_login: string | null
          metadata: Json | null
          password_hash: string
          role: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          builder_project_id: string
          created_at?: string | null
          email: string
          full_name?: string | null
          id?: string
          last_login?: string | null
          metadata?: Json | null
          password_hash: string
          role?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          builder_project_id?: string
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          last_login?: string | null
          metadata?: Json | null
          password_hash?: string
          role?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "builder_app_users_builder_project_id_fkey"
            columns: ["builder_project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_entries: {
        Row: {
          answers: number[] | null
          challenge_id: string
          correct: number
          disqualified: boolean
          grade: string | null
          id: string
          late: boolean
          school_id: string | null
          school_name: string | null
          score: number
          section: string | null
          started_at: string
          submitted_at: string | null
          time_used_s: number | null
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: number[] | null
          challenge_id: string
          correct?: number
          disqualified?: boolean
          grade?: string | null
          id?: string
          late?: boolean
          school_id?: string | null
          school_name?: string | null
          score?: number
          section?: string | null
          started_at?: string
          submitted_at?: string | null
          time_used_s?: number | null
          total?: number
          user_id: string
        }
        Update: {
          answers?: number[] | null
          challenge_id?: string
          correct?: number
          disqualified?: boolean
          grade?: string | null
          id?: string
          late?: boolean
          school_id?: string | null
          school_name?: string | null
          score?: number
          section?: string | null
          started_at?: string
          submitted_at?: string | null
          time_used_s?: number | null
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_entries_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_questions: {
        Row: {
          challenge_id: string
          correct_index: number
          explanation: string | null
          idx: number
          options: string[]
          question: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          correct_index: number
          explanation?: string | null
          idx: number
          options: string[]
          question: string
          subject?: string | null
        }
        Update: {
          challenge_id?: string
          correct_index?: number
          explanation?: string | null
          idx?: number
          options?: string[]
          question?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "challenge_questions_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_settings: {
        Row: {
          duel_daily_limit: number
          duels_enabled: boolean
          id: boolean
          league_enabled: boolean
          league_minutes: number
          league_questions: number
          league_top_n: number
          paused: boolean
          updated_at: string | null
          updated_by: string | null
          weekly_enabled: boolean
          weekly_minutes: number
          weekly_questions: number
        }
        ComputedFields: never
        Insert: {
          duel_daily_limit?: number
          duels_enabled?: boolean
          id?: boolean
          league_enabled?: boolean
          league_minutes?: number
          league_questions?: number
          league_top_n?: number
          paused?: boolean
          updated_at?: string | null
          updated_by?: string | null
          weekly_enabled?: boolean
          weekly_minutes?: number
          weekly_questions?: number
        }
        Update: {
          duel_daily_limit?: number
          duels_enabled?: boolean
          id?: boolean
          league_enabled?: boolean
          league_minutes?: number
          league_questions?: number
          league_top_n?: number
          paused?: boolean
          updated_at?: string | null
          updated_by?: string | null
          weekly_enabled?: boolean
          weekly_minutes?: number
          weekly_questions?: number
        }
        Relationships: []
      }
      challenges: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          entries_count: number
          finalized_at: string | null
          grade: string | null
          id: string
          kind: string
          last_entry_at: string | null
          question_count: number
          school_id: string | null
          season: string
          sections: string[] | null
          source: string
          starts_at: string
          subject: string | null
          time_limit_s: number
          title: string
          top_n: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          entries_count?: number
          finalized_at?: string | null
          grade?: string | null
          id?: string
          kind: string
          last_entry_at?: string | null
          question_count?: number
          school_id?: string | null
          season?: string
          sections?: string[] | null
          source?: string
          starts_at?: string
          subject?: string | null
          time_limit_s: number
          title: string
          top_n?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          entries_count?: number
          finalized_at?: string | null
          grade?: string | null
          id?: string
          kind?: string
          last_entry_at?: string | null
          question_count?: number
          school_id?: string | null
          season?: string
          sections?: string[] | null
          source?: string
          starts_at?: string
          subject?: string | null
          time_limit_s?: number
          title?: string
          top_n?: number
        }
        Relationships: [
          {
            foreignKeyName: "challenges_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      class_assignments: {
        Row: {
          assignment_name: string
          created_at: string
          description: string
          due_date: string | null
          grade: string
          id: string
          image_url: string | null
          kind: string
          link_url: string | null
          school_name: string
          section: string
          teacher_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignment_name: string
          created_at?: string
          description: string
          due_date?: string | null
          grade: string
          id?: string
          image_url?: string | null
          kind?: string
          link_url?: string | null
          school_name?: string
          section: string
          teacher_id: string
          updated_at?: string
        }
        Update: {
          assignment_name?: string
          created_at?: string
          description?: string
          due_date?: string | null
          grade?: string
          id?: string
          image_url?: string | null
          kind?: string
          link_url?: string | null
          school_name?: string
          section?: string
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_assignments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      class_chat_messages: {
        Row: {
          created_at: string
          grade: string
          id: string
          image_url: string | null
          message_text: string
          school_name: string
          section: string
          user_id: string | null
          user_type: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade: string
          id?: string
          image_url?: string | null
          message_text: string
          school_name: string
          section: string
          user_id?: string | null
          user_type: string
          username: string
        }
        Update: {
          created_at?: string
          grade?: string
          id?: string
          image_url?: string | null
          message_text?: string
          school_name?: string
          section?: string
          user_id?: string | null
          user_type?: string
          username?: string
        }
        Relationships: []
      }
      class_notes: {
        Row: {
          class_section: string
          created_at: string
          description: string
          id: string
          kind: string
          parent_name: string
          school_name: string
          student_name: string
          student_user_id: string | null
          teacher_id: string
          teacher_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_section: string
          created_at?: string
          description: string
          id?: string
          kind?: string
          parent_name: string
          school_name?: string
          student_name: string
          student_user_id?: string | null
          teacher_id: string
          teacher_name: string
          updated_at?: string
        }
        Update: {
          class_section?: string
          created_at?: string
          description?: string
          id?: string
          kind?: string
          parent_name?: string
          school_name?: string
          student_name?: string
          student_user_id?: string | null
          teacher_id?: string
          teacher_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_notes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_cases: {
        Row: {
          age_years: number
          category: string
          code: string
          created_at: string
          current_medications: string[]
          gender: string | null
          history_ar: string | null
          id: string
          name_ar: string
          patient_persona_ar: string
          presenting_signs_ar: string[] | null
          reference_ar: string | null
          sensory_profile: Json | null
          severity: string
          summary_ar: string
          vitals_initial: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          age_years: number
          category: string
          code: string
          created_at?: string
          current_medications?: string[]
          gender?: string | null
          history_ar?: string | null
          id?: string
          name_ar: string
          patient_persona_ar: string
          presenting_signs_ar?: string[] | null
          reference_ar?: string | null
          sensory_profile?: Json | null
          severity: string
          summary_ar: string
          vitals_initial?: NonNullable<Json>
        }
        Update: {
          age_years?: number
          category?: string
          code?: string
          created_at?: string
          current_medications?: string[]
          gender?: string | null
          history_ar?: string | null
          id?: string
          name_ar?: string
          patient_persona_ar?: string
          presenting_signs_ar?: string[] | null
          reference_ar?: string | null
          sensory_profile?: Json | null
          severity?: string
          summary_ar?: string
          vitals_initial?: NonNullable<Json>
        }
        Relationships: []
      }
      clinical_device_uses: {
        Row: {
          ai_reading: NonNullable<Json>
          applied_to_session: boolean
          created_at: string
          device_key: string
          id: string
          params: NonNullable<Json>
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_reading?: NonNullable<Json>
          applied_to_session?: boolean
          created_at?: string
          device_key: string
          id?: string
          params?: NonNullable<Json>
          session_id: string
          user_id: string
        }
        Update: {
          ai_reading?: NonNullable<Json>
          applied_to_session?: boolean
          created_at?: string
          device_key?: string
          id?: string
          params?: NonNullable<Json>
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      clinical_devices: {
        Row: {
          applicable_specialties: string[]
          category: string
          created_at: string
          default_params: NonNullable<Json>
          description_ar: string | null
          icon: string | null
          id: string
          key: string
          name_ar: string
          name_en: string | null
          safety_ar: string[]
          ui_kind: string
        }
        ComputedFields: never
        Insert: {
          applicable_specialties?: string[]
          category: string
          created_at?: string
          default_params?: NonNullable<Json>
          description_ar?: string | null
          icon?: string | null
          id?: string
          key: string
          name_ar: string
          name_en?: string | null
          safety_ar?: string[]
          ui_kind?: string
        }
        Update: {
          applicable_specialties?: string[]
          category?: string
          created_at?: string
          default_params?: NonNullable<Json>
          description_ar?: string | null
          icon?: string | null
          id?: string
          key?: string
          name_ar?: string
          name_en?: string | null
          safety_ar?: string[]
          ui_kind?: string
        }
        Relationships: []
      }
      clinical_intervention_trials: {
        Row: {
          ai_response: NonNullable<Json>
          applied_to_session: boolean
          category: string
          created_at: string
          custom_label: string | null
          id: string
          intervention_id: string | null
          params: NonNullable<Json>
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_response?: NonNullable<Json>
          applied_to_session?: boolean
          category: string
          created_at?: string
          custom_label?: string | null
          id?: string
          intervention_id?: string | null
          params?: NonNullable<Json>
          session_id: string
          user_id: string
        }
        Update: {
          ai_response?: NonNullable<Json>
          applied_to_session?: boolean
          category?: string
          created_at?: string
          custom_label?: string | null
          id?: string
          intervention_id?: string | null
          params?: NonNullable<Json>
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_intervention_trials_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "clinical_interventions_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_interventions_catalog: {
        Row: {
          category: string
          condition_keys: string[]
          contraindications_ar: string[]
          created_at: string
          default_params: NonNullable<Json>
          evidence_level: string | null
          expected_effects: NonNullable<Json>
          id: string
          mechanism_ar: string | null
          name_ar: string
          name_en: string | null
          references_ar: string[]
          short_ar: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          condition_keys?: string[]
          contraindications_ar?: string[]
          created_at?: string
          default_params?: NonNullable<Json>
          evidence_level?: string | null
          expected_effects?: NonNullable<Json>
          id?: string
          mechanism_ar?: string | null
          name_ar: string
          name_en?: string | null
          references_ar?: string[]
          short_ar?: string | null
        }
        Update: {
          category?: string
          condition_keys?: string[]
          contraindications_ar?: string[]
          created_at?: string
          default_params?: NonNullable<Json>
          evidence_level?: string | null
          expected_effects?: NonNullable<Json>
          id?: string
          mechanism_ar?: string | null
          name_ar?: string
          name_en?: string | null
          references_ar?: string[]
          short_ar?: string | null
        }
        Relationships: []
      }
      clinical_protocols: {
        Row: {
          category: string
          code: string
          created_at: string
          goal_ar: string
          id: string
          name_ar: string
          reference_ar: string | null
          scoring: Json | null
          short_ar: string
          steps: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          category: string
          code: string
          created_at?: string
          goal_ar: string
          id?: string
          name_ar: string
          reference_ar?: string | null
          scoring?: Json | null
          short_ar: string
          steps?: NonNullable<Json>
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          goal_ar?: string
          id?: string
          name_ar?: string
          reference_ar?: string | null
          scoring?: Json | null
          short_ar?: string
          steps?: NonNullable<Json>
        }
        Relationships: []
      }
      clinical_reports: {
        Row: {
          created_at: string
          diagnosis_ar: string | null
          id: string
          recommendations_ar: string[] | null
          references_ar: string[] | null
          rubric: Json | null
          score: number
          session_id: string
          share_token: string
          strengths_ar: string[] | null
          summary_ar: string
          user_id: string
          weaknesses_ar: string[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          diagnosis_ar?: string | null
          id?: string
          recommendations_ar?: string[] | null
          references_ar?: string[] | null
          rubric?: Json | null
          score?: number
          session_id: string
          share_token?: string
          strengths_ar?: string[] | null
          summary_ar: string
          user_id: string
          weaknesses_ar?: string[] | null
        }
        Update: {
          created_at?: string
          diagnosis_ar?: string | null
          id?: string
          recommendations_ar?: string[] | null
          references_ar?: string[] | null
          rubric?: Json | null
          score?: number
          session_id?: string
          share_token?: string
          strengths_ar?: string[] | null
          summary_ar?: string
          user_id?: string
          weaknesses_ar?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "clinical_reports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "clinical_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_session_events: {
        Row: {
          actor: string
          anxiety: number | null
          attention: number | null
          created_at: string
          event_type: string
          id: string
          payload: NonNullable<Json>
          progress: number | null
          session_id: string
          t_ms: number
        }
        ComputedFields: never
        Insert: {
          actor: string
          anxiety?: number | null
          attention?: number | null
          created_at?: string
          event_type: string
          id?: string
          payload?: NonNullable<Json>
          progress?: number | null
          session_id: string
          t_ms: number
        }
        Update: {
          actor?: string
          anxiety?: number | null
          attention?: number | null
          created_at?: string
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
          progress?: number | null
          session_id?: string
          t_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "clinical_session_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "clinical_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_sessions: {
        Row: {
          anxiety: number
          attention: number
          case_id: string
          current_step: number
          ended_at: string | null
          free_intent: Json | null
          id: string
          mode: string
          progress: number
          protocol_id: string | null
          started_at: string
          status: string
          user_id: string
          vitals_state: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          anxiety?: number
          attention?: number
          case_id: string
          current_step?: number
          ended_at?: string | null
          free_intent?: Json | null
          id?: string
          mode?: string
          progress?: number
          protocol_id?: string | null
          started_at?: string
          status?: string
          user_id: string
          vitals_state?: NonNullable<Json>
        }
        Update: {
          anxiety?: number
          attention?: number
          case_id?: string
          current_step?: number
          ended_at?: string | null
          free_intent?: Json | null
          id?: string
          mode?: string
          progress?: number
          protocol_id?: string | null
          started_at?: string
          status?: string
          user_id?: string
          vitals_state?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "clinical_sessions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "clinical_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_sessions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "clinical_protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      collective_daily_sends: {
        Row: {
          day: number
          report: Json | null
          sent_at: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          day: number
          report?: Json | null
          sent_at?: string
          task_id: string
        }
        Update: {
          day?: number
          report?: Json | null
          sent_at?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collective_daily_sends_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "collective_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      collective_subtasks: {
        Row: {
          acceptance: string[]
          assignee_email: string | null
          completed_at: string | null
          covers: string[]
          created_at: string
          day_from: number
          day_to: number
          delivered_at: string | null
          depends_on: number[]
          detail: string | null
          due_at: string | null
          effort_hours: number | null
          id: string
          on_time: boolean | null
          position: number
          postponed_at: string | null
          postponed_count: number
          postponed_reason: string | null
          status: string
          task_id: string
          team_task_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acceptance?: string[]
          assignee_email?: string | null
          completed_at?: string | null
          covers?: string[]
          created_at?: string
          day_from?: number
          day_to?: number
          delivered_at?: string | null
          depends_on?: number[]
          detail?: string | null
          due_at?: string | null
          effort_hours?: number | null
          id?: string
          on_time?: boolean | null
          position: number
          postponed_at?: string | null
          postponed_count?: number
          postponed_reason?: string | null
          status?: string
          task_id: string
          team_task_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          acceptance?: string[]
          assignee_email?: string | null
          completed_at?: string | null
          covers?: string[]
          created_at?: string
          day_from?: number
          day_to?: number
          delivered_at?: string | null
          depends_on?: number[]
          detail?: string | null
          due_at?: string | null
          effort_hours?: number | null
          id?: string
          on_time?: boolean | null
          position?: number
          postponed_at?: string | null
          postponed_count?: number
          postponed_reason?: string | null
          status?: string
          task_id?: string
          team_task_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collective_subtasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "collective_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collective_subtasks_team_task_id_fkey"
            columns: ["team_task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      collective_task_members: {
        Row: {
          approved_at: string | null
          created_at: string
          email: string
          emailed_at: string | null
          focus: string | null
          id: string
          task_id: string
          work_days: number[]
          work_end: string
          work_start: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          email: string
          emailed_at?: string | null
          focus?: string | null
          id?: string
          task_id: string
          work_days?: number[]
          work_end?: string
          work_start?: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          email?: string
          emailed_at?: string | null
          focus?: string | null
          id?: string
          task_id?: string
          work_days?: number[]
          work_end?: string
          work_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "collective_task_members_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "collective_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      collective_tasks: {
        Row: {
          approval_rule: string
          batch_through: string | null
          branch: string | null
          created_at: string
          created_by: string | null
          duration_days: number
          email_report: Json | null
          emailed_at: string | null
          final_vision: string
          goals: string
          id: string
          plan: Json | null
          plan_generated_at: string | null
          planner_notes: string | null
          postpone_policy: string
          preview_url: string | null
          project_slug: string | null
          send_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_rule?: string
          batch_through?: string | null
          branch?: string | null
          created_at?: string
          created_by?: string | null
          duration_days: number
          email_report?: Json | null
          emailed_at?: string | null
          final_vision: string
          goals: string
          id?: string
          plan?: Json | null
          plan_generated_at?: string | null
          planner_notes?: string | null
          postpone_policy?: string
          preview_url?: string | null
          project_slug?: string | null
          send_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          approval_rule?: string
          batch_through?: string | null
          branch?: string | null
          created_at?: string
          created_by?: string | null
          duration_days?: number
          email_report?: Json | null
          emailed_at?: string | null
          final_vision?: string
          goals?: string
          id?: string
          plan?: Json | null
          plan_generated_at?: string | null
          planner_notes?: string | null
          postpone_policy?: string
          preview_url?: string | null
          project_slug?: string | null
          send_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collective_tasks_project_slug_fkey"
            columns: ["project_slug"]
            isOneToOne: false
            referencedRelation: "bridge_projects"
            referencedColumns: ["slug"]
          },
        ]
      }
      community_forum_messages: {
        Row: {
          author_avatar: string | null
          author_grade: string | null
          author_name: string
          author_role: string | null
          channel: string
          channel_id: string | null
          content: string
          created_at: string | null
          flag_reason: string | null
          id: string
          image_url: string | null
          is_flagged: boolean | null
          is_pinned: boolean | null
          likes_count: number | null
          mention: Json | null
          moderation_status: string | null
          platform_mention: Json | null
          raw_data: Json | null
          reactions: Json | null
          reply_to: Json | null
          safety_score: number | null
          status: string | null
          student_avatar: string | null
          student_grade: string | null
          student_name: string | null
          student_role: string | null
        }
        ComputedFields: never
        Insert: {
          author_avatar?: string | null
          author_grade?: string | null
          author_name: string
          author_role?: string | null
          channel?: string
          channel_id?: string | null
          content: string
          created_at?: string | null
          flag_reason?: string | null
          id?: string
          image_url?: string | null
          is_flagged?: boolean | null
          is_pinned?: boolean | null
          likes_count?: number | null
          mention?: Json | null
          moderation_status?: string | null
          platform_mention?: Json | null
          raw_data?: Json | null
          reactions?: Json | null
          reply_to?: Json | null
          safety_score?: number | null
          status?: string | null
          student_avatar?: string | null
          student_grade?: string | null
          student_name?: string | null
          student_role?: string | null
        }
        Update: {
          author_avatar?: string | null
          author_grade?: string | null
          author_name?: string
          author_role?: string | null
          channel?: string
          channel_id?: string | null
          content?: string
          created_at?: string | null
          flag_reason?: string | null
          id?: string
          image_url?: string | null
          is_flagged?: boolean | null
          is_pinned?: boolean | null
          likes_count?: number | null
          mention?: Json | null
          moderation_status?: string | null
          platform_mention?: Json | null
          raw_data?: Json | null
          reactions?: Json | null
          reply_to?: Json | null
          safety_score?: number | null
          status?: string | null
          student_avatar?: string | null
          student_grade?: string | null
          student_name?: string | null
          student_role?: string | null
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          contact_id: string | null
          created_at: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      curriculum_experiment_links: {
        Row: {
          created_at: string
          curriculum_experiment_id: string
          decided_at: string | null
          decided_by: string | null
          lab_experiment_id: string
          reason: string | null
          score: number | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          curriculum_experiment_id: string
          decided_at?: string | null
          decided_by?: string | null
          lab_experiment_id: string
          reason?: string | null
          score?: number | null
          source?: string
          status?: string
        }
        Update: {
          created_at?: string
          curriculum_experiment_id?: string
          decided_at?: string | null
          decided_by?: string | null
          lab_experiment_id?: string
          reason?: string | null
          score?: number | null
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "curriculum_experiment_links_curriculum_experiment_id_fkey"
            columns: ["curriculum_experiment_id"]
            isOneToOne: false
            referencedRelation: "curriculum_experiments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "curriculum_experiment_links_curriculum_experiment_id_fkey"
            columns: ["curriculum_experiment_id"]
            isOneToOne: false
            referencedRelation: "lab_curriculum_gaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "curriculum_experiment_links_lab_experiment_id_fkey"
            columns: ["lab_experiment_id"]
            isOneToOne: false
            referencedRelation: "lab_experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      curriculum_experiments: {
        Row: {
          aim: string | null
          book_id: string | null
          confidence: number | null
          created_at: string
          exp_kind: string
          exp_no: number | null
          grade: number
          id: string
          lesson_no: number | null
          lesson_title: string | null
          match_checked_at: string | null
          page: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          semester: number | null
          status: string
          subject: string
          title: string
          tools: string[]
          unit_no: number | null
          unit_title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aim?: string | null
          book_id?: string | null
          confidence?: number | null
          created_at?: string
          exp_kind?: string
          exp_no?: number | null
          grade: number
          id?: string
          lesson_no?: number | null
          lesson_title?: string | null
          match_checked_at?: string | null
          page?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          semester?: number | null
          status?: string
          subject: string
          title: string
          tools?: string[]
          unit_no?: number | null
          unit_title?: string | null
          updated_at?: string
        }
        Update: {
          aim?: string | null
          book_id?: string | null
          confidence?: number | null
          created_at?: string
          exp_kind?: string
          exp_no?: number | null
          grade?: number
          id?: string
          lesson_no?: number | null
          lesson_title?: string | null
          match_checked_at?: string | null
          page?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          semester?: number | null
          status?: string
          subject?: string
          title?: string
          tools?: string[]
          unit_no?: number | null
          unit_title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "curriculum_experiments_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "reference_books"
            referencedColumns: ["id"]
          },
        ]
      }
      curriculum_extract_books: {
        Row: {
          book_id: string
          candidate_pages: number | null
          error: string | null
          finished_at: string | null
          found: number
          next_page: number
          pages_total: number | null
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          candidate_pages?: number | null
          error?: string | null
          finished_at?: string | null
          found?: number
          next_page?: number
          pages_total?: number | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          book_id?: string
          candidate_pages?: number | null
          error?: string | null
          finished_at?: string | null
          found?: number
          next_page?: number
          pages_total?: number | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "curriculum_extract_books_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: true
            referencedRelation: "reference_books"
            referencedColumns: ["id"]
          },
        ]
      }
      curriculum_units: {
        Row: {
          book_id: string | null
          created_at: string
          grade: number
          id: string
          lessons: NonNullable<Json>
          page_end: number | null
          page_start: number | null
          semester: number | null
          status: string
          subject: string
          unit_no: number | null
          unit_title: string
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          created_at?: string
          grade: number
          id?: string
          lessons?: NonNullable<Json>
          page_end?: number | null
          page_start?: number | null
          semester?: number | null
          status?: string
          subject: string
          unit_no?: number | null
          unit_title: string
        }
        Update: {
          book_id?: string | null
          created_at?: string
          grade?: number
          id?: string
          lessons?: NonNullable<Json>
          page_end?: number | null
          page_start?: number | null
          semester?: number | null
          status?: string
          subject?: string
          unit_no?: number | null
          unit_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "curriculum_units_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "reference_books"
            referencedColumns: ["id"]
          },
        ]
      }
      damij_doctor_surveys: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          doctor_name: string | null
          email: string | null
          id: string
          specialty: string | null
          workplace: string | null
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          created_at?: string
          doctor_name?: string | null
          email?: string | null
          id?: string
          specialty?: string | null
          workplace?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          doctor_name?: string | null
          email?: string | null
          id?: string
          specialty?: string | null
          workplace?: string | null
        }
        Relationships: []
      }
      damij_translation_cache: {
        Row: {
          created_at: string
          lang: string
          source_text: string
          translated: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lang: string
          source_text: string
          translated: string
        }
        Update: {
          created_at?: string
          lang?: string
          source_text?: string
          translated?: string
        }
        Relationships: []
      }
      damij_users: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          preferred_lang: string
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name: string
          id?: string
          preferred_lang?: string
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          preferred_lang?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      drawing_challenges: {
        Row: {
          ai_evaluation: string | null
          challenge_prompt: string
          completed_at: string | null
          created_at: string
          end_time: string | null
          id: string
          player1_id: string
          player1_submission: string | null
          player2_id: string | null
          player2_submission: string | null
          room_created_by: string | null
          room_number: string | null
          start_time: string | null
          status: string
          time_limit: number
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_evaluation?: string | null
          challenge_prompt: string
          completed_at?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          player1_id: string
          player1_submission?: string | null
          player2_id?: string | null
          player2_submission?: string | null
          room_created_by?: string | null
          room_number?: string | null
          start_time?: string | null
          status?: string
          time_limit?: number
          winner_id?: string | null
        }
        Update: {
          ai_evaluation?: string | null
          challenge_prompt?: string
          completed_at?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          player1_id?: string
          player1_submission?: string | null
          player2_id?: string | null
          player2_submission?: string | null
          room_created_by?: string | null
          room_number?: string | null
          start_time?: string | null
          status?: string
          time_limit?: number
          winner_id?: string | null
        }
        Relationships: []
      }
      educational_images: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          image_url: string
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          image_url: string
          subject: string
          title: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string
          subject?: string
          title?: string
        }
        Relationships: []
      }
      exam_agent_pages: {
        Row: {
          agent_id: string
          content: string
          file_id: string
          id: number
          norm: string
          page: number
          tsv: unknown
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          content: string
          file_id: string
          id?: never
          norm: string
          page: number
          tsv?: never
        }
        Update: {
          agent_id?: string
          content?: string
          file_id?: string
          id?: never
          norm?: string
          page?: number
          tsv?: never
        }
        Relationships: [
          {
            foreignKeyName: "exam_agent_pages_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "exam_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_agent_pages_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "exam_library_files"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_agents: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          file_ids: string[]
          grade: string | null
          id: string
          instructions: string | null
          is_active: boolean
          name: string
          subject: string | null
          token: string
          updated_at: string
          welcome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_ids?: string[]
          grade?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          name: string
          subject?: string | null
          token: string
          updated_at?: string
          welcome?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_ids?: string[]
          grade?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          name?: string
          subject?: string | null
          token?: string
          updated_at?: string
          welcome?: string | null
        }
        Relationships: []
      }
      exam_history: {
        Row: {
          created_at: string
          exam: NonNullable<Json>
          grade: string | null
          id: string
          online_exam_id: string | null
          options: NonNullable<Json>
          owner_id: string
          question_count: number
          request: string | null
          sources: NonNullable<Json>
          subject: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam: NonNullable<Json>
          grade?: string | null
          id?: string
          online_exam_id?: string | null
          options?: NonNullable<Json>
          owner_id: string
          question_count?: number
          request?: string | null
          sources?: NonNullable<Json>
          subject?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          exam?: NonNullable<Json>
          grade?: string | null
          id?: string
          online_exam_id?: string | null
          options?: NonNullable<Json>
          owner_id?: string
          question_count?: number
          request?: string | null
          sources?: NonNullable<Json>
          subject?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_history_online_exam_id_fkey"
            columns: ["online_exam_id"]
            isOneToOne: false
            referencedRelation: "online_exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_library_files: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          file_name: string
          grade: string | null
          id: string
          is_published: boolean
          mime_type: string
          page_count: number | null
          size_bytes: number
          storage_path: string
          subject: string | null
          title: string
          units: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name: string
          grade?: string | null
          id?: string
          is_published?: boolean
          mime_type: string
          page_count?: number | null
          size_bytes: number
          storage_path: string
          subject?: string | null
          title: string
          units?: Json | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name?: string
          grade?: string | null
          id?: string
          is_published?: boolean
          mime_type?: string
          page_count?: number | null
          size_bytes?: number
          storage_path?: string
          subject?: string | null
          title?: string
          units?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      future_change_log: {
        Row: {
          action: string
          actor: string
          created_at: string
          entity_id: string
          entity_label: string
          entity_type: string
          field: string
          field_label: string
          id: string
          new_value: string
          note: string | null
          old_value: string
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          created_at?: string
          entity_id: string
          entity_label: string
          entity_type: string
          field: string
          field_label: string
          id?: string
          new_value?: string
          note?: string | null
          old_value?: string
          source_url?: string | null
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          entity_id?: string
          entity_label?: string
          entity_type?: string
          field?: string
          field_label?: string
          id?: string
          new_value?: string
          note?: string | null
          old_value?: string
          source_url?: string | null
        }
        Relationships: []
      }
      future_data_overrides: {
        Row: {
          entity_id: string
          entity_type: string
          field: string
          id: string
          source_url: string | null
          updated_at: string
          updated_by: string
          value: string
        }
        ComputedFields: never
        Insert: {
          entity_id: string
          entity_type: string
          field: string
          id?: string
          source_url?: string | null
          updated_at?: string
          updated_by?: string
          value: string
        }
        Update: {
          entity_id?: string
          entity_type?: string
          field?: string
          id?: string
          source_url?: string | null
          updated_at?: string
          updated_by?: string
          value?: string
        }
        Relationships: []
      }
      future_link_checks: {
        Row: {
          certification_id: string
          checked_at: string
          error: string | null
          http_status: number | null
          id: string
          last_ok_at: string | null
          ok: boolean
          url: string
        }
        ComputedFields: never
        Insert: {
          certification_id: string
          checked_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          last_ok_at?: string | null
          ok?: boolean
          url: string
        }
        Update: {
          certification_id?: string
          checked_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          last_ok_at?: string | null
          ok?: boolean
          url?: string
        }
        Relationships: []
      }
      future_major_reviews: {
        Row: {
          created_at: string
          evidence: string | null
          inferred_classification: string | null
          inferred_employment_rate: string | null
          inferred_risk: string | null
          last_reviewed_at: string
          last_scan_run_id: string | null
          slug: string
          source_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence?: string | null
          inferred_classification?: string | null
          inferred_employment_rate?: string | null
          inferred_risk?: string | null
          last_reviewed_at?: string
          last_scan_run_id?: string | null
          slug: string
          source_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          evidence?: string | null
          inferred_classification?: string | null
          inferred_employment_rate?: string | null
          inferred_risk?: string | null
          last_reviewed_at?: string
          last_scan_run_id?: string | null
          slug?: string
          source_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "future_major_reviews_last_scan_run_id_fkey"
            columns: ["last_scan_run_id"]
            isOneToOne: false
            referencedRelation: "future_scan_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      future_pending_changes: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          entity_id: string
          entity_label: string
          entity_type: string
          field: string
          field_label: string
          id: string
          new_value: string
          note: string | null
          old_value: string
          scan_run_id: string | null
          source_url: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          entity_id: string
          entity_label: string
          entity_type: string
          field: string
          field_label: string
          id?: string
          new_value: string
          note?: string | null
          old_value?: string
          scan_run_id?: string | null
          source_url?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          entity_id?: string
          entity_label?: string
          entity_type?: string
          field?: string
          field_label?: string
          id?: string
          new_value?: string
          note?: string | null
          old_value?: string
          scan_run_id?: string | null
          source_url?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "future_pending_changes_scan_run_id_fkey"
            columns: ["scan_run_id"]
            isOneToOne: false
            referencedRelation: "future_scan_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      future_scan_runs: {
        Row: {
          broken_links: number
          changes_found: number
          error: string | null
          finished_at: string | null
          id: string
          links_checked: number
          reviewed_majors: number
          sources_checked: number
          started_at: string
          status: string
          status_changes: number
          trigger: string
        }
        ComputedFields: never
        Insert: {
          broken_links?: number
          changes_found?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          links_checked?: number
          reviewed_majors?: number
          sources_checked?: number
          started_at?: string
          status?: string
          status_changes?: number
          trigger?: string
        }
        Update: {
          broken_links?: number
          changes_found?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          links_checked?: number
          reviewed_majors?: number
          sources_checked?: number
          started_at?: string
          status?: string
          status_changes?: number
          trigger?: string
        }
        Relationships: []
      }
      future_scan_tokens: {
        Row: {
          created_at: string
          id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          token: string
        }
        Update: {
          created_at?: string
          id?: string
          token?: string
        }
        Relationships: []
      }
      future_security_alerts: {
        Row: {
          alert_type: string
          attempted_by: string | null
          created_at: string
          details: string
          id: string
          ip_address: string | null
          is_resolved: boolean
          target_account: string | null
        }
        ComputedFields: never
        Insert: {
          alert_type: string
          attempted_by?: string | null
          created_at?: string
          details: string
          id?: string
          ip_address?: string | null
          is_resolved?: boolean
          target_account?: string | null
        }
        Update: {
          alert_type?: string
          attempted_by?: string | null
          created_at?: string
          details?: string
          id?: string
          ip_address?: string | null
          is_resolved?: boolean
          target_account?: string | null
        }
        Relationships: []
      }
      future_sources: {
        Row: {
          key: string
          last_note: string | null
          last_reviewed_at: string | null
          last_status: string | null
          name: string
          url: string
        }
        ComputedFields: never
        Insert: {
          key: string
          last_note?: string | null
          last_reviewed_at?: string | null
          last_status?: string | null
          name: string
          url: string
        }
        Update: {
          key?: string
          last_note?: string | null
          last_reviewed_at?: string | null
          last_status?: string | null
          name?: string
          url?: string
        }
        Relationships: []
      }
      future_user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      group_chats: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      hikaya_ai_cache: {
        Row: {
          cache_key: string
          created_at: string
          gov: string | null
          historical_note: NonNullable<Json>
          mode: string
          result_path: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          gov?: string | null
          historical_note?: NonNullable<Json>
          mode: string
          result_path: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          gov?: string | null
          historical_note?: NonNullable<Json>
          mode?: string
          result_path?: string
        }
        Relationships: []
      }
      hikaya_ai_usage: {
        Row: {
          amman_day: string
          caller: string
          created_at: string
          id: number
          is_judge: boolean
          kind: string
        }
        ComputedFields: never
        Insert: {
          amman_day?: string
          caller: string
          created_at?: string
          id?: number
          is_judge?: boolean
          kind: string
        }
        Update: {
          amman_day?: string
          caller?: string
          created_at?: string
          id?: number
          is_judge?: boolean
          kind?: string
        }
        Relationships: []
      }
      hikaya_entries: {
        Row: {
          caller: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          doc: NonNullable<Json>
          id: string
          kind: string
          stamps: number
          status: string
        }
        ComputedFields: never
        Insert: {
          caller: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          doc: NonNullable<Json>
          id: string
          kind: string
          stamps?: number
          status?: string
        }
        Update: {
          caller?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          doc?: NonNullable<Json>
          id?: string
          kind?: string
          stamps?: number
          status?: string
        }
        Relationships: []
      }
      hikaya_knowledge_chunks: {
        Row: {
          attribution: string
          content: string
          created_at: string
          embedding: string
          entry_id: string | null
          entry_kind: string | null
          gov: string
          id: string
          is_active: boolean
          source_key: string
          source_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attribution?: string
          content: string
          created_at?: string
          embedding: string
          entry_id?: string | null
          entry_kind?: string | null
          gov?: string
          id?: string
          is_active?: boolean
          source_key: string
          source_type: string
          title: string
          updated_at?: string
        }
        Update: {
          attribution?: string
          content?: string
          created_at?: string
          embedding?: string
          entry_id?: string | null
          entry_kind?: string | null
          gov?: string
          id?: string
          is_active?: boolean
          source_key?: string
          source_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      idea_competition_entries: {
        Row: {
          admin_note: string | null
          category: string
          created_at: string
          full_name: string
          id: string
          idea: string
          phone: string
          ref_no: number
          school: string
          status: string
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          category: string
          created_at?: string
          full_name: string
          id?: string
          idea: string
          phone: string
          ref_no?: number
          school: string
          status?: string
          title: string
          user_id?: string | null
        }
        Update: {
          admin_note?: string | null
          category?: string
          created_at?: string
          full_name?: string
          id?: string
          idea?: string
          phone?: string
          ref_no?: number
          school?: string
          status?: string
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      institutional_partnerships: {
        Row: {
          admin_notes: string | null
          city: string | null
          country: string | null
          created_at: string | null
          email: string
          estimated_users: number | null
          id: string
          organization_name: string
          organization_type: string
          partnership_goals: string | null
          phone: string | null
          raw_data: Json | null
          representative_name: string
          representative_title: string | null
          status: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          email: string
          estimated_users?: number | null
          id: string
          organization_name: string
          organization_type: string
          partnership_goals?: string | null
          phone?: string | null
          raw_data?: Json | null
          representative_name: string
          representative_title?: string | null
          status?: string | null
          website?: string | null
        }
        Update: {
          admin_notes?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          email?: string
          estimated_users?: number | null
          id?: string
          organization_name?: string
          organization_type?: string
          partnership_goals?: string | null
          phone?: string | null
          raw_data?: Json | null
          representative_name?: string
          representative_title?: string | null
          status?: string | null
          website?: string | null
        }
        Relationships: []
      }
      items: {
        Row: {
          created_at: string | null
          data: Json | null
          description: string | null
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data?: Json | null
          description?: string | null
          id?: string
          title: string
        }
        Update: {
          created_at?: string | null
          data?: Json | null
          description?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      jordanian_assistant_chat_history: {
        Row: {
          content: string
          conversation_id: string | null
          created_at: string | null
          id: string
          image_url: string | null
          role: string
          sources: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          role: string
          sources?: Json | null
          user_id?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          role?: string
          sources?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jordanian_assistant_chat_history_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "jordanian_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      jordanian_assistant_users: {
        Row: {
          created_at: string | null
          grade: string
          id: string
          semester: string
          student_name: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          grade: string
          id?: string
          semester: string
          student_name: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          grade?: string
          id?: string
          semester?: string
          student_name?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      jordanian_conversations: {
        Row: {
          created_at: string
          first_message: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_message?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          first_message?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      jordanian_image_analysis: {
        Row: {
          analysis_result: string
          created_at: string | null
          grade: string
          id: string
          image_url: string
          question: string | null
          student_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          analysis_result: string
          created_at?: string | null
          grade: string
          id?: string
          image_url: string
          question?: string | null
          student_name: string
          user_id?: string | null
        }
        Update: {
          analysis_result?: string
          created_at?: string | null
          grade?: string
          id?: string
          image_url?: string
          question?: string | null
          student_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      jordanian_textbook_content: {
        Row: {
          created_at: string
          created_by: string | null
          grade: string
          id: string
          lesson_name: string
          lesson_number: number
          page_content: string
          page_number: number
          semester: string
          subject: string
          unit_name: string
          unit_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          grade: string
          id?: string
          lesson_name: string
          lesson_number: number
          page_content: string
          page_number: number
          semester: string
          subject: string
          unit_name: string
          unit_number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          grade?: string
          id?: string
          lesson_name?: string
          lesson_number?: number
          page_content?: string
          page_number?: number
          semester?: string
          subject?: string
          unit_name?: string
          unit_number?: number
          updated_at?: string
        }
        Relationships: []
      }
      jordanian_textbooks: {
        Row: {
          book_name: string
          created_at: string | null
          created_by: string | null
          extracted_text: string | null
          file_size_mb: number | null
          file_url: string
          gemini_file_name: string | null
          gemini_file_uri: string | null
          grade: string
          id: string
          is_active: boolean | null
          page_count: number | null
          semester: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          book_name: string
          created_at?: string | null
          created_by?: string | null
          extracted_text?: string | null
          file_size_mb?: number | null
          file_url: string
          gemini_file_name?: string | null
          gemini_file_uri?: string | null
          grade: string
          id?: string
          is_active?: boolean | null
          page_count?: number | null
          semester: string
          subject: string
        }
        Update: {
          book_name?: string
          created_at?: string | null
          created_by?: string | null
          extracted_text?: string | null
          file_size_mb?: number | null
          file_url?: string
          gemini_file_name?: string | null
          gemini_file_uri?: string | null
          grade?: string
          id?: string
          is_active?: boolean | null
          page_count?: number | null
          semester?: string
          subject?: string
        }
        Relationships: []
      }
      khuta_guide_hits: {
        Row: {
          at: string
          caller: string
          id: number
        }
        ComputedFields: never
        Insert: {
          at?: string
          caller: string
          id?: number
        }
        Update: {
          at?: string
          caller?: string
          id?: number
        }
        Relationships: []
      }
      lab_experiments: {
        Row: {
          aliases: string[]
          concept: string | null
          created_at: string
          description: string | null
          difficulty: string | null
          duration_min: number | null
          grades: number[]
          html_file: string | null
          id: string
          is_published: boolean
          kind: string
          offline: boolean
          perf_weight: number
          quiz_ref: string | null
          route: string | null
          slug: string
          sort_order: number
          sources: string[]
          subject: string
          thumbnail_url: string | null
          title: string
          units: string[]
          updated_at: string
          updated_by: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          concept?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          duration_min?: number | null
          grades?: number[]
          html_file?: string | null
          id?: string
          is_published?: boolean
          kind: string
          offline?: boolean
          perf_weight?: number
          quiz_ref?: string | null
          route?: string | null
          slug: string
          sort_order?: number
          sources?: string[]
          subject: string
          thumbnail_url?: string | null
          title: string
          units?: string[]
          updated_at?: string
          updated_by?: string | null
          video_url?: string | null
        }
        Update: {
          aliases?: string[]
          concept?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          duration_min?: number | null
          grades?: number[]
          html_file?: string | null
          id?: string
          is_published?: boolean
          kind?: string
          offline?: boolean
          perf_weight?: number
          quiz_ref?: string | null
          route?: string | null
          slug?: string
          sort_order?: number
          sources?: string[]
          subject?: string
          thumbnail_url?: string | null
          title?: string
          units?: string[]
          updated_at?: string
          updated_by?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      learning_events: {
        Row: {
          correct: boolean | null
          created_at: string
          duration_s: number | null
          grade: string | null
          id: number
          item_ref: string | null
          kind: string
          max_score: number | null
          meta: NonNullable<Json>
          score: number | null
          source_id: string | null
          subject: string | null
          unit: string | null
          user_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          correct?: boolean | null
          created_at?: string
          duration_s?: number | null
          grade?: string | null
          id?: never
          item_ref?: string | null
          kind: string
          max_score?: number | null
          meta?: NonNullable<Json>
          score?: number | null
          source_id?: string | null
          subject?: string | null
          unit?: string | null
          user_id: string
          verified?: boolean
        }
        Update: {
          correct?: boolean | null
          created_at?: string
          duration_s?: number | null
          grade?: string | null
          id?: never
          item_ref?: string | null
          kind?: string
          max_score?: number | null
          meta?: NonNullable<Json>
          score?: number | null
          source_id?: string | null
          subject?: string | null
          unit?: string | null
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      messages: {
        Row: {
          created_at: string
          id: string
          message_text: string
          receiver_id: string | null
          room_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_text: string
          receiver_id?: string | null
          room_id?: string | null
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_text?: string
          receiver_id?: string | null
          room_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      mudam_certificates: {
        Row: {
          cert_code: string
          id: string
          issued_at: string | null
          metadata: Json | null
          project_name: string
          total_offset_kg: number
          user_id: string
          waste_diverted_kg: number
        }
        ComputedFields: never
        Insert: {
          cert_code: string
          id?: string
          issued_at?: string | null
          metadata?: Json | null
          project_name: string
          total_offset_kg: number
          user_id: string
          waste_diverted_kg: number
        }
        Update: {
          cert_code?: string
          id?: string
          issued_at?: string | null
          metadata?: Json | null
          project_name?: string
          total_offset_kg?: number
          user_id?: string
          waste_diverted_kg?: number
        }
        Relationships: []
      }
      mudam_generated_projects: {
        Row: {
          cost_usd: number | null
          created_at: string
          id: string
          ip_hash: string | null
          level: string | null
          materials: string | null
          model: string | null
          name: string | null
          project: NonNullable<Json>
          project_type: string | null
          user_email: string | null
          user_id: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost_usd?: number | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          level?: string | null
          materials?: string | null
          model?: string | null
          name?: string | null
          project: NonNullable<Json>
          project_type?: string | null
          user_email?: string | null
          user_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          cost_usd?: number | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          level?: string | null
          materials?: string | null
          model?: string | null
          name?: string | null
          project?: NonNullable<Json>
          project_type?: string | null
          user_email?: string | null
          user_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      mudam_profiles: {
        Row: {
          avatar_url: string | null
          co2_saved_kg: number | null
          completed_projects: number | null
          created_at: string | null
          email: string | null
          environmental_points: number | null
          full_name: string | null
          id: string
          role: string | null
          school: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          co2_saved_kg?: number | null
          completed_projects?: number | null
          created_at?: string | null
          email?: string | null
          environmental_points?: number | null
          full_name?: string | null
          id: string
          role?: string | null
          school?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          co2_saved_kg?: number | null
          completed_projects?: number | null
          created_at?: string | null
          email?: string | null
          environmental_points?: number | null
          full_name?: string | null
          id?: string
          role?: string | null
          school?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mudam_saved_projects: {
        Row: {
          created_at: string | null
          description: string | null
          difficulty: string | null
          estimated_time: string | null
          id: string
          image_url: string | null
          lca_metrics: Json | null
          materials: Json | null
          steps: Json | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          estimated_time?: string | null
          id?: string
          image_url?: string | null
          lca_metrics?: Json | null
          materials?: Json | null
          steps?: Json | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          estimated_time?: string | null
          id?: string
          image_url?: string | null
          lca_metrics?: Json | null
          materials?: Json | null
          steps?: Json | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      mudam_usage_events: {
        Row: {
          cost_usd: number | null
          created_at: string
          duration_ms: number | null
          id: number
          ip_hash: string | null
          kind: string
          meta: NonNullable<Json>
          model: string | null
          status: string
          tokens: number | null
          user_email: string | null
          user_id: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost_usd?: number | null
          created_at?: string
          duration_ms?: number | null
          id?: never
          ip_hash?: string | null
          kind: string
          meta?: NonNullable<Json>
          model?: string | null
          status?: string
          tokens?: number | null
          user_email?: string | null
          user_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          cost_usd?: number | null
          created_at?: string
          duration_ms?: number | null
          id?: never
          ip_hash?: string | null
          kind?: string
          meta?: NonNullable<Json>
          model?: string | null
          status?: string
          tokens?: number | null
          user_email?: string | null
          user_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      omni_mind_decks: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          known: NonNullable<Json>
          session_id: string | null
          studied_at: string | null
          subject: string
          title: string
          topic: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          known?: NonNullable<Json>
          session_id?: string | null
          studied_at?: string | null
          subject?: string
          title: string
          topic?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          known?: NonNullable<Json>
          session_id?: string | null
          studied_at?: string | null
          subject?: string
          title?: string
          topic?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "omni_mind_decks_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "omni_mind_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      omni_mind_maps: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          session_id: string | null
          theme_id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          session_id?: string | null
          theme_id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          session_id?: string | null
          theme_id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "omni_mind_maps_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "omni_mind_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      omni_mind_messages: {
        Row: {
          attachments: Json | null
          content: string
          created_at: string
          id: number
          role: string
          session_id: string
          tool_call_id: string | null
          tool_calls: Json | null
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          content?: string
          created_at?: string
          id?: number
          role: string
          session_id: string
          tool_call_id?: string | null
          tool_calls?: Json | null
        }
        Update: {
          attachments?: Json | null
          content?: string
          created_at?: string
          id?: number
          role?: string
          session_id?: string
          tool_call_id?: string | null
          tool_calls?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "omni_mind_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "omni_mind_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      omni_mind_quizzes: {
        Row: {
          answers: Json | null
          completed_at: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          score: number | null
          session_id: string | null
          subject: string
          title: string
          topic: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string
          data: NonNullable<Json>
          id?: string
          score?: number | null
          session_id?: string | null
          subject?: string
          title: string
          topic?: string | null
          user_id: string
        }
        Update: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          score?: number | null
          session_id?: string | null
          subject?: string
          title?: string
          topic?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "omni_mind_quizzes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "omni_mind_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      omni_mind_sessions: {
        Row: {
          created_at: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      online_exam_submissions: {
        Row: {
          answers: NonNullable<Json>
          auto_score: number
          auto_total: number
          exam_id: string
          final_score: number | null
          graded_at: string | null
          id: string
          manual_pending: number
          manual_scores: NonNullable<Json>
          results: NonNullable<Json>
          student_info: NonNullable<Json>
          student_name: string
          student_name_norm: string
          submitted_at: string
          time_taken_seconds: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          auto_score?: number
          auto_total?: number
          exam_id: string
          final_score?: number | null
          graded_at?: string | null
          id?: string
          manual_pending?: number
          manual_scores?: NonNullable<Json>
          results?: NonNullable<Json>
          student_info?: NonNullable<Json>
          student_name: string
          student_name_norm: string
          submitted_at?: string
          time_taken_seconds?: number | null
          user_id?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          auto_score?: number
          auto_total?: number
          exam_id?: string
          final_score?: number | null
          graded_at?: string | null
          id?: string
          manual_pending?: number
          manual_scores?: NonNullable<Json>
          results?: NonNullable<Json>
          student_info?: NonNullable<Json>
          student_name?: string
          student_name_norm?: string
          submitted_at?: string
          time_taken_seconds?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "online_exam_submissions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "online_exams"
            referencedColumns: ["id"]
          },
        ]
      }
      online_exams: {
        Row: {
          created_at: string
          exam: NonNullable<Json>
          grade: string | null
          id: string
          is_active: boolean
          join_code: string | null
          owner_id: string
          settings: NonNullable<Json>
          subject: string | null
          title: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam: NonNullable<Json>
          grade?: string | null
          id?: string
          is_active?: boolean
          join_code?: string | null
          owner_id: string
          settings?: NonNullable<Json>
          subject?: string | null
          title: string
          token: string
        }
        Update: {
          created_at?: string
          exam?: NonNullable<Json>
          grade?: string | null
          id?: string
          is_active?: boolean
          join_code?: string | null
          owner_id?: string
          settings?: NonNullable<Json>
          subject?: string | null
          title?: string
          token?: string
        }
        Relationships: []
      }
      parent_link_attempts: {
        Row: {
          at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          user_id: string
        }
        Update: {
          at?: string
          user_id?: string
        }
        Relationships: []
      }
      parent_link_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          student_user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          student_user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          student_user_id?: string
        }
        Relationships: []
      }
      parent_links: {
        Row: {
          created_at: string
          parent_user_id: string
          student_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          parent_user_id: string
          student_user_id: string
        }
        Update: {
          created_at?: string
          parent_user_id?: string
          student_user_id?: string
        }
        Relationships: []
      }
      parents: {
        Row: {
          created_at: string
          grade: string
          id: string
          parent_name: string
          school_id: string | null
          school_name: string
          section: string
          student_name: string
          updated_at: string
          user_id: string
          weekly_email: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade: string
          id?: string
          parent_name: string
          school_id?: string | null
          school_name: string
          section: string
          student_name: string
          updated_at?: string
          user_id: string
          weekly_email?: boolean
        }
        Update: {
          created_at?: string
          grade?: string
          id?: string
          parent_name?: string
          school_id?: string | null
          school_name?: string
          section?: string
          student_name?: string
          updated_at?: string
          user_id?: string
          weekly_email?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "parents_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_complaints: {
        Row: {
          category: string | null
          created_at: string
          description: string
          email: string | null
          id: string
          name: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description: string
          email?: string | null
          id?: string
          name: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string
          email?: string | null
          id?: string
          name?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      points_ledger: {
        Row: {
          created_at: string
          created_by: string | null
          edited_at: string | null
          edited_by: string | null
          id: string
          kind: string
          points: number
          reason: string
          team_task_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          kind: string
          points: number
          reason: string
          team_task_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          kind?: string
          points?: number
          reason?: string
          team_task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_ledger_team_task_id_fkey"
            columns: ["team_task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      points_settings: {
        Row: {
          exclude_after_days: number
          id: boolean
          late_per_day: number
          max_photos: number
          max_sources: number
          on_time: number
          per_photo: number
          quality: number
          rescue: number
          role_base: NonNullable<Json>
          role_excellence: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          exclude_after_days?: number
          id?: boolean
          late_per_day?: number
          max_photos?: number
          max_sources?: number
          on_time?: number
          per_photo?: number
          quality?: number
          rescue?: number
          role_base?: NonNullable<Json>
          role_excellence?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          exclude_after_days?: number
          id?: boolean
          late_per_day?: number
          max_photos?: number
          max_sources?: number
          on_time?: number
          per_photo?: number
          quality?: number
          rescue?: number
          role_base?: NonNullable<Json>
          role_excellence?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      posts: {
        Row: {
          author_id: string | null
          content: string | null
          created_at: string | null
          id: string
          likes_count: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          likes_count?: number | null
          title: string
        }
        Update: {
          author_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          likes_count?: number | null
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          has_seen_welcome_guide: boolean | null
          id: string
          score: number | null
          solved_puzzles: number | null
          usage_time: number | null
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          has_seen_welcome_guide?: boolean | null
          id: string
          score?: number | null
          solved_puzzles?: number | null
          usage_time?: number | null
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          has_seen_welcome_guide?: boolean | null
          id?: string
          score?: number | null
          solved_puzzles?: number | null
          usage_time?: number | null
          username?: string
        }
        Relationships: []
      }
      reference_book_chunks: {
        Row: {
          book_id: string
          chunk_index: number
          content: string
          created_at: string
          id: string
          page_number: number | null
          search: unknown
        }
        ComputedFields: never
        Insert: {
          book_id: string
          chunk_index: number
          content: string
          created_at?: string
          id?: string
          page_number?: number | null
          search?: never
        }
        Update: {
          book_id?: string
          chunk_index?: number
          content?: string
          created_at?: string
          id?: string
          page_number?: number | null
          search?: never
        }
        Relationships: [
          {
            foreignKeyName: "reference_book_chunks_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "reference_books"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_books: {
        Row: {
          created_at: string
          error_message: string | null
          extracted_chars: number
          extraction_method: string | null
          grade: string | null
          id: string
          mime_type: string
          original_filename: string
          processed_at: string | null
          processed_pages: number
          semester: string | null
          size_bytes: number
          status: string
          storage_key: string
          subject: string | null
          title: string
          total_pages: number | null
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          extracted_chars?: number
          extraction_method?: string | null
          grade?: string | null
          id?: string
          mime_type: string
          original_filename: string
          processed_at?: string | null
          processed_pages?: number
          semester?: string | null
          size_bytes: number
          status?: string
          storage_key: string
          subject?: string | null
          title: string
          total_pages?: number | null
          uploaded_by: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          extracted_chars?: number
          extraction_method?: string | null
          grade?: string | null
          id?: string
          mime_type?: string
          original_filename?: string
          processed_at?: string | null
          processed_pages?: number
          semester?: string | null
          size_bytes?: number
          status?: string
          storage_key?: string
          subject?: string | null
          title?: string
          total_pages?: number | null
          uploaded_by?: string
        }
        Relationships: []
      }
      school_broadcasts: {
        Row: {
          acknowledged_count: number | null
          audience_label: string | null
          author: string | null
          category: string | null
          category_label: string | null
          content: string
          created_at: string | null
          id: string
          target_audience: string | null
          title: string
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_count?: number | null
          audience_label?: string | null
          author?: string | null
          category?: string | null
          category_label?: string | null
          content: string
          created_at?: string | null
          id?: string
          target_audience?: string | null
          title: string
          views_count?: number | null
        }
        Update: {
          acknowledged_count?: number | null
          audience_label?: string | null
          author?: string | null
          category?: string | null
          category_label?: string | null
          content?: string
          created_at?: string | null
          id?: string
          target_audience?: string | null
          title?: string
          views_count?: number | null
        }
        Relationships: []
      }
      school_news: {
        Row: {
          author_id: string
          author_name: string
          category: string | null
          created_at: string
          description: string
          id: string
          image_url: string | null
          is_pinned: boolean | null
          likes_count: number | null
          title: string
          updated_at: string
          video_url: string | null
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name: string
          category?: string | null
          created_at?: string
          description: string
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          likes_count?: number | null
          title: string
          updated_at?: string
          video_url?: string | null
          views_count?: number | null
        }
        Update: {
          author_id?: string
          author_name?: string
          category?: string | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          likes_count?: number | null
          title?: string
          updated_at?: string
          video_url?: string | null
          views_count?: number | null
        }
        Relationships: []
      }
      school_news_comments: {
        Row: {
          comment_text: string
          created_at: string
          id: string
          news_id: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          comment_text: string
          created_at?: string
          id?: string
          news_id: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          comment_text?: string
          created_at?: string
          id?: string
          news_id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_news_comments_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "school_news"
            referencedColumns: ["id"]
          },
        ]
      }
      school_news_likes: {
        Row: {
          created_at: string
          id: string
          news_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          news_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          news_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_news_likes_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "school_news"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          active: boolean
          created_at: string
          directorate: string | null
          id: string
          name: string
          name_norm: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          directorate?: string | null
          id?: string
          name: string
          name_norm?: never
          verified?: boolean
        }
        Update: {
          active?: boolean
          created_at?: string
          directorate?: string | null
          id?: string
          name?: string
          name_norm?: never
          verified?: boolean
        }
        Relationships: []
      }
      scientific_journals: {
        Row: {
          author: string | null
          cover_image_url: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          pdf_url: string
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          cover_image_url: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          pdf_url: string
          subject: string
          title: string
        }
        Update: {
          author?: string | null
          cover_image_url?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          pdf_url?: string
          subject?: string
          title?: string
        }
        Relationships: []
      }
      sign_corpus_samples: {
        Row: {
          created_at: string
          duration_ms: number
          frame_count: number
          gloss: string
          hands_ratio: number
          id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          signer_id: string
          spec_version: number
          status: string
          storage_path: string
          user_id: string
          word_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms: number
          frame_count: number
          gloss: string
          hands_ratio: number
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          signer_id: string
          spec_version: number
          status?: string
          storage_path: string
          user_id?: string
          word_id: string
        }
        Update: {
          created_at?: string
          duration_ms?: number
          frame_count?: number
          gloss?: string
          hands_ratio?: number
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          signer_id?: string
          spec_version?: number
          status?: string
          storage_path?: string
          user_id?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sign_corpus_samples_signer_id_fkey"
            columns: ["signer_id"]
            isOneToOne: false
            referencedRelation: "sign_corpus_signers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sign_corpus_samples_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "sign_corpus_words"
            referencedColumns: ["id"]
          },
        ]
      }
      sign_corpus_signers: {
        Row: {
          age_group: string | null
          allow_credit: boolean
          consent_at: string
          consent_version: number
          created_at: string
          display_name: string | null
          dominant_hand: string
          hearing_status: string | null
          id: string
          region: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age_group?: string | null
          allow_credit?: boolean
          consent_at?: string
          consent_version: number
          created_at?: string
          display_name?: string | null
          dominant_hand: string
          hearing_status?: string | null
          id?: string
          region?: string | null
          user_id?: string
        }
        Update: {
          age_group?: string | null
          allow_credit?: boolean
          consent_at?: string
          consent_version?: number
          created_at?: string
          display_name?: string | null
          dominant_hand?: string
          hearing_status?: string | null
          id?: string
          region?: string | null
          user_id?: string
        }
        Relationships: []
      }
      sign_corpus_words: {
        Row: {
          active: boolean
          category: string
          created_at: string
          dict_page: number | null
          gloss: string
          id: string
          language: string
          sort: number
          source: string
          synonyms: string[]
          target_per_signer: number
          word_ar: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          dict_page?: number | null
          gloss: string
          id?: string
          language?: string
          sort?: number
          source?: string
          synonyms?: string[]
          target_per_signer?: number
          word_ar: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          dict_page?: number | null
          gloss?: string
          id?: string
          language?: string
          sort?: number
          source?: string
          synonyms?: string[]
          target_per_signer?: number
          word_ar?: string
        }
        Relationships: []
      }
      sign_dictionary: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          hands_count: number | null
          handshape: string | null
          id: string
          image_url: string | null
          language: string
          movement: string | null
          updated_at: string
          video_url: string | null
          word: string
          word_normalized: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          hands_count?: number | null
          handshape?: string | null
          id?: string
          image_url?: string | null
          language: string
          movement?: string | null
          updated_at?: string
          video_url?: string | null
          word: string
          word_normalized: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          hands_count?: number | null
          handshape?: string | null
          id?: string
          image_url?: string | null
          language?: string
          movement?: string | null
          updated_at?: string
          video_url?: string | null
          word?: string
          word_normalized?: string
        }
        Relationships: []
      }
      sign_language_dictionary: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          sign_gif_url: string | null
          sign_image_url: string | null
          sign_video_url: string | null
          word_arabic: string
          word_english: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          sign_gif_url?: string | null
          sign_image_url?: string | null
          sign_video_url?: string | null
          word_arabic: string
          word_english?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          sign_gif_url?: string | null
          sign_image_url?: string | null
          sign_video_url?: string | null
          word_arabic?: string
          word_english?: string | null
        }
        Relationships: []
      }
      sign_vocab_overrides: {
        Row: {
          created_at: string
          lang_code: string
          notes: string | null
          updated_at: string
          updated_by: string | null
          vocab: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lang_code: string
          notes?: string | null
          updated_at?: string
          updated_by?: string | null
          vocab: NonNullable<Json>
        }
        Update: {
          created_at?: string
          lang_code?: string
          notes?: string | null
          updated_at?: string
          updated_by?: string | null
          vocab?: NonNullable<Json>
        }
        Relationships: []
      }
      sign_vocab_version: {
        Row: {
          id: number
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          updated_at?: string
          version?: number
        }
        Update: {
          id?: number
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      spaced_lessons: {
        Row: {
          created_at: string | null
          current_review_index: number | null
          difficulty: string
          first_study_date: string
          id: string
          is_completed: boolean | null
          lesson_name: string
          study_duration: number | null
          subject_name: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_review_index?: number | null
          difficulty?: string
          first_study_date: string
          id?: string
          is_completed?: boolean | null
          lesson_name: string
          study_duration?: number | null
          subject_name: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_review_index?: number | null
          difficulty?: string
          first_study_date?: string
          id?: string
          is_completed?: boolean | null
          lesson_name?: string
          study_duration?: number | null
          subject_name?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      spaced_reviews: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          is_completed: boolean | null
          lesson_id: string
          memory_retention: number | null
          review_number: number
          scheduled_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          lesson_id: string
          memory_retention?: number | null
          review_number: number
          scheduled_date: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          lesson_id?: string
          memory_retention?: number | null
          review_number?: number
          scheduled_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaced_reviews_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "spaced_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      spaced_stats: {
        Row: {
          completed_reviews: number | null
          created_at: string | null
          date: string
          id: string
          streak_days: number | null
          total_study_minutes: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_reviews?: number | null
          created_at?: string | null
          date?: string
          id?: string
          streak_days?: number | null
          total_study_minutes?: number | null
          user_id: string
        }
        Update: {
          completed_reviews?: number | null
          created_at?: string | null
          date?: string
          id?: string
          streak_days?: number | null
          total_study_minutes?: number | null
          user_id?: string
        }
        Relationships: []
      }
      student_alerts: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          id: number
          kind: string
          resolved_at: string | null
          severity: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          kind: string
          resolved_at?: string | null
          severity: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          kind?: string
          resolved_at?: string | null
          severity?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      student_assistant_usage: {
        Row: {
          answer: string | null
          created_at: string | null
          grade: string
          id: string
          question: string
          sources: Json | null
          student_name: string
          subject_detected: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          created_at?: string | null
          grade: string
          id?: string
          question: string
          sources?: Json | null
          student_name: string
          subject_detected?: string | null
          user_id?: string | null
        }
        Update: {
          answer?: string | null
          created_at?: string | null
          grade?: string
          id?: string
          question?: string
          sources?: Json | null
          student_name?: string
          subject_detected?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      student_badges: {
        Row: {
          awarded_at: string
          badge: string
          challenge_id: string | null
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string
          badge: string
          challenge_id?: string | null
          id?: never
          user_id: string
        }
        Update: {
          awarded_at?: string
          badge?: string
          challenge_id?: string | null
          id?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_badges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      student_projects: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          project_description: string
          project_name: string
          school_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          project_description: string
          project_name: string
          school_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          project_description?: string
          project_name?: string
          school_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          created_at: string
          grade: string
          id: string
          school_id: string | null
          school_name: string
          section: string
          student_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade: string
          id?: string
          school_id?: string | null
          school_name: string
          section: string
          student_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          grade?: string
          id?: string
          school_id?: string | null
          school_name?: string
          section?: string
          student_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      study_events: {
        Row: {
          created_at: string | null
          date: string
          end_time: string
          id: string
          notes: string | null
          start_time: string
          subject: string
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          date: string
          end_time: string
          id?: string
          notes?: string | null
          start_time: string
          subject: string
          title: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string
          end_time?: string
          id?: string
          notes?: string | null
          start_time?: string
          subject?: string
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      subject_puzzles: {
        Row: {
          correct_answer: string
          created_at: string
          created_by: string | null
          difficulty: string
          id: string
          image: string | null
          options: string[]
          points: number
          question: string
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          correct_answer: string
          created_at?: string
          created_by?: string | null
          difficulty: string
          id?: string
          image?: string | null
          options: string[]
          points: number
          question: string
          subject: string
          title: string
        }
        Update: {
          correct_answer?: string
          created_at?: string
          created_by?: string | null
          difficulty?: string
          id?: string
          image?: string | null
          options?: string[]
          points?: number
          question?: string
          subject?: string
          title?: string
        }
        Relationships: []
      }
      supabase_connections: {
        Row: {
          anon_key: string
          created_at: string | null
          id: string
          is_active: boolean | null
          last_verified_at: string | null
          project_id: string | null
          schema_name: string | null
          service_role_key: string | null
          supabase_url: string
          tables_cache: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          anon_key: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_verified_at?: string | null
          project_id?: string | null
          schema_name?: string | null
          service_role_key?: string | null
          supabase_url: string
          tables_cache?: Json | null
          updated_at?: string | null
        }
        Update: {
          anon_key?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_verified_at?: string | null
          project_id?: string | null
          schema_name?: string | null
          service_role_key?: string | null
          supabase_url?: string
          tables_cache?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supabase_connections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "ai_builder_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      tawjihi_files: {
        Row: {
          category: string
          created_at: string
          description: string
          file_name: string
          file_url: string
          grade: string
          id: string
          subject: string
          teacher_name: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description: string
          file_name: string
          file_url: string
          grade: string
          id?: string
          subject: string
          teacher_name?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          file_name?: string
          file_url?: string
          grade?: string
          id?: string
          subject?: string
          teacher_name?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      teacher_project_messages: {
        Row: {
          admin_id: string
          created_at: string
          id: string
          message: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          created_at?: string
          id?: string
          message: string
          project_id: string
        }
        Update: {
          admin_id?: string
          created_at?: string
          id?: string
          message?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_project_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "teacher_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_projects: {
        Row: {
          admin_id: string | null
          created_at: string
          description: string
          id: string
          images: string[] | null
          member_id: string
          status: string | null
          teacher_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          created_at?: string
          description: string
          id?: string
          images?: string[] | null
          member_id: string
          status?: string | null
          teacher_name: string
          updated_at?: string
        }
        Update: {
          admin_id?: string | null
          created_at?: string
          description?: string
          id?: string
          images?: string[] | null
          member_id?: string
          status?: string | null
          teacher_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      teachers: {
        Row: {
          created_at: string
          grades_sections: NonNullable<Json>
          homeroom_class: string
          id: string
          school_id: string | null
          school_name: string
          subject_taught: string
          teacher_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grades_sections?: NonNullable<Json>
          homeroom_class: string
          id?: string
          school_id?: string | null
          school_name: string
          subject_taught: string
          teacher_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          grades_sections?: NonNullable<Json>
          homeroom_class?: string
          id?: string
          school_id?: string | null
          school_name?: string
          subject_taught?: string
          teacher_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teachers_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          created_by: string | null
          display_name: string | null
          email: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          display_name?: string | null
          email: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_name?: string | null
          email?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      team_messages: {
        Row: {
          body: string | null
          created_at: string
          id: string
          image_path: string | null
          poll_id: string | null
          recipient_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          image_path?: string | null
          poll_id?: string | null
          recipient_id?: string | null
          sender_id?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          image_path?: string | null
          poll_id?: string | null
          recipient_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_messages_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "team_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      team_notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          recipient_role: string
          recipient_user_id: string | null
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          recipient_role: string
          recipient_user_id?: string | null
          task_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          recipient_role?: string
          recipient_user_id?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      team_plan_marks: {
        Row: {
          created_at: string
          day: string
          id: string
          kind: string
          label: string
          member_email: string | null
          role: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          id?: string
          kind?: string
          label: string
          member_email?: string | null
          role?: string | null
        }
        Update: {
          created_at?: string
          day?: string
          id?: string
          kind?: string
          label?: string
          member_email?: string | null
          role?: string | null
        }
        Relationships: []
      }
      team_poll_votes: {
        Row: {
          created_at: string
          option_index: number
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_index: number
          poll_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "team_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      team_polls: {
        Row: {
          closed: boolean
          created_at: string
          created_by: string
          id: string
          options: string[]
          question: string
        }
        ComputedFields: never
        Insert: {
          closed?: boolean
          created_at?: string
          created_by?: string
          id?: string
          options: string[]
          question: string
        }
        Update: {
          closed?: boolean
          created_at?: string
          created_by?: string
          id?: string
          options?: string[]
          question?: string
        }
        Relationships: []
      }
      team_settings: {
        Row: {
          default_work_days: number[]
          default_work_end: string
          default_work_start: string
          id: boolean
          role_limits: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          default_work_days?: number[]
          default_work_end?: string
          default_work_start?: string
          id?: boolean
          role_limits?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          default_work_days?: number[]
          default_work_end?: string
          default_work_start?: string
          id?: boolean
          role_limits?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      team_task_submissions: {
        Row: {
          created_at: string
          description: string | null
          extra_answers: NonNullable<Json>
          id: string
          images: string[]
          problem_location: string | null
          school_name: string | null
          submitted_by: string
          task_id: string
          teacher_names: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          extra_answers?: NonNullable<Json>
          id?: string
          images?: string[]
          problem_location?: string | null
          school_name?: string | null
          submitted_by: string
          task_id: string
          teacher_names?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          extra_answers?: NonNullable<Json>
          id?: string
          images?: string[]
          problem_location?: string | null
          school_name?: string | null
          submitted_by?: string
          task_id?: string
          teacher_names?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_task_submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      team_task_submissions_archive: {
        Row: {
          created_at: string
          description: string | null
          extra_answers: NonNullable<Json>
          id: string
          images: string[]
          problem_location: string | null
          school_name: string | null
          submitted_by: string
          task_id: string
          teacher_names: string | null
        }
        ComputedFields: never
        Insert: {
          created_at: string
          description?: string | null
          extra_answers: NonNullable<Json>
          id: string
          images: string[]
          problem_location?: string | null
          school_name?: string | null
          submitted_by: string
          task_id: string
          teacher_names?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          extra_answers?: NonNullable<Json>
          id?: string
          images?: string[]
          problem_location?: string | null
          school_name?: string | null
          submitted_by?: string
          task_id?: string
          teacher_names?: string | null
        }
        Relationships: []
      }
      team_tasks: {
        Row: {
          assignee_role: string
          assignee_user_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          details: string | null
          due_at: string | null
          emailed_at: string | null
          extra_requirements: string[]
          id: string
          points: number | null
          publish_at: string | null
          quality_at: string | null
          quality_by: string | null
          quality_note: string | null
          quality_status: string | null
          source_task_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_role: string
          assignee_user_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          details?: string | null
          due_at?: string | null
          emailed_at?: string | null
          extra_requirements?: string[]
          id?: string
          points?: number | null
          publish_at?: string | null
          quality_at?: string | null
          quality_by?: string | null
          quality_note?: string | null
          quality_status?: string | null
          source_task_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee_role?: string
          assignee_user_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          details?: string | null
          due_at?: string | null
          emailed_at?: string | null
          extra_requirements?: string[]
          id?: string
          points?: number | null
          publish_at?: string | null
          quality_at?: string | null
          quality_by?: string | null
          quality_note?: string | null
          quality_status?: string | null
          source_task_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_tasks_source_task_id_fkey"
            columns: ["source_task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      team_tasks_archive: {
        Row: {
          archive_reason: string | null
          archived_at: string | null
          assignee_role: string
          assignee_user_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          details: string | null
          due_at: string | null
          emailed_at: string | null
          extra_requirements: string[]
          id: string
          points: number | null
          publish_at: string | null
          quality_at: string | null
          quality_by: string | null
          quality_note: string | null
          quality_status: string | null
          source_task_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archive_reason?: string | null
          archived_at?: string | null
          assignee_role: string
          assignee_user_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at: string
          created_by?: string | null
          details?: string | null
          due_at?: string | null
          emailed_at?: string | null
          extra_requirements: string[]
          id: string
          points?: number | null
          publish_at?: string | null
          quality_at?: string | null
          quality_by?: string | null
          quality_note?: string | null
          quality_status?: string | null
          source_task_id?: string | null
          status: string
          title: string
          updated_at: string
        }
        Update: {
          archive_reason?: string | null
          archived_at?: string | null
          assignee_role?: string
          assignee_user_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          details?: string | null
          due_at?: string | null
          emailed_at?: string | null
          extra_requirements?: string[]
          id?: string
          points?: number | null
          publish_at?: string | null
          quality_at?: string | null
          quality_by?: string | null
          quality_note?: string | null
          quality_status?: string | null
          source_task_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      tenant_members: {
        Row: {
          created_at: string | null
          id: string
          permissions: Json | null
          role: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          permissions?: Json | null
          role?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          permissions?: Json | null
          role?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          owner_user_id: string
          plan: string | null
          settings: Json | null
          slug: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          owner_user_id: string
          plan?: string | null
          settings?: Json | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          owner_user_id?: string
          plan?: string | null
          settings?: Json | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      terminal_agent_settings: {
        Row: {
          agent: string
          model: string | null
          model_label: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          agent: string
          model?: string | null
          model_label?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          agent?: string
          model?: string | null
          model_label?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      terminal_command_logs: {
        Row: {
          command: string
          created_at: string
          duration_ms: number | null
          id: number
          output_preview: string | null
          session_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          command: string
          created_at?: string
          duration_ms?: number | null
          id?: number
          output_preview?: string | null
          session_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          command?: string
          created_at?: string
          duration_ms?: number | null
          id?: number
          output_preview?: string | null
          session_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "terminal_command_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "user_terminal_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      terminal_deploy_requests: {
        Row: {
          agent: string | null
          branch: string | null
          changed_files: NonNullable<Json>
          claimed_at: string | null
          commit_message: string
          commit_sha: string | null
          completed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          details: string | null
          device_id: string | null
          diff_hash: string
          diff_preview: string | null
          id: string
          job_id: string | null
          project: string
          prompt: string | null
          result_log: string | null
          status: string
          summary: string | null
          updated_at: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          agent?: string | null
          branch?: string | null
          changed_files?: NonNullable<Json>
          claimed_at?: string | null
          commit_message: string
          commit_sha?: string | null
          completed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          details?: string | null
          device_id?: string | null
          diff_hash: string
          diff_preview?: string | null
          id?: string
          job_id?: string | null
          project?: string
          prompt?: string | null
          result_log?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          agent?: string | null
          branch?: string | null
          changed_files?: NonNullable<Json>
          claimed_at?: string | null
          commit_message?: string
          commit_sha?: string | null
          completed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          details?: string | null
          device_id?: string | null
          diff_hash?: string
          diff_preview?: string | null
          id?: string
          job_id?: string | null
          project?: string
          prompt?: string | null
          result_log?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terminal_deploy_requests_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "bridge_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terminal_deploy_requests_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "bridge_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_quotas: {
        Row: {
          agent: string
          agent_usage_day: string
          allow_antigravity: boolean
          allow_claude: boolean
          allow_shell: boolean
          antigravity_daily_messages: number
          antigravity_daily_tokens: number | null
          antigravity_hours_end: number | null
          antigravity_hours_start: number | null
          antigravity_minutes: number | null
          antigravity_tokens_total: number
          antigravity_used_messages: number
          antigravity_used_tokens: number
          antigravity_window_started_at: string | null
          ban_reason: string | null
          banned: boolean
          claude_daily_messages: number
          claude_daily_tokens: number | null
          claude_tokens_total: number
          claude_used_messages: number
          claude_used_tokens: number
          created_at: string
          created_by: string | null
          daily_limit: number
          email: string
          enabled: boolean
          id: string
          note: string | null
          per_minute_limit: number
          session_minutes: number
          total_limit: number | null
          updated_at: string
          usage_day: string
          used_today: number
          used_total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent?: string
          agent_usage_day?: string
          allow_antigravity?: boolean
          allow_claude?: boolean
          allow_shell?: boolean
          antigravity_daily_messages?: number
          antigravity_daily_tokens?: number | null
          antigravity_hours_end?: number | null
          antigravity_hours_start?: number | null
          antigravity_minutes?: number | null
          antigravity_tokens_total?: number
          antigravity_used_messages?: number
          antigravity_used_tokens?: number
          antigravity_window_started_at?: string | null
          ban_reason?: string | null
          banned?: boolean
          claude_daily_messages?: number
          claude_daily_tokens?: number | null
          claude_tokens_total?: number
          claude_used_messages?: number
          claude_used_tokens?: number
          created_at?: string
          created_by?: string | null
          daily_limit?: number
          email: string
          enabled?: boolean
          id?: string
          note?: string | null
          per_minute_limit?: number
          session_minutes?: number
          total_limit?: number | null
          updated_at?: string
          usage_day?: string
          used_today?: number
          used_total?: number
          user_id: string
        }
        Update: {
          agent?: string
          agent_usage_day?: string
          allow_antigravity?: boolean
          allow_claude?: boolean
          allow_shell?: boolean
          antigravity_daily_messages?: number
          antigravity_daily_tokens?: number | null
          antigravity_hours_end?: number | null
          antigravity_hours_start?: number | null
          antigravity_minutes?: number | null
          antigravity_tokens_total?: number
          antigravity_used_messages?: number
          antigravity_used_tokens?: number
          antigravity_window_started_at?: string | null
          ban_reason?: string | null
          banned?: boolean
          claude_daily_messages?: number
          claude_daily_tokens?: number | null
          claude_tokens_total?: number
          claude_used_messages?: number
          claude_used_tokens?: number
          created_at?: string
          created_by?: string | null
          daily_limit?: number
          email?: string
          enabled?: boolean
          id?: string
          note?: string | null
          per_minute_limit?: number
          session_minutes?: number
          total_limit?: number | null
          updated_at?: string
          usage_day?: string
          used_today?: number
          used_total?: number
          user_id?: string
        }
        Relationships: []
      }
      user_accessibility_settings: {
        Row: {
          accessibility_mode: string | null
          created_at: string | null
          font_size: string | null
          high_contrast: boolean | null
          id: string
          preferred_voice: string | null
          reading_speed: number | null
          reduce_motion: boolean | null
          screen_reader: boolean | null
          sign_language: boolean | null
          text_to_speech: boolean | null
          updated_at: string | null
          user_id: string | null
          voice_input: boolean | null
        }
        ComputedFields: never
        Insert: {
          accessibility_mode?: string | null
          created_at?: string | null
          font_size?: string | null
          high_contrast?: boolean | null
          id?: string
          preferred_voice?: string | null
          reading_speed?: number | null
          reduce_motion?: boolean | null
          screen_reader?: boolean | null
          sign_language?: boolean | null
          text_to_speech?: boolean | null
          updated_at?: string | null
          user_id?: string | null
          voice_input?: boolean | null
        }
        Update: {
          accessibility_mode?: string | null
          created_at?: string | null
          font_size?: string | null
          high_contrast?: boolean | null
          id?: string
          preferred_voice?: string | null
          reading_speed?: number | null
          reduce_motion?: boolean | null
          screen_reader?: boolean | null
          sign_language?: boolean | null
          text_to_speech?: boolean | null
          updated_at?: string | null
          user_id?: string | null
          voice_input?: boolean | null
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: number
          kind: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: never
          kind: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: never
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_solved_puzzles: {
        Row: {
          id: string
          is_correct: boolean | null
          puzzle_id: string
          solved_at: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_correct?: boolean | null
          puzzle_id: string
          solved_at?: string
          subject: string
          user_id: string
        }
        Update: {
          id?: string
          is_correct?: boolean | null
          puzzle_id?: string
          solved_at?: string
          subject?: string
          user_id?: string
        }
        Relationships: []
      }
      user_terminal_sessions: {
        Row: {
          commands_count: number
          email: string
          ended_at: string | null
          ended_reason: string | null
          expires_at: string | null
          id: string
          is_principal: boolean
          last_activity_at: string
          started_at: string
          status: string
          terminated_by: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          commands_count?: number
          email: string
          ended_at?: string | null
          ended_reason?: string | null
          expires_at?: string | null
          id?: string
          is_principal?: boolean
          last_activity_at?: string
          started_at?: string
          status?: string
          terminated_by?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          commands_count?: number
          email?: string
          ended_at?: string | null
          ended_reason?: string | null
          expires_at?: string | null
          id?: string
          is_principal?: boolean
          last_activity_at?: string
          started_at?: string
          status?: string
          terminated_by?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          name: string | null
          role: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string | null
          role?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string | null
          role?: string | null
        }
        Relationships: []
      }
      vl_class_members: {
        Row: {
          class_id: string
          joined_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          joined_at?: string
          student_id: string
        }
        Update: {
          class_id?: string
          joined_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vl_class_members_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "vl_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      vl_classes: {
        Row: {
          created_at: string
          grade: string
          id: string
          join_code: string
          name: string
          subject: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade?: string
          id?: string
          join_code: string
          name: string
          subject?: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          grade?: string
          id?: string
          join_code?: string
          name?: string
          subject?: string
          teacher_id?: string
        }
        Relationships: []
      }
      vl_images: {
        Row: {
          caption: string
          created_at: string
          id: string
          lesson_id: string
          mime_type: string
          size_bytes: number
          status: string
          storage_key: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          lesson_id: string
          mime_type: string
          size_bytes: number
          status?: string
          storage_key: string
          uploaded_by: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          lesson_id?: string
          mime_type?: string
          size_bytes?: number
          status?: string
          storage_key?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "vl_images_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "vl_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      vl_lessons: {
        Row: {
          class_id: string
          created_at: string
          description: string
          id: string
          lesson_date: string
          title: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          description?: string
          id?: string
          lesson_date?: string
          title: string
        }
        Update: {
          class_id?: string
          created_at?: string
          description?: string
          id?: string
          lesson_date?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "vl_lessons_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "vl_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      volunteer_hours: {
        Row: {
          activity: string
          code: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          hours: number
          id: string
          initiative_id: string | null
          name: string
          note: string | null
          phone: string
          status: string
          worked_on: string
        }
        ComputedFields: never
        Insert: {
          activity: string
          code?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          hours: number
          id?: string
          initiative_id?: string | null
          name: string
          note?: string | null
          phone: string
          status?: string
          worked_on: string
        }
        Update: {
          activity?: string
          code?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          hours?: number
          id?: string
          initiative_id?: string | null
          name?: string
          note?: string | null
          phone?: string
          status?: string
          worked_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "volunteer_hours_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "volunteer_initiatives"
            referencedColumns: ["id"]
          },
        ]
      }
      volunteer_initiative_participants: {
        Row: {
          created_at: string
          id: string
          initiative_id: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          initiative_id: string
          name: string
          phone: string
        }
        Update: {
          created_at?: string
          id?: string
          initiative_id?: string
          name?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "volunteer_initiative_participants_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "volunteer_initiatives"
            referencedColumns: ["id"]
          },
        ]
      }
      volunteer_initiatives: {
        Row: {
          capacity: number
          category: string
          created_at: string
          decided_at: string | null
          decision_note: string | null
          ends_at: string | null
          governorate: string
          id: string
          location: string
          organization_name: string | null
          organizer_email: string | null
          organizer_name: string
          organizer_phone: string
          organizer_type: string
          remote: boolean
          skills: string[]
          starts_at: string
          status: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          capacity: number
          category: string
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          ends_at?: string | null
          governorate: string
          id?: string
          location: string
          organization_name?: string | null
          organizer_email?: string | null
          organizer_name: string
          organizer_phone: string
          organizer_type?: string
          remote?: boolean
          skills?: string[]
          starts_at: string
          status?: string
          summary: string
          title: string
        }
        Update: {
          capacity?: number
          category?: string
          created_at?: string
          decided_at?: string | null
          decision_note?: string | null
          ends_at?: string | null
          governorate?: string
          id?: string
          location?: string
          organization_name?: string | null
          organizer_email?: string | null
          organizer_name?: string
          organizer_phone?: string
          organizer_type?: string
          remote?: boolean
          skills?: string[]
          starts_at?: string
          status?: string
          summary?: string
          title?: string
        }
        Relationships: []
      }
      watched_videos: {
        Row: {
          duration_watched: number | null
          id: string
          subject: string
          user_id: string
          video_title: string
          video_url: string
          watched_at: string
        }
        ComputedFields: never
        Insert: {
          duration_watched?: number | null
          id?: string
          subject: string
          user_id: string
          video_title: string
          video_url: string
          watched_at?: string
        }
        Update: {
          duration_watched?: number | null
          id?: string
          subject?: string
          user_id?: string
          video_title?: string
          video_url?: string
          watched_at?: string
        }
        Relationships: []
      }
      weekly_reports: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          emailed_at: string | null
          id: number
          parent_user_id: string
          student_user_id: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          emailed_at?: string | null
          id?: never
          parent_user_id: string
          student_user_id: string
          week_end: string
          week_start: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          emailed_at?: string | null
          id?: never
          parent_user_id?: string
          student_user_id?: string
          week_end?: string
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      lab_curriculum_gaps: {
        Row: {
          book_id: string | null
          exp_kind: string | null
          exp_no: number | null
          grade: number | null
          has_suggestion: boolean | null
          id: string | null
          lesson_title: string | null
          page: number | null
          priority: number | null
          semester: number | null
          status: string | null
          subject: string | null
          title: string | null
          tools: string[] | null
          unit_no: number | null
          unit_title: string | null
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          exp_kind?: string | null
          exp_no?: number | null
          grade?: number | null
          has_suggestion?: never
          id?: string | null
          lesson_title?: string | null
          page?: number | null
          priority?: never
          semester?: number | null
          status?: string | null
          subject?: string | null
          title?: string | null
          tools?: string[] | null
          unit_no?: number | null
          unit_title?: string | null
        }
        Update: {
          book_id?: string | null
          exp_kind?: string | null
          exp_no?: number | null
          grade?: number | null
          has_suggestion?: never
          id?: string | null
          lesson_title?: string | null
          page?: number | null
          priority?: never
          semester?: number | null
          status?: string | null
          subject?: string | null
          title?: string | null
          tools?: string[] | null
          unit_no?: number | null
          unit_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "curriculum_experiments_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "reference_books"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      adjust_art_project_likes: {
        Args: { increment: number; project_id: string }
        Returns: undefined
      }
      adjust_school_news_likes: {
        Args: { increment_param: number; news_id_param: string }
        Returns: undefined
      }
      adjust_user_score: {
        Args: { points_adjustment: number; user_id: string }
        Returns: undefined
      }
      admin_challenge_badge_award: {
        Args: {
          p_badge: string
          p_challenge?: string
          p_notify?: boolean
          p_user: string
        }
        Returns: Json
      }
      admin_challenge_badge_revoke: {
        Args: { p_badge_id: number }
        Returns: Json
      }
      admin_challenge_badges: {
        Args: { p_badge?: string; p_q?: string }
        Returns: Json
      }
      admin_challenge_create: { Args: { p: Json }; Returns: string }
      admin_challenge_delete: { Args: { p_challenge: string }; Returns: Json }
      admin_challenge_detail: { Args: { p_challenge: string }; Returns: Json }
      admin_challenge_entry: {
        Args: { p_action: string; p_entry: string }
        Returns: Json
      }
      admin_challenge_find_users: { Args: { p_q: string }; Returns: Json }
      admin_challenge_list: {
        Args: { p_kind?: string; p_q?: string; p_status?: string }
        Returns: Json
      }
      admin_challenge_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_challenge_question_delete: {
        Args: { p_challenge: string; p_idx: number }
        Returns: number
      }
      admin_challenge_question_save: {
        Args: {
          p_challenge: string
          p_correct: number
          p_explanation?: string
          p_idx: number
          p_options: string[]
          p_question: string
        }
        Returns: number
      }
      admin_challenge_run: { Args: { p_what: string }; Returns: number }
      admin_challenge_season: { Args: { p_season?: string }; Returns: Json }
      admin_challenge_settings_set: { Args: { p: Json }; Returns: Json }
      admin_challenge_update: {
        Args: { p: Json; p_challenge: string }
        Returns: Json
      }
      admin_exam_history: {
        Args: { _limit?: number; _offset?: number }
        Returns: {
          created_at: string
          grade: string
          id: string
          kind: string
          online_active: boolean
          online_exam_id: string
          online_token: string
          owner_email: string
          owner_id: string
          owner_name: string
          question_count: number
          request: string
          sources: Json
          subject: string
          submissions: number
          title: string
          total_count: number
        }[]
      }
      agent_search_pages: {
        Args: { p_agent: string; p_k?: number; p_query: string }
        Returns: {
          content: string
          file_id: string
          page: number
          rank: number
        }[]
      }
      assignment_counts: {
        Args: { p_ids: string[] }
        Returns: {
          assignment_id: string
          class_size: number
          confirmed: number
          done: number
        }[]
      }
      assignment_roster: {
        Args: { p_assignment: string }
        Returns: {
          confirmed_at: string
          done_at: string
          student_name: string
          student_user_id: string
        }[]
      }
      bridge_agent_settings: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: Json
      }
      bridge_batch_claim: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: {
          note: string
          slug: string
        }[]
      }
      bridge_batch_done: {
        Args: { p_auth_key: string; p_device_id: string; p_project: string }
        Returns: undefined
      }
      bridge_cancel_job: { Args: { p_job_id: string }; Returns: undefined }
      bridge_deploy_claim: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: {
          agent: string | null
          branch: string | null
          changed_files: NonNullable<Json>
          claimed_at: string | null
          commit_message: string
          commit_sha: string | null
          completed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          details: string | null
          device_id: string | null
          diff_hash: string
          diff_preview: string | null
          id: string
          job_id: string | null
          project: string
          prompt: string | null
          result_log: string | null
          status: string
          summary: string | null
          updated_at: string
          user_email: string | null
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "terminal_deploy_requests"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      bridge_deploy_finish: {
        Args: {
          p_auth_key: string
          p_commit_sha?: string
          p_device_id: string
          p_id: string
          p_log?: string
          p_status: string
        }
        Returns: undefined
      }
      bridge_deploy_pending: {
        Args: { p_auth_key: string; p_device_id: string; p_project?: string }
        Returns: Json
      }
      bridge_deploy_submit: {
        Args: {
          p_auth_key: string
          p_branch: string
          p_changed_files: Json
          p_commit_message: string
          p_details?: string
          p_device_id: string
          p_diff_hash: string
          p_diff_preview: string
          p_job_id: string
          p_project?: string
          p_prompt: string
          p_summary?: string
        }
        Returns: Json
      }
      bridge_device_check: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: boolean
      }
      bridge_finish: {
        Args: {
          p_auth_key: string
          p_claude_session?: string
          p_cost?: number
          p_device_id: string
          p_error?: string
          p_exit_code?: number
          p_job_id: string
          p_limits?: Json
          p_preview?: string
          p_status: string
          p_tokens_estimated?: boolean
          p_tokens_in?: number
          p_tokens_out?: number
        }
        Returns: undefined
      }
      bridge_job_input: {
        Args: {
          p_auth_key: string
          p_device_id: string
          p_job_id: string
          p_mode: string
        }
        Returns: string
      }
      bridge_job_reply: {
        Args: { p_job_id: string; p_text: string }
        Returns: undefined
      }
      bridge_output: {
        Args: {
          p_auth_key: string
          p_chunks: Json
          p_device_id: string
          p_job_id: string
        }
        Returns: string
      }
      bridge_poll: {
        Args: {
          p_auth_key: string
          p_device_id: string
          p_info?: Json
          p_reset?: boolean
        }
        Returns: {
          id: string
          input: string
          is_principal: boolean
          issued_at: number
          kind: string
          project: string
          resume_session: string
          signature: string
          user_email: string
        }[]
      }
      bridge_preview_projects: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: {
          name: string
          slug: string
        }[]
      }
      bridge_project_claim: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: {
          agent_only: string | null
          approval_mode: string
          batch_claimed_at: string | null
          batch_note: string | null
          batch_requested_at: string | null
          created_at: string
          created_by: string | null
          db_public_key: string | null
          db_url: string | null
          description: string | null
          device_id: string | null
          id: string
          local_path: string | null
          name: string
          preview_enabled: boolean
          preview_status: string | null
          preview_updated_at: string | null
          preview_url: string | null
          repo_url: string | null
          slug: string
          source: string
          status: string
          status_detail: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "bridge_projects"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      bridge_project_finish: {
        Args: {
          p_auth_key: string
          p_detail?: string
          p_device_id: string
          p_id: string
          p_path?: string
          p_status: string
        }
        Returns: undefined
      }
      bridge_project_mode: {
        Args: { p_auth_key: string; p_device_id: string; p_project: string }
        Returns: string
      }
      bridge_project_preview: {
        Args: {
          p_auth_key: string
          p_device_id: string
          p_slug: string
          p_status?: string
          p_url: string
        }
        Returns: undefined
      }
      bridge_status: { Args: Record<PropertyKey, never>; Returns: Json }
      build_weekly_reports: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      calculate_user_level: { Args: { usage_minutes: number }; Returns: number }
      can_view_student: {
        Args: { p_student: string; p_viewer: string }
        Returns: boolean
      }
      challenge_admin_guard: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      challenge_admin_name: { Args: { p_user: string }; Returns: string }
      challenge_can_play: {
        Args: { p_challenge: string; p_user: string }
        Returns: boolean
      }
      challenge_can_view: {
        Args: { p_challenge: string; p_user: string }
        Returns: boolean
      }
      challenge_create_class: {
        Args: {
          p_days: number
          p_grade: string
          p_minutes: number
          p_questions: Json
          p_sections: string[]
          p_subject: string
          p_title: string
        }
        Returns: string
      }
      challenge_leaderboard: { Args: { p_challenge: string }; Returns: Json }
      challenge_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          can_play: boolean
          ends_at: string
          entries_count: number
          grade: string
          id: string
          kind: string
          mine: boolean
          my_correct: number
          my_score: number
          my_status: string
          my_total: number
          question_count: number
          school_name: string
          sections: string[]
          starts_at: string
          subject: string
          time_limit_s: number
          title: string
        }[]
      }
      challenge_public_name: { Args: { p_user: string }; Returns: string }
      challenge_regrade: { Args: { p_challenge: string }; Returns: number }
      challenge_review: { Args: { p_challenge: string }; Returns: Json }
      challenge_season: { Args: Record<PropertyKey, never>; Returns: Json }
      challenge_start: { Args: { p_challenge: string }; Returns: Json }
      challenge_submit: {
        Args: { p_answers: number[]; p_challenge: string }
        Returns: Json
      }
      child_teachers: {
        Args: { p_student: string }
        Returns: {
          homeroom: boolean
          subject: string
          teacher_id: string
          teacher_name: string
          teacher_user_id: string
        }[]
      }
      class_alerts: {
        Args: Record<PropertyKey, never>
        Returns: {
          details: Json
          grade: string
          kind: string
          section: string
          severity: string
          since: string
          student_name: string
          user_id: string
        }[]
      }
      class_parents: {
        Args: Record<PropertyKey, never>
        Returns: {
          grade: string
          parent_name: string
          parent_user_id: string
          section: string
          student_name: string
          student_user_id: string
        }[]
      }
      collective_current_day: { Args: { p_send_at: string }; Returns: number }
      collective_dispatch_due: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      collective_is_admin: { Args: { p_user_id: string }; Returns: boolean }
      collective_is_member: { Args: { p_task_id: string }; Returns: boolean }
      compute_student_alerts: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      confirm_assignment: {
        Args: { p_assignment: string; p_confirmed: boolean; p_student: string }
        Returns: undefined
      }
      create_parent_link_code: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      ensure_monthly_league: { Args: { p_force?: boolean }; Returns: number }
      ensure_weekly_challenges: { Args: { p_force?: boolean }; Returns: number }
      finalize_challenges: { Args: Record<PropertyKey, never>; Returns: number }
      future_is_admin: { Args: { _uid: string }; Returns: boolean }
      get_admin_teacher_access_level: {
        Args: { user_uuid: string }
        Returns: Database["public"]["Enums"]["admin_teacher_access_level"]
      }
      get_exam_agent: { Args: { p_token: string }; Returns: Json }
      get_primary_supervisor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_public_adhd_diagnostic_report: {
        Args: { p_token: string }
        Returns: {
          ai_report: string
          created_at: string
          dsm_category: string
          id: string
          metrics: Json
          recommendations: Json
        }[]
      }
      get_public_adhd_program: { Args: { p_token: string }; Returns: Json }
      get_public_autism_program: { Args: { p_token: string }; Returns: Json }
      get_public_clinical_report: {
        Args: { p_token: string }
        Returns: {
          created_at: string
          diagnosis_ar: string
          id: string
          recommendations_ar: string[]
          references_ar: string[]
          rubric: Json
          score: number
          strengths_ar: string[]
          summary_ar: string
          weaknesses_ar: string[]
        }[]
      }
      get_user_tenant_id: { Args: { _user_id: string }; Returns: string }
      growth_profile: { Args: { p_user?: string }; Returns: Json }
      has_admin_teacher_access: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hikaya_ai_quota_consume: {
        Args: {
          p_caller: string
          p_caller_hourly_limit: number
          p_daily_limit: number
          p_is_judge?: boolean
          p_kind: string
        }
        Returns: Json
      }
      idea_competition_submit: {
        Args: {
          p_category: string
          p_idea: string
          p_name: string
          p_phone: string
          p_school: string
          p_title: string
        }
        Returns: Json
      }
      in_assignment_class: {
        Args: { p_assignment: string; p_student: string }
        Returns: boolean
      }
      in_conversation: {
        Args: { p_conv: string; p_user: string }
        Returns: boolean
      }
      is_agent_file: { Args: { p_path: string }; Returns: boolean }
      is_agent_file_id: { Args: { p_id: string }; Returns: boolean }
      is_platform_admin: { Args: { _user_id: string }; Returns: boolean }
      log_practice_events: { Args: { events: Json }; Returns: number }
      mark_conversation_read: { Args: { p_conv: string }; Returns: number }
      mark_notifications_read: { Args: { p_ids?: number[] }; Returns: number }
      match_hikaya_knowledge: {
        Args: {
          filter_gov?: string
          match_count?: number
          min_similarity?: number
          query_embedding: string
          query_text?: string
        }
        Returns: {
          attribution: string
          content: string
          entry_id: string
          entry_kind: string
          gov: string
          score: number
          source_key: string
          source_type: string
          title: string
        }[]
      }
      my_children: {
        Args: Record<PropertyKey, never>
        Returns: {
          grade: string
          linked_at: string
          name: string
          school_name: string
          section: string
          student_user_id: string
        }[]
      }
      my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          last_body: string
          last_message_at: string
          last_sender: string
          my_role: string
          other_name: string
          other_subject: string
          other_user_id: string
          student_name: string
          student_user_id: string
          unread: number
        }[]
      }
      my_parents: { Args: Record<PropertyKey, never>; Returns: Json }
      new_exam_join_code: { Args: Record<PropertyKey, never>; Returns: string }
      norm_ar: { Args: { t: string }; Returns: string }
      notify_users: {
        Args: {
          p_body: string
          p_kind: string
          p_link: string
          p_title: string
          p_users: string[]
        }
        Returns: undefined
      }
      open_conversation: {
        Args: { p_other: string; p_student: string }
        Returns: string
      }
      owns_assignment: {
        Args: { p_assignment: string; p_user: string }
        Returns: boolean
      }
      parent_of_class: {
        Args: {
          p_grade: string
          p_parent: string
          p_school: string
          p_section: string
        }
        Returns: boolean
      }
      points_adjust: {
        Args: { p_points: number; p_reason: string; p_user: string }
        Returns: string
      }
      points_award: {
        Args: {
          p_by?: string
          p_kind: string
          p_points: number
          p_reason: string
          p_task: string
          p_user: string
        }
        Returns: undefined
      }
      points_award_rescue: {
        Args: { p_helper: string; p_note?: string; p_task_id: string }
        Returns: undefined
      }
      points_days_late: {
        Args: { p_done: string; p_due: string }
        Returns: number
      }
      points_delete_entry: { Args: { p_id: string }; Returns: undefined }
      points_edit_entry: {
        Args: { p_id: string; p_points: number; p_reason: string }
        Returns: undefined
      }
      points_leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          available: number
          display_name: string
          earned: number
          perf_index: number
          rank: number
          roles: string[]
          tasks_counted: number
          total: number
          user_id: string
        }[]
      }
      points_review_quality: {
        Args: { p_no_remarks: boolean; p_note?: string; p_task_id: string }
        Returns: undefined
      }
      points_role_base: { Args: { p_role: string }; Returns: number }
      points_score_task: { Args: { p_task_id: string }; Returns: undefined }
      puzzle_leaderboard: {
        Args: { p_limit?: number }
        Returns: {
          avatar_url: string
          me: boolean
          name: string
          rank: number
          score: number
          solved_puzzles: number
        }[]
      }
      redeem_parent_link_code: {
        Args: { p_code: string; p_parent_name?: string }
        Returns: Json
      }
      reference_books_search: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          book_id: string
          book_title: string
          content: string
          page_number: number
          rank: number
        }[]
      }
      resolve_exam_code: { Args: { p_code: string }; Returns: string }
      screen_watch_applies: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      screen_watch_topic_allowed: {
        Args: { p_topic: string }
        Returns: boolean
      }
      solve_puzzle: {
        Args: { p_answer: string; p_bonus?: number; p_puzzle_id: string }
        Returns: Json
      }
      student_display_name: { Args: { p_student: string }; Returns: string }
      teaches_student: {
        Args: { p_student: string; p_teacher: string }
        Returns: boolean
      }
      team_complete_task: {
        Args: {
          p_description?: string
          p_extra_answers?: Json
          p_images?: string[]
          p_problem_location?: string
          p_school_name?: string
          p_task_id: string
          p_teacher_names?: string
        }
        Returns: string
      }
      team_default_work_days: {
        Args: Record<PropertyKey, never>
        Returns: number[]
      }
      team_default_work_end: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      team_default_work_start: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      team_dispatch_scheduled_tasks: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      team_has_role: { Args: { p_role: string }; Returns: boolean }
      team_is_lead: { Args: Record<PropertyKey, never>; Returns: boolean }
      team_is_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      team_is_my_task: {
        Args: { p_assignee: string; p_role: string }
        Returns: boolean
      }
      team_my_email: { Args: Record<PropertyKey, never>; Returns: string }
      team_my_roles: { Args: Record<PropertyKey, never>; Returns: string[] }
      team_start_task: { Args: { p_task_id: string }; Returns: undefined }
      team_task_is_special: {
        Args: { p_reqs: string[]; p_title: string }
        Returns: boolean
      }
      team_task_published: { Args: { p_publish_at: string }; Returns: boolean }
      terminal_admin_end_session: {
        Args: { p_reason?: string; p_session_id: string }
        Returns: boolean
      }
      terminal_agent_begin: {
        Args: { p_agent: string; p_user_id: string }
        Returns: Json
      }
      terminal_agent_limit_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          agent: string
          per_million: number
          samples: number
          tokens: number
          used: number
          win: string
        }[]
      }
      terminal_begin_command: {
        Args: { p_command: string; p_session_id: string; p_user_id: string }
        Returns: Json
      }
      terminal_db_health: { Args: Record<PropertyKey, never>; Returns: Json }
      terminal_db_tables: {
        Args: Record<PropertyKey, never>
        Returns: {
          est_rows: number
          table_name: string
          total_bytes: number
        }[]
      }
      terminal_deploy_decide: {
        Args: {
          p_approve: boolean
          p_commit_message?: string
          p_diff_hash: string
          p_id: string
          p_reason?: string
        }
        Returns: {
          agent: string | null
          branch: string | null
          changed_files: NonNullable<Json>
          claimed_at: string | null
          commit_message: string
          commit_sha: string | null
          completed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          details: string | null
          device_id: string | null
          diff_hash: string
          diff_preview: string | null
          id: string
          job_id: string | null
          project: string
          prompt: string | null
          result_log: string | null
          status: string
          summary: string | null
          updated_at: string
          user_email: string | null
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "terminal_deploy_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      terminal_end_session: {
        Args: { p_session_id: string; p_user_id: string }
        Returns: undefined
      }
      terminal_extend_session: {
        Args: { p_minutes: number; p_session_id: string }
        Returns: Json
      }
      terminal_finish_command: {
        Args: {
          p_duration_ms: number
          p_log_id: number
          p_preview: string
          p_status: string
        }
        Returns: undefined
      }
      terminal_is_principal: { Args: { p_user_id: string }; Returns: boolean }
      terminal_kill: {
        Args: {
          p_ban?: boolean
          p_reason?: string
          p_session_id?: string
          p_user_id?: string
        }
        Returns: number
      }
      terminal_start_session: {
        Args: { p_user_agent?: string; p_user_id: string }
        Returns: Json
      }
      user_belongs_to_tenant: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      user_has_tenant_role: {
        Args: { _role: string; _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      vl_create_class: {
        Args: { p_grade?: string; p_name: string; p_subject?: string }
        Returns: {
          created_at: string
          grade: string
          id: string
          join_code: string
          name: string
          subject: string
          teacher_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vl_classes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vl_is_class_member: { Args: { p_class: string }; Returns: boolean }
      vl_is_class_teacher: { Args: { p_class: string }; Returns: boolean }
      vl_join_class: {
        Args: { p_code: string }
        Returns: {
          grade: string
          id: string
          name: string
          subject: string
        }[]
      }
      volunteer_initiative_join: {
        Args: { p_id: string; p_name: string; p_phone: string }
        Returns: string
      }
      weekly_report_data: {
        Args: { p_from: string; p_student: string; p_to: string }
        Returns: Json
      }
    }
    Enums: {
      admin_teacher_access_level: "member" | "admin" | "super_admin"
      app_role: "admin" | "moderator" | "user"
      communication_user_type: "teacher" | "parent"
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
    Enums: {
      admin_teacher_access_level: ["member", "admin", "super_admin"],
      app_role: ["admin", "moderator", "user"],
      communication_user_type: ["teacher", "parent"],
    },
  },
} as const
