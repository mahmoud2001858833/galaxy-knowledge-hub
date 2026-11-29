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
          raw_responses: Json
          scores: Json
          severity: string | null
          subject_age: number | null
          subtype: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_report?: string | null
          completed_by?: string
          created_at?: string
          id?: string
          instrument: string
          raw_responses?: Json
          scores?: Json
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
          raw_responses?: Json
          scores?: Json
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
          targets: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          overall_rating?: number | null
          report_date?: string
          targets?: Json
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          overall_rating?: number | null
          report_date?: string
          targets?: Json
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
          metrics: Json
          recommendations: Json | null
          screening_id: string | null
          share_token: string | null
          user_id: string
        }
        Insert: {
          ai_report?: string | null
          battery_session_ids?: string[]
          child_profile_id?: string | null
          created_at?: string
          dsm_category?: string | null
          id?: string
          metrics?: Json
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
          metrics?: Json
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
          events: Json
          game_key: string
          id: string
          metrics: Json
          mode: string
          program_game_id: string | null
          score: number | null
          started_at: string
          summary: Json
          user_id: string
        }
        Insert: {
          child_profile_id?: string | null
          created_at?: string
          difficulty?: number | null
          duration_ms?: number | null
          ended_at?: string | null
          events?: Json
          game_key: string
          id?: string
          metrics?: Json
          mode?: string
          program_game_id?: string | null
          score?: number | null
          started_at?: string
          summary?: Json
          user_id: string
        }
        Update: {
          child_profile_id?: string | null
          created_at?: string
          difficulty?: number | null
          duration_ms?: number | null
          ended_at?: string | null
          events?: Json
          game_key?: string
          id?: string
          metrics?: Json
          mode?: string
          program_game_id?: string | null
          score?: number | null
          started_at?: string
          summary?: Json
          user_id?: string
        }
        Relationships: []
      }
      adhd_interventions: {
        Row: {
          active: boolean
          category: string
          created_at: string
          details: Json
          ended_at: string | null
          id: string
          started_at: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          details?: Json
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
          details?: Json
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
          metrics: Json
          test_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number
          id?: string
          metrics?: Json
          test_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          id?: string
          metrics?: Json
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
          details: Json
          duration_seconds: number
          exercise: string
          id: string
          level: number
          score: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          details?: Json
          duration_seconds?: number
          exercise: string
          id?: string
          level?: number
          score?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          details?: Json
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
      admin_teacher_access: {
        Row: {
          access_level: Database["public"]["Enums"]["admin_teacher_access_level"]
          created_at: string
          created_by: string | null
          email: string
          id: string
          user_id: string | null
        }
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
          exam_data: Json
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
        Insert: {
          academic_year?: string | null
          created_at?: string | null
          created_by?: string | null
          duration_minutes?: number | null
          exam_data: Json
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
          exam_data?: Json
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
          answers: Json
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
        Insert: {
          answers: Json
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
          answers?: Json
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
      art_project_comments: {
        Row: {
          comment: string
          created_at: string
          id: string
          project_id: string
          user_id: string
          username: string
        }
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
          plan: Json
          user_id: string
        }
        Insert: {
          child_profile_id?: string | null
          created_at?: string
          id?: string
          plan: Json
          user_id: string
        }
        Update: {
          child_profile_id?: string | null
          created_at?: string
          id?: string
          plan?: Json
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
      bridge_devices: {
        Row: {
          auth_hash: string
          created_at: string
          id: string
          info: Json
          last_seen_at: string | null
          name: string
          revoked: boolean
        }
        Insert: {
          auth_hash: string
          created_at?: string
          id?: string
          info?: Json
          last_seen_at?: string | null
          name: string
          revoked?: boolean
        }
        Update: {
          auth_hash?: string
          created_at?: string
          id?: string
          info?: Json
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
      bridge_project_grants: {
        Row: {
          created_at: string
          granted_by: string | null
          project_id: string
          user_id: string
        }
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
          created_at: string
          created_by: string | null
          db_public_key: string | null
          db_url: string | null
          description: string | null
          device_id: string | null
          id: string
          local_path: string | null
          name: string
          repo_url: string | null
          slug: string
          source: string
          status: string
          status_detail: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          db_public_key?: string | null
          db_url?: string | null
          description?: string | null
          device_id?: string | null
          id?: string
          local_path?: string | null
          name: string
          repo_url?: string | null
          slug: string
          source: string
          status?: string
          status_detail?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          db_public_key?: string | null
          db_url?: string | null
          description?: string | null
          device_id?: string | null
          id?: string
          local_path?: string | null
          name?: string
          repo_url?: string | null
          slug?: string
          source?: string
          status?: string
          status_detail?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bridge_jobs: {
        Row: {
          project: string
          tokens_in: number | null
          tokens_out: number | null
          tokens_estimated: boolean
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
          log_id: number | null
          pending_input: string | null
          resume_session: string | null
          session_id: string
          signature: string
          started_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          project?: string
          tokens_in?: number | null
          tokens_out?: number | null
          tokens_estimated?: boolean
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
          log_id?: number | null
          pending_input?: string | null
          resume_session?: string | null
          session_id: string
          signature: string
          started_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          project?: string
          tokens_in?: number | null
          tokens_out?: number | null
          tokens_estimated?: boolean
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
          log_id?: number | null
          pending_input?: string | null
          resume_session?: string | null
          session_id?: string
          signature?: string
          started_at?: string | null
          status?: string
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
          vitals_initial: Json
        }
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
          vitals_initial?: Json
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
          vitals_initial?: Json
        }
        Relationships: []
      }
      clinical_device_uses: {
        Row: {
          ai_reading: Json
          applied_to_session: boolean
          created_at: string
          device_key: string
          id: string
          params: Json
          session_id: string
          user_id: string
        }
        Insert: {
          ai_reading?: Json
          applied_to_session?: boolean
          created_at?: string
          device_key: string
          id?: string
          params?: Json
          session_id: string
          user_id: string
        }
        Update: {
          ai_reading?: Json
          applied_to_session?: boolean
          created_at?: string
          device_key?: string
          id?: string
          params?: Json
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
          default_params: Json
          description_ar: string | null
          icon: string | null
          id: string
          key: string
          name_ar: string
          name_en: string | null
          safety_ar: string[]
          ui_kind: string
        }
        Insert: {
          applicable_specialties?: string[]
          category: string
          created_at?: string
          default_params?: Json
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
          default_params?: Json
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
          ai_response: Json
          applied_to_session: boolean
          category: string
          created_at: string
          custom_label: string | null
          id: string
          intervention_id: string | null
          params: Json
          session_id: string
          user_id: string
        }
        Insert: {
          ai_response?: Json
          applied_to_session?: boolean
          category: string
          created_at?: string
          custom_label?: string | null
          id?: string
          intervention_id?: string | null
          params?: Json
          session_id: string
          user_id: string
        }
        Update: {
          ai_response?: Json
          applied_to_session?: boolean
          category?: string
          created_at?: string
          custom_label?: string | null
          id?: string
          intervention_id?: string | null
          params?: Json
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
          default_params: Json
          evidence_level: string | null
          expected_effects: Json
          id: string
          mechanism_ar: string | null
          name_ar: string
          name_en: string | null
          references_ar: string[]
          short_ar: string | null
        }
        Insert: {
          category: string
          condition_keys?: string[]
          contraindications_ar?: string[]
          created_at?: string
          default_params?: Json
          evidence_level?: string | null
          expected_effects?: Json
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
          default_params?: Json
          evidence_level?: string | null
          expected_effects?: Json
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
          steps: Json
        }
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
          steps?: Json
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
          steps?: Json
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
          payload: Json
          progress: number | null
          session_id: string
          t_ms: number
        }
        Insert: {
          actor: string
          anxiety?: number | null
          attention?: number | null
          created_at?: string
          event_type: string
          id?: string
          payload?: Json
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
          payload?: Json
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
          vitals_state: Json
        }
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
          vitals_state?: Json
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
          vitals_state?: Json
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
      damij_doctor_surveys: {
        Row: {
          answers: Json
          created_at: string
          doctor_name: string | null
          email: string | null
          id: string
          specialty: string | null
          workplace: string | null
        }
        Insert: {
          answers: Json
          created_at?: string
          doctor_name?: string | null
          email?: string | null
          id?: string
          specialty?: string | null
          workplace?: string | null
        }
        Update: {
          answers?: Json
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
        Insert: {
          agent_id: string
          content: string
          file_id: string
          id?: never
          norm: string
          page: number
          tsv?: unknown
        }
        Update: {
          agent_id?: string
          content?: string
          file_id?: string
          id?: never
          norm?: string
          page?: number
          tsv?: unknown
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
          exam: Json
          grade: string | null
          id: string
          online_exam_id: string | null
          options: Json
          owner_id: string
          question_count: number
          request: string | null
          sources: Json
          subject: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          exam: Json
          grade?: string | null
          id?: string
          online_exam_id?: string | null
          options?: Json
          owner_id: string
          question_count?: number
          request?: string | null
          sources?: Json
          subject?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          exam?: Json
          grade?: string | null
          id?: string
          online_exam_id?: string | null
          options?: Json
          owner_id?: string
          question_count?: number
          request?: string | null
          sources?: Json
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
      group_chats: {
        Row: {
          created_at: string
          id: string
          name: string
        }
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
      messages: {
        Row: {
          created_at: string
          id: string
          message_text: string
          receiver_id: string | null
          room_id: string | null
          sender_id: string
        }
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
      online_exam_submissions: {
        Row: {
          answers: Json
          auto_score: number
          auto_total: number
          exam_id: string
          id: string
          manual_pending: number
          student_info: Json
          student_name: string
          student_name_norm: string
          submitted_at: string
          time_taken_seconds: number | null
        }
        Insert: {
          answers?: Json
          auto_score?: number
          auto_total?: number
          exam_id: string
          id?: string
          manual_pending?: number
          student_info?: Json
          student_name: string
          student_name_norm: string
          submitted_at?: string
          time_taken_seconds?: number | null
        }
        Update: {
          answers?: Json
          auto_score?: number
          auto_total?: number
          exam_id?: string
          id?: string
          manual_pending?: number
          student_info?: Json
          student_name?: string
          student_name_norm?: string
          submitted_at?: string
          time_taken_seconds?: number | null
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
          exam: Json
          grade: string | null
          id: string
          is_active: boolean
          owner_id: string
          settings: Json
          subject: string | null
          title: string
          token: string
        }
        Insert: {
          created_at?: string
          exam: Json
          grade?: string | null
          id?: string
          is_active?: boolean
          owner_id: string
          settings?: Json
          subject?: string | null
          title: string
          token: string
        }
        Update: {
          created_at?: string
          exam?: Json
          grade?: string | null
          id?: string
          is_active?: boolean
          owner_id?: string
          settings?: Json
          subject?: string | null
          title?: string
          token?: string
        }
        Relationships: []
      }
      parents: {
        Row: {
          created_at: string
          grade: string
          id: string
          parent_name: string
          school_name: string
          section: string
          student_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          grade: string
          id?: string
          parent_name: string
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
          parent_name?: string
          school_name?: string
          section?: string
          student_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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
      posts: {
        Row: {
          author_id: string | null
          content: string | null
          created_at: string | null
          id: string
          likes_count: number | null
          title: string
        }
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
          vocab: Json
        }
        Insert: {
          created_at?: string
          lang_code: string
          notes?: string | null
          updated_at?: string
          updated_by?: string | null
          vocab: Json
        }
        Update: {
          created_at?: string
          lang_code?: string
          notes?: string | null
          updated_at?: string
          updated_by?: string | null
          vocab?: Json
        }
        Relationships: []
      }
      sign_vocab_version: {
        Row: {
          id: number
          updated_at: string
          version: number
        }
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
          school_name: string
          section: string
          student_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          grade: string
          id?: string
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
          school_name?: string
          section?: string
          student_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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
          grades_sections: Json
          homeroom_class: string
          id: string
          school_name: string
          subject_taught: string
          teacher_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          grades_sections?: Json
          homeroom_class: string
          id?: string
          school_name: string
          subject_taught: string
          teacher_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          grades_sections?: Json
          homeroom_class?: string
          id?: string
          school_name?: string
          subject_taught?: string
          teacher_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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
          task_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          recipient_role: string
          task_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          recipient_role?: string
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
      team_poll_votes: {
        Row: {
          created_at: string
          option_index: number
          poll_id: string
          user_id: string
        }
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
      team_task_submissions: {
        Row: {
          created_at: string
          description: string | null
          extra_answers: Json
          id: string
          images: string[]
          problem_location: string | null
          school_name: string | null
          submitted_by: string
          task_id: string
          teacher_names: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          extra_answers?: Json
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
          extra_answers?: Json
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
      tenant_members: {
        Row: {
          created_at: string | null
          id: string
          permissions: Json | null
          role: string
          tenant_id: string
          user_id: string
        }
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
          project: string
          summary: string | null
          details: string | null
          agent: string | null
          branch: string | null
          changed_files: Json
          claimed_at: string | null
          commit_message: string
          commit_sha: string | null
          completed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          device_id: string | null
          diff_hash: string
          diff_preview: string | null
          id: string
          job_id: string | null
          prompt: string | null
          result_log: string | null
          status: string
          updated_at: string
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          project?: string
          summary?: string | null
          details?: string | null
          agent?: string | null
          branch?: string | null
          changed_files?: Json
          claimed_at?: string | null
          commit_message: string
          commit_sha?: string | null
          completed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          device_id?: string | null
          diff_hash: string
          diff_preview?: string | null
          id?: string
          job_id?: string | null
          prompt?: string | null
          result_log?: string | null
          status?: string
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          project?: string
          summary?: string | null
          details?: string | null
          agent?: string | null
          branch?: string | null
          changed_files?: Json
          claimed_at?: string | null
          commit_message?: string
          commit_sha?: string | null
          completed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          device_id?: string | null
          diff_hash?: string
          diff_preview?: string | null
          id?: string
          job_id?: string | null
          prompt?: string | null
          result_log?: string | null
          status?: string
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
      screen_watch_chunks: {
        Row: {
          created_at: string
          events: Json
          has_full_snapshot: boolean
          id: number
          path: string | null
          session_id: string
          seq: number
          user_id: string
        }
        Insert: {
          created_at?: string
          events: Json
          has_full_snapshot?: boolean
          id?: never
          path?: string | null
          session_id: string
          seq: number
          user_id?: string
        }
        Update: {
          created_at?: string
          events?: Json
          has_full_snapshot?: boolean
          id?: never
          path?: string | null
          session_id?: string
          seq?: number
          user_id?: string
        }
        Relationships: []
      }
      screen_watch_sessions: {
        Row: {
          chunks: number
          email: string | null
          height: number | null
          id: string
          last_event_at: string
          last_path: string | null
          started_at: string
          user_agent: string | null
          user_id: string
          width: number | null
        }
        Insert: {
          chunks?: number
          email?: string | null
          height?: number | null
          id: string
          last_event_at?: string
          last_path?: string | null
          started_at?: string
          user_agent?: string | null
          user_id?: string
          width?: number | null
        }
        Update: {
          chunks?: number
          email?: string | null
          height?: number | null
          id?: string
          last_event_at?: string
          last_path?: string | null
          started_at?: string
          user_agent?: string | null
          user_id?: string
          width?: number | null
        }
        Relationships: []
      }
      usage_quotas: {
        Row: {
          allow_antigravity: boolean
          claude_daily_messages: number
          claude_daily_tokens: number | null
          antigravity_daily_messages: number
          antigravity_daily_tokens: number | null
          claude_used_messages: number
          claude_used_tokens: number
          antigravity_used_messages: number
          antigravity_used_tokens: number
          claude_tokens_total: number
          antigravity_tokens_total: number
          antigravity_minutes: number | null
          antigravity_hours_start: number | null
          antigravity_hours_end: number | null
          antigravity_window_started_at: string | null
          agent_usage_day: string
          agent: string
          allow_claude: boolean
          allow_shell: boolean
          ban_reason: string | null
          banned: boolean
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
        Insert: {
          allow_antigravity?: boolean
          claude_daily_messages?: number
          claude_daily_tokens?: number | null
          antigravity_daily_messages?: number
          antigravity_daily_tokens?: number | null
          claude_used_messages?: number
          claude_used_tokens?: number
          antigravity_used_messages?: number
          antigravity_used_tokens?: number
          claude_tokens_total?: number
          antigravity_tokens_total?: number
          antigravity_minutes?: number | null
          antigravity_hours_start?: number | null
          antigravity_hours_end?: number | null
          antigravity_window_started_at?: string | null
          agent_usage_day?: string
          agent?: string
          allow_claude?: boolean
          allow_shell?: boolean
          ban_reason?: string | null
          banned?: boolean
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
          allow_antigravity?: boolean
          claude_daily_messages?: number
          claude_daily_tokens?: number | null
          antigravity_daily_messages?: number
          antigravity_daily_tokens?: number | null
          claude_used_messages?: number
          claude_used_tokens?: number
          antigravity_used_messages?: number
          antigravity_used_tokens?: number
          claude_tokens_total?: number
          antigravity_tokens_total?: number
          antigravity_minutes?: number | null
          antigravity_hours_start?: number | null
          antigravity_hours_end?: number | null
          antigravity_window_started_at?: string | null
          agent_usage_day?: string
          agent?: string
          allow_claude?: boolean
          allow_shell?: boolean
          ban_reason?: string | null
          banned?: boolean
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
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      screen_watch_applies: { Args: never; Returns: boolean }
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
      bridge_agent_settings: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: Json
      }
      bridge_cancel_job: { Args: { p_job_id: string }; Returns: undefined }
      bridge_deploy_claim: {
        Args: { p_auth_key: string; p_device_id: string }
        Returns: {
          branch: string | null
          changed_files: Json
          claimed_at: string | null
          commit_message: string
          commit_sha: string | null
          completed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          device_id: string | null
          diff_hash: string
          diff_preview: string | null
          id: string
          job_id: string | null
          prompt: string | null
          result_log: string | null
          status: string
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
        Args: { p_auth_key: string; p_device_id: string }
        Returns: Json
      }
      bridge_deploy_submit: {
        Args: {
          p_auth_key: string
          p_branch: string
          p_changed_files: Json
          p_commit_message: string
          p_device_id: string
          p_diff_hash: string
          p_diff_preview: string
          p_job_id: string
          p_prompt: string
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
          p_preview?: string
          p_status: string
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
          resume_session: string
          signature: string
          user_email: string
        }[]
      }
      bridge_status: { Args: never; Returns: Json }
      calculate_user_level: { Args: { usage_minutes: number }; Returns: number }
      get_admin_teacher_access_level: {
        Args: { user_uuid: string }
        Returns: Database["public"]["Enums"]["admin_teacher_access_level"]
      }
      get_exam_agent: { Args: { p_token: string }; Returns: Json }
      get_primary_supervisor_id: { Args: never; Returns: string }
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
      has_admin_teacher_access: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_agent_file: { Args: { p_path: string }; Returns: boolean }
      is_agent_file_id: { Args: { p_id: string }; Returns: boolean }
      is_platform_admin: { Args: { _user_id: string }; Returns: boolean }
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
      team_has_role: { Args: { p_role: string }; Returns: boolean }
      team_is_lead: { Args: never; Returns: boolean }
      team_is_member: { Args: never; Returns: boolean }
      team_is_my_task: {
        Args: { p_assignee: string; p_role: string }
        Returns: boolean
      }
      team_my_email: { Args: never; Returns: string }
      team_my_roles: { Args: never; Returns: string[] }
      team_start_task: { Args: { p_task_id: string }; Returns: undefined }
      terminal_begin_command: {
        Args: { p_command: string; p_session_id: string; p_user_id: string }
        Returns: Json
      }
      terminal_db_health: { Args: never; Returns: Json }
      terminal_db_tables: {
        Args: never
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
          branch: string | null
          changed_files: Json
          claimed_at: string | null
          commit_message: string
          commit_sha: string | null
          completed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          device_id: string | null
          diff_hash: string
          diff_preview: string | null
          id: string
          job_id: string | null
          prompt: string | null
          result_log: string | null
          status: string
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
