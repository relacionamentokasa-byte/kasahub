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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      access_logs: {
        Row: {
          action: string
          created_at: string | null
          id: string
          metadata: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      agency_goals: {
        Row: {
          created_at: string
          id: string
          month: number | null
          owner_id: string | null
          period: string
          target_value: number
          type: string
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          month?: number | null
          owner_id?: string | null
          period: string
          target_value?: number
          type: string
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          month?: number | null
          owner_id?: string | null
          period?: string
          target_value?: number
          type?: string
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      agency_indicator_targets: {
        Row: {
          created_at: string
          id: string
          indicator_id: string
          month: number | null
          target_value: number
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          indicator_id: string
          month?: number | null
          target_value: number
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          indicator_id?: string
          month?: number | null
          target_value?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "agency_indicator_targets_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "agency_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_indicators: {
        Row: {
          category: string
          created_at: string
          data_source: string
          end_date: string | null
          id: string
          name: string
          owner_id: string | null
          periodicity: string
          responsible: string
          start_date: string
          status: string | null
          target_value: number
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          data_source: string
          end_date?: string | null
          id?: string
          name: string
          owner_id?: string | null
          periodicity: string
          responsible: string
          start_date: string
          status?: string | null
          target_value: number
          type: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          data_source?: string
          end_date?: string | null
          id?: string
          name?: string
          owner_id?: string | null
          periodicity?: string
          responsible?: string
          start_date?: string
          status?: string | null
          target_value?: number
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      agency_settings: {
        Row: {
          address: string | null
          agency_signature_url: string | null
          banner_url: string | null
          brand_primary: string | null
          brand_secondary: string | null
          created_at: string
          default_currency: string
          dme_pdf_footer: string | null
          document: string | null
          email: string | null
          icon_system_url: string | null
          id: string
          integrations: NonNullable<Json>
          legal_name: string | null
          logo_black_url: string | null
          logo_login_url: string | null
          logo_proposals_url: string | null
          logo_reports_url: string | null
          logo_sidebar_url: string | null
          logo_url: string | null
          logo_white_url: string | null
          logo_yellow_url: string | null
          name: string
          notify_email: boolean
          notify_whatsapp: boolean
          phone: string | null
          plan_name: string | null
          pwa_background_color: string | null
          pwa_description: string | null
          pwa_favicon_url: string | null
          pwa_icon_192_url: string | null
          pwa_icon_512_url: string | null
          pwa_name: string | null
          pwa_short_name: string | null
          pwa_theme_color: string | null
          splash_screen_url: string | null
          timezone: string
          updated_at: string
          user_limit: number | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          agency_signature_url?: string | null
          banner_url?: string | null
          brand_primary?: string | null
          brand_secondary?: string | null
          created_at?: string
          default_currency?: string
          dme_pdf_footer?: string | null
          document?: string | null
          email?: string | null
          icon_system_url?: string | null
          id?: string
          integrations?: NonNullable<Json>
          legal_name?: string | null
          logo_black_url?: string | null
          logo_login_url?: string | null
          logo_proposals_url?: string | null
          logo_reports_url?: string | null
          logo_sidebar_url?: string | null
          logo_url?: string | null
          logo_white_url?: string | null
          logo_yellow_url?: string | null
          name?: string
          notify_email?: boolean
          notify_whatsapp?: boolean
          phone?: string | null
          plan_name?: string | null
          pwa_background_color?: string | null
          pwa_description?: string | null
          pwa_favicon_url?: string | null
          pwa_icon_192_url?: string | null
          pwa_icon_512_url?: string | null
          pwa_name?: string | null
          pwa_short_name?: string | null
          pwa_theme_color?: string | null
          splash_screen_url?: string | null
          timezone?: string
          updated_at?: string
          user_limit?: number | null
          website?: string | null
        }
        Update: {
          address?: string | null
          agency_signature_url?: string | null
          banner_url?: string | null
          brand_primary?: string | null
          brand_secondary?: string | null
          created_at?: string
          default_currency?: string
          dme_pdf_footer?: string | null
          document?: string | null
          email?: string | null
          icon_system_url?: string | null
          id?: string
          integrations?: NonNullable<Json>
          legal_name?: string | null
          logo_black_url?: string | null
          logo_login_url?: string | null
          logo_proposals_url?: string | null
          logo_reports_url?: string | null
          logo_sidebar_url?: string | null
          logo_url?: string | null
          logo_white_url?: string | null
          logo_yellow_url?: string | null
          name?: string
          notify_email?: boolean
          notify_whatsapp?: boolean
          phone?: string | null
          plan_name?: string | null
          pwa_background_color?: string | null
          pwa_description?: string | null
          pwa_favicon_url?: string | null
          pwa_icon_192_url?: string | null
          pwa_icon_512_url?: string | null
          pwa_name?: string | null
          pwa_short_name?: string | null
          pwa_theme_color?: string | null
          splash_screen_url?: string | null
          timezone?: string
          updated_at?: string
          user_limit?: number | null
          website?: string | null
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          context_used: Json | null
          created_at: string
          id: string
          model: string | null
          parts: Json | null
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          context_used?: Json | null
          created_at?: string
          id?: string
          model?: string | null
          parts?: Json | null
          role: string
          thread_id: string
          user_id: string
        }
        Update: {
          content?: string
          context_used?: Json | null
          created_at?: string
          id?: string
          model?: string | null
          parts?: Json | null
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "ai_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_threads: {
        Row: {
          created_at: string
          id: string
          pinned: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pinned?: boolean
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pinned?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      approval_item_comments: {
        Row: {
          approval_item_id: string
          author_id: string | null
          author_name: string | null
          author_type: string
          body: string
          created_at: string
          id: string
          is_change_request: boolean
          slide_id: string | null
        }
        ComputedFields: never
        Insert: {
          approval_item_id: string
          author_id?: string | null
          author_name?: string | null
          author_type: string
          body: string
          created_at?: string
          id?: string
          is_change_request?: boolean
          slide_id?: string | null
        }
        Update: {
          approval_item_id?: string
          author_id?: string | null
          author_name?: string | null
          author_type?: string
          body?: string
          created_at?: string
          id?: string
          is_change_request?: boolean
          slide_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_item_comments_approval_item_id_fkey"
            columns: ["approval_item_id"]
            isOneToOne: false
            referencedRelation: "approval_items"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_items: {
        Row: {
          approved_at: string | null
          archived_at: string | null
          caption: string | null
          client_id: string
          content_text: string | null
          content_type: string
          content_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          feedback: string | null
          format: string
          id: string
          job_id: string | null
          project_id: string | null
          rejected_at: string | null
          sent_for_approval_at: string
          slide_statuses: NonNullable<Json>
          slides: NonNullable<Json>
          sort_order: number
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          archived_at?: string | null
          caption?: string | null
          client_id: string
          content_text?: string | null
          content_type: string
          content_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          feedback?: string | null
          format?: string
          id?: string
          job_id?: string | null
          project_id?: string | null
          rejected_at?: string | null
          sent_for_approval_at?: string
          slide_statuses?: NonNullable<Json>
          slides?: NonNullable<Json>
          sort_order?: number
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          viewed_at?: string | null
        }
        Update: {
          approved_at?: string | null
          archived_at?: string | null
          caption?: string | null
          client_id?: string
          content_text?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          feedback?: string | null
          format?: string
          id?: string
          job_id?: string | null
          project_id?: string | null
          rejected_at?: string | null
          sent_for_approval_at?: string
          slide_statuses?: NonNullable<Json>
          slides?: NonNullable<Json>
          sort_order?: number
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_items_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_items_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          new_data: Json | null
          old_data: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      boletos_inter: {
        Row: {
          cancelado_em: string | null
          client_id: string | null
          codigo_barras: string | null
          codigo_solicitacao: string
          created_at: string
          data_vencimento: string
          emitido_em: string
          id: string
          linha_digitavel: string | null
          motivo_cancelamento: string | null
          nosso_numero: string | null
          owner_id: string | null
          pago_em: string | null
          pdf_path: string | null
          pix_copia_cola: string | null
          pix_txid: string | null
          raw: Json | null
          seu_numero: string | null
          situacao: string
          transaction_id: string
          updated_at: string
          valor_nominal: number
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          client_id?: string | null
          codigo_barras?: string | null
          codigo_solicitacao: string
          created_at?: string
          data_vencimento: string
          emitido_em?: string
          id?: string
          linha_digitavel?: string | null
          motivo_cancelamento?: string | null
          nosso_numero?: string | null
          owner_id?: string | null
          pago_em?: string | null
          pdf_path?: string | null
          pix_copia_cola?: string | null
          pix_txid?: string | null
          raw?: Json | null
          seu_numero?: string | null
          situacao?: string
          transaction_id: string
          updated_at?: string
          valor_nominal: number
        }
        Update: {
          cancelado_em?: string | null
          client_id?: string | null
          codigo_barras?: string | null
          codigo_solicitacao?: string
          created_at?: string
          data_vencimento?: string
          emitido_em?: string
          id?: string
          linha_digitavel?: string | null
          motivo_cancelamento?: string | null
          nosso_numero?: string | null
          owner_id?: string | null
          pago_em?: string | null
          pdf_path?: string | null
          pix_copia_cola?: string | null
          pix_txid?: string | null
          raw?: Json | null
          seu_numero?: string | null
          situacao?: string
          transaction_id?: string
          updated_at?: string
          valor_nominal?: number
        }
        Relationships: [
          {
            foreignKeyName: "boletos_inter_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boletos_inter_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          all_day: boolean | null
          approval_id: string | null
          client_id: string | null
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          external_id: string | null
          google_calendar_id: string | null
          google_event_id: string | null
          google_meet_url: string | null
          id: string
          kind: string | null
          last_synced_at: string | null
          origin_id: string | null
          origin_type: string | null
          project_id: string | null
          source: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean | null
          approval_id?: string | null
          client_id?: string | null
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          external_id?: string | null
          google_calendar_id?: string | null
          google_event_id?: string | null
          google_meet_url?: string | null
          id?: string
          kind?: string | null
          last_synced_at?: string | null
          origin_id?: string | null
          origin_type?: string | null
          project_id?: string | null
          source?: string | null
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          all_day?: boolean | null
          approval_id?: string | null
          client_id?: string | null
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          external_id?: string | null
          google_calendar_id?: string | null
          google_event_id?: string | null
          google_meet_url?: string | null
          id?: string
          kind?: string | null
          last_synced_at?: string | null
          origin_id?: string | null
          origin_type?: string | null
          project_id?: string | null
          source?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias_financeiras: {
        Row: {
          created_at: string
          id: string
          nome: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          tipo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      client_deletion_audit: {
        Row: {
          client_id: string
          client_name: string
          created_at: string
          deleted_by: string | null
          deleted_by_name: string | null
          id: string
          jobs_removed: number
          portal_users_removed: number
          projects_removed: number
          proposals_kept: number
          proposals_removed: number
          services_removed: number
          transactions_cancelled: number
          transactions_kept: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          client_name: string
          created_at?: string
          deleted_by?: string | null
          deleted_by_name?: string | null
          id?: string
          jobs_removed?: number
          portal_users_removed?: number
          projects_removed?: number
          proposals_kept?: number
          proposals_removed?: number
          services_removed?: number
          transactions_cancelled?: number
          transactions_kept?: number
        }
        Update: {
          client_id?: string
          client_name?: string
          created_at?: string
          deleted_by?: string | null
          deleted_by_name?: string | null
          id?: string
          jobs_removed?: number
          portal_users_removed?: number
          projects_removed?: number
          proposals_kept?: number
          proposals_removed?: number
          services_removed?: number
          transactions_cancelled?: number
          transactions_kept?: number
        }
        Relationships: []
      }
      client_portal_users: {
        Row: {
          auth_user_id: string | null
          client_id: string
          created_at: string
          email: string
          id: string
          name: string
          permissions: NonNullable<Json>
          phone: string | null
          role: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          client_id: string
          created_at?: string
          email: string
          id?: string
          name: string
          permissions?: NonNullable<Json>
          phone?: string | null
          role?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          client_id?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          permissions?: NonNullable<Json>
          phone?: string | null
          role?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_portal_users_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_services: {
        Row: {
          billing_day: number
          client_id: string
          contract_type: string
          created_at: string
          id: string
          monthly_value: number
          notes: string | null
          one_time_value: number
          service_id: string
          start_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_day?: number
          client_id: string
          contract_type?: string
          created_at?: string
          id?: string
          monthly_value?: number
          notes?: string | null
          one_time_value?: number
          service_id: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Update: {
          billing_day?: number
          client_id?: string
          contract_type?: string
          created_at?: string
          id?: string
          monthly_value?: number
          notes?: string | null
          one_time_value?: number
          service_id?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_services_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      client_timeline_events: {
        Row: {
          actor_id: string | null
          client_id: string | null
          created_at: string
          description: string | null
          id: string
          lead_id: string | null
          metadata: Json | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          lead_id?: string | null
          metadata?: Json | null
          title: string
          type: string
        }
        Update: {
          actor_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          lead_id?: string | null
          metadata?: Json | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_timeline_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_timeline_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          address_number: string | null
          banner_url: string | null
          brand_primary: string | null
          brand_secondary: string | null
          city: string | null
          commercial_contact_email: string | null
          commercial_contact_name: string | null
          commercial_contact_phone: string | null
          company: string | null
          contract_type: string | null
          contract_value: number
          created_at: string
          document: string | null
          email: string | null
          financial_collection_date: string | null
          financial_collection_reason: string | null
          financial_collection_status: string
          financial_contact_email: string | null
          financial_contact_name: string | null
          financial_contact_phone: string | null
          has_editorial_calendar: boolean
          has_launch_grid: boolean
          id: string
          lead_id: string | null
          logo_url: string | null
          name: string
          neighborhood: string | null
          notes: string | null
          owner_id: string | null
          phone: string | null
          portal_cover_color: string | null
          portal_cover_url: string | null
          portal_enabled: boolean
          portal_primary_color: string | null
          portal_slug: string | null
          portal_text_color: string | null
          portal_user_id: string | null
          segment: string | null
          start_date: string | null
          state: string | null
          status: string
          updated_at: string
          website: string | null
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_number?: string | null
          banner_url?: string | null
          brand_primary?: string | null
          brand_secondary?: string | null
          city?: string | null
          commercial_contact_email?: string | null
          commercial_contact_name?: string | null
          commercial_contact_phone?: string | null
          company?: string | null
          contract_type?: string | null
          contract_value?: number
          created_at?: string
          document?: string | null
          email?: string | null
          financial_collection_date?: string | null
          financial_collection_reason?: string | null
          financial_collection_status?: string
          financial_contact_email?: string | null
          financial_contact_name?: string | null
          financial_contact_phone?: string | null
          has_editorial_calendar?: boolean
          has_launch_grid?: boolean
          id?: string
          lead_id?: string | null
          logo_url?: string | null
          name: string
          neighborhood?: string | null
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          portal_cover_color?: string | null
          portal_cover_url?: string | null
          portal_enabled?: boolean
          portal_primary_color?: string | null
          portal_slug?: string | null
          portal_text_color?: string | null
          portal_user_id?: string | null
          segment?: string | null
          start_date?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          website?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          address_number?: string | null
          banner_url?: string | null
          brand_primary?: string | null
          brand_secondary?: string | null
          city?: string | null
          commercial_contact_email?: string | null
          commercial_contact_name?: string | null
          commercial_contact_phone?: string | null
          company?: string | null
          contract_type?: string | null
          contract_value?: number
          created_at?: string
          document?: string | null
          email?: string | null
          financial_collection_date?: string | null
          financial_collection_reason?: string | null
          financial_collection_status?: string
          financial_contact_email?: string | null
          financial_contact_name?: string | null
          financial_contact_phone?: string | null
          has_editorial_calendar?: boolean
          has_launch_grid?: boolean
          id?: string
          lead_id?: string | null
          logo_url?: string | null
          name?: string
          neighborhood?: string | null
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          portal_cover_color?: string | null
          portal_cover_url?: string | null
          portal_enabled?: boolean
          portal_primary_color?: string | null
          portal_slug?: string | null
          portal_text_color?: string | null
          portal_user_id?: string | null
          segment?: string | null
          start_date?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          website?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      company_partners: {
        Row: {
          created_at: string
          distribution_type: string
          document: string | null
          email: string | null
          full_name: string
          id: string
          is_active: boolean
          notes: string | null
          phone: string | null
          pro_labore_amount: number | null
          share_percentage: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distribution_type?: string
          document?: string | null
          email?: string | null
          full_name: string
          id?: string
          is_active?: boolean
          notes?: string | null
          phone?: string | null
          pro_labore_amount?: number | null
          share_percentage?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          distribution_type?: string
          document?: string | null
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          phone?: string | null
          pro_labore_amount?: number | null
          share_percentage?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      contas_bancarias: {
        Row: {
          created_at: string
          id: string
          nome: string
          owner_id: string | null
          saldo_inicial: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          owner_id?: string | null
          saldo_inicial?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          owner_id?: string | null
          saldo_inicial?: number
          updated_at?: string
        }
        Relationships: []
      }
      contract_templates: {
        Row: {
          archived_at: string | null
          content: string
          created_at: string
          id: string
          is_active: boolean
          owner_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          owner_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          owner_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      contracts: {
        Row: {
          billing_day: number | null
          client_id: string
          created_at: string | null
          end_date: string | null
          id: string
          installments_count: number | null
          monthly_value: number | null
          notes: string | null
          owner_id: string | null
          partner_id: string | null
          payment_method: string | null
          proposal_id: string | null
          service_ids: string[] | null
          start_date: string
          status: string | null
          title: string
          total_value: number
          type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          billing_day?: number | null
          client_id: string
          created_at?: string | null
          end_date?: string | null
          id?: string
          installments_count?: number | null
          monthly_value?: number | null
          notes?: string | null
          owner_id?: string | null
          partner_id?: string | null
          payment_method?: string | null
          proposal_id?: string | null
          service_ids?: string[] | null
          start_date: string
          status?: string | null
          title: string
          total_value: number
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          billing_day?: number | null
          client_id?: string
          created_at?: string | null
          end_date?: string | null
          id?: string
          installments_count?: number | null
          monthly_value?: number | null
          notes?: string | null
          owner_id?: string | null
          partner_id?: string | null
          payment_method?: string | null
          proposal_id?: string | null
          service_ids?: string[] | null
          start_date?: string
          status?: string | null
          title?: string
          total_value?: number
          type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_roles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          name: string
          permissions: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      dme_batch_items: {
        Row: {
          batch_id: string
          created_at: string
          extra_demand_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          extra_demand_id: string
          id?: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          extra_demand_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dme_batch_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "dme_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dme_batch_items_extra_demand_id_fkey"
            columns: ["extra_demand_id"]
            isOneToOne: false
            referencedRelation: "extra_demands"
            referencedColumns: ["id"]
          },
        ]
      }
      dme_batches: {
        Row: {
          approved_at: string | null
          client_id: string
          consolidated_transaction_id: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          friendly_number: string | null
          id: string
          notes: string | null
          public_token: string
          rejected_at: string | null
          rejection_reason: string | null
          signature_client: string | null
          status: string
          total_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          client_id: string
          consolidated_transaction_id?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          friendly_number?: string | null
          id?: string
          notes?: string | null
          public_token?: string
          rejected_at?: string | null
          rejection_reason?: string | null
          signature_client?: string | null
          status?: string
          total_value?: number
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          client_id?: string
          consolidated_transaction_id?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          friendly_number?: string | null
          id?: string
          notes?: string | null
          public_token?: string
          rejected_at?: string | null
          rejection_reason?: string | null
          signature_client?: string | null
          status?: string
          total_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dme_batches_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dme_batches_consolidated_transaction_id_fkey"
            columns: ["consolidated_transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_month_strategies: {
        Row: {
          client_id: string
          created_at: string
          id: string
          month: number
          strategy: string
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          month: number
          strategy?: string
          updated_at?: string
          year: number
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          month?: number
          strategy?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "editorial_month_strategies_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_posts: {
        Row: {
          client_id: string
          content_type: Database["public"]["Enums"]["editorial_content_type"]
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          job_id: string | null
          scheduled_at: string
          social_network: Database["public"]["Enums"]["editorial_social_network"]
          status: Database["public"]["Enums"]["editorial_post_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          content_type: Database["public"]["Enums"]["editorial_content_type"]
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          job_id?: string | null
          scheduled_at: string
          social_network: Database["public"]["Enums"]["editorial_social_network"]
          status?: Database["public"]["Enums"]["editorial_post_status"]
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          content_type?: Database["public"]["Enums"]["editorial_content_type"]
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          job_id?: string | null
          scheduled_at?: string
          social_network?: Database["public"]["Enums"]["editorial_social_network"]
          status?: Database["public"]["Enums"]["editorial_post_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_posts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_posts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          column_number: number | null
          context: Json | null
          created_at: string
          file_path: string | null
          id: string
          line_number: number | null
          message: string
          page_url: string | null
          stack: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          column_number?: number | null
          context?: Json | null
          created_at?: string
          file_path?: string | null
          id?: string
          line_number?: number | null
          message: string
          page_url?: string | null
          stack?: string | null
          user_id?: string | null
        }
        Update: {
          column_number?: number | null
          context?: Json | null
          created_at?: string
          file_path?: string | null
          id?: string
          line_number?: number | null
          message?: string
          page_url?: string | null
          stack?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      extra_demands: {
        Row: {
          approved_at: string | null
          approved_by_client: boolean
          client_id: string
          consolidated_transaction_id: string | null
          contract_id: string | null
          conversion_alert_dismissed: boolean | null
          created_at: string
          deadline_days: number | null
          description: string | null
          due_date: string | null
          id: string
          is_billable: boolean
          number_display: string
          origin: string | null
          owner_id: string | null
          paid_at: string | null
          public_token: string | null
          rejected_at: string | null
          rejection_reason: string | null
          responsible_id: string | null
          status: string
          title: string
          transaction_id: string | null
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by_client?: boolean
          client_id: string
          consolidated_transaction_id?: string | null
          contract_id?: string | null
          conversion_alert_dismissed?: boolean | null
          created_at?: string
          deadline_days?: number | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_billable?: boolean
          number_display?: string
          origin?: string | null
          owner_id?: string | null
          paid_at?: string | null
          public_token?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          responsible_id?: string | null
          status?: string
          title: string
          transaction_id?: string | null
          updated_at?: string
          value?: number
        }
        Update: {
          approved_at?: string | null
          approved_by_client?: boolean
          client_id?: string
          consolidated_transaction_id?: string | null
          contract_id?: string | null
          conversion_alert_dismissed?: boolean | null
          created_at?: string
          deadline_days?: number | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_billable?: boolean
          number_display?: string
          origin?: string | null
          owner_id?: string | null
          paid_at?: string | null
          public_token?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          responsible_id?: string | null
          status?: string
          title?: string
          transaction_id?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "extra_demands_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extra_demands_consolidated_transaction_id_fkey"
            columns: ["consolidated_transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extra_demands_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extra_demands_responsible_profile_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extra_demands_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      google_calendar_connections: {
        Row: {
          created_at: string | null
          google_account_email: string | null
          id: string
          is_bidirectional: boolean | null
          is_sync_enabled: boolean | null
          last_pulled_at: string | null
          selected_calendar_id: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          google_account_email?: string | null
          id?: string
          is_bidirectional?: boolean | null
          is_sync_enabled?: boolean | null
          last_pulled_at?: string | null
          selected_calendar_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          google_account_email?: string | null
          id?: string
          is_bidirectional?: boolean | null
          is_sync_enabled?: boolean | null
          last_pulled_at?: string | null
          selected_calendar_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      google_oauth_credentials: {
        Row: {
          access_token: string | null
          access_token_expires_at: string | null
          account_email: string | null
          created_at: string
          id: string
          oauth_state: string | null
          oauth_state_expires_at: string | null
          refresh_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          access_token_expires_at?: string | null
          account_email?: string | null
          created_at?: string
          id: string
          oauth_state?: string | null
          oauth_state_expires_at?: string | null
          refresh_token?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          access_token_expires_at?: string | null
          account_email?: string | null
          created_at?: string
          id?: string
          oauth_state?: string | null
          oauth_state_expires_at?: string | null
          refresh_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      job_approval_logs: {
        Row: {
          action: string
          attachment_id: string | null
          client_id: string | null
          created_at: string
          created_by: string
          feedback: string | null
          id: string
          job_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          attachment_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string
          feedback?: string | null
          id?: string
          job_id: string
        }
        Update: {
          action?: string
          attachment_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string
          feedback?: string | null
          id?: string
          job_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_approval_logs_attachment_id_fkey"
            columns: ["attachment_id"]
            isOneToOne: false
            referencedRelation: "job_attachments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_approval_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_approval_logs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_attachments: {
        Row: {
          category: string | null
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          job_id: string
          share_link_id: string | null
          uploaded_by_partner_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          job_id: string
          share_link_id?: string | null
          uploaded_by_partner_id?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          job_id?: string
          share_link_id?: string | null
          uploaded_by_partner_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_attachments_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_attachments_share_link_id_fkey"
            columns: ["share_link_id"]
            isOneToOne: false
            referencedRelation: "job_share_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_attachments_uploaded_by_partner_id_fkey"
            columns: ["uploaded_by_partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      job_checklist: {
        Row: {
          content: string
          created_at: string
          done: boolean
          id: string
          job_id: string
          order_index: number
          partner_id: string | null
          responsible_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          done?: boolean
          id?: string
          job_id: string
          order_index?: number
          partner_id?: string | null
          responsible_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          done?: boolean
          id?: string
          job_id?: string
          order_index?: number
          partner_id?: string | null
          responsible_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_checklist_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_checklist_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_checklist_responsible_id_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_internal: boolean
          is_system: boolean | null
          job_id: string
          mentions: NonNullable<Json>
          metadata: Json | null
          previous_versions: Json | null
          type: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_internal?: boolean
          is_system?: boolean | null
          job_id: string
          mentions?: NonNullable<Json>
          metadata?: Json | null
          previous_versions?: Json | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          is_system?: boolean | null
          job_id?: string
          mentions?: NonNullable<Json>
          metadata?: Json | null
          previous_versions?: Json | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_comments_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_history: {
        Row: {
          action: string
          created_at: string
          from_value: string | null
          id: string
          job_id: string
          metadata: Json | null
          to_value: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          from_value?: string | null
          id?: string
          job_id: string
          metadata?: Json | null
          to_value?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          from_value?: string | null
          id?: string
          job_id?: string
          metadata?: Json | null
          to_value?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_history_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_share_links: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          job_id: string
          last_accessed_at: string | null
          partner_id: string | null
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          job_id: string
          last_accessed_at?: string | null
          partner_id?: string | null
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          job_id?: string
          last_accessed_at?: string | null
          partner_id?: string | null
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_share_links_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_share_links_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      job_stages: {
        Row: {
          color: string
          created_at: string
          editorial_status:
            | Database["public"]["Enums"]["editorial_post_status"]
            | null
          id: string
          is_done: boolean
          name: string
          order_index: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          editorial_status?:
            | Database["public"]["Enums"]["editorial_post_status"]
            | null
          id?: string
          is_done?: boolean
          name: string
          order_index?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          editorial_status?:
            | Database["public"]["Enums"]["editorial_post_status"]
            | null
          id?: string
          is_done?: boolean
          name?: string
          order_index?: number
          updated_at?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          approval_token: string | null
          assignee_id: string | null
          attachments: Json | null
          briefing_guidelines: string | null
          briefing_links: string[] | null
          briefing_notes: string | null
          briefing_objective: string | null
          briefing_references: string | null
          client_id: string
          completed_steps: number | null
          contract_id: string | null
          created_at: string
          custom_fields: Json | null
          custom_fields_schema: Json | null
          custom_form_data: Json | null
          description: string | null
          dme_id: string | null
          done_at: string | null
          due_date: string | null
          editorial_post_id: string | null
          feedback_at: string | null
          freelancer_id: string | null
          id: string
          job_type: string | null
          labels: NonNullable<Json>
          last_activity_at: string | null
          last_feedback: string | null
          launch_product_id: string | null
          main_responsible_id: string | null
          operational_observations: string | null
          order_index: number
          period: string | null
          planning_month: string | null
          priority: string
          progress_percentage: number | null
          project_id: string
          service_id: string
          show_in_portal: boolean
          stage_id: string | null
          status: string | null
          strategic_node_id: string | null
          team_involved: Json | null
          title: string
          total_steps: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_token?: string | null
          assignee_id?: string | null
          attachments?: Json | null
          briefing_guidelines?: string | null
          briefing_links?: string[] | null
          briefing_notes?: string | null
          briefing_objective?: string | null
          briefing_references?: string | null
          client_id: string
          completed_steps?: number | null
          contract_id?: string | null
          created_at?: string
          custom_fields?: Json | null
          custom_fields_schema?: Json | null
          custom_form_data?: Json | null
          description?: string | null
          dme_id?: string | null
          done_at?: string | null
          due_date?: string | null
          editorial_post_id?: string | null
          feedback_at?: string | null
          freelancer_id?: string | null
          id?: string
          job_type?: string | null
          labels?: NonNullable<Json>
          last_activity_at?: string | null
          last_feedback?: string | null
          launch_product_id?: string | null
          main_responsible_id?: string | null
          operational_observations?: string | null
          order_index?: number
          period?: string | null
          planning_month?: string | null
          priority?: string
          progress_percentage?: number | null
          project_id: string
          service_id: string
          show_in_portal?: boolean
          stage_id?: string | null
          status?: string | null
          strategic_node_id?: string | null
          team_involved?: Json | null
          title: string
          total_steps?: number | null
          updated_at?: string
        }
        Update: {
          approval_token?: string | null
          assignee_id?: string | null
          attachments?: Json | null
          briefing_guidelines?: string | null
          briefing_links?: string[] | null
          briefing_notes?: string | null
          briefing_objective?: string | null
          briefing_references?: string | null
          client_id?: string
          completed_steps?: number | null
          contract_id?: string | null
          created_at?: string
          custom_fields?: Json | null
          custom_fields_schema?: Json | null
          custom_form_data?: Json | null
          description?: string | null
          dme_id?: string | null
          done_at?: string | null
          due_date?: string | null
          editorial_post_id?: string | null
          feedback_at?: string | null
          freelancer_id?: string | null
          id?: string
          job_type?: string | null
          labels?: NonNullable<Json>
          last_activity_at?: string | null
          last_feedback?: string | null
          launch_product_id?: string | null
          main_responsible_id?: string | null
          operational_observations?: string | null
          order_index?: number
          period?: string | null
          planning_month?: string | null
          priority?: string
          progress_percentage?: number | null
          project_id?: string
          service_id?: string
          show_in_portal?: boolean
          stage_id?: string | null
          status?: string | null
          strategic_node_id?: string | null
          team_involved?: Json | null
          title?: string
          total_steps?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_dme_id_fkey"
            columns: ["dme_id"]
            isOneToOne: false
            referencedRelation: "extra_demands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_editorial_post_id_fkey"
            columns: ["editorial_post_id"]
            isOneToOne: false
            referencedRelation: "editorial_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_freelancer_id_fkey"
            columns: ["freelancer_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_launch_product_id_fkey"
            columns: ["launch_product_id"]
            isOneToOne: false
            referencedRelation: "launch_grid_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "job_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_strategic_node_id_fkey"
            columns: ["strategic_node_id"]
            isOneToOne: false
            referencedRelation: "strategic_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_documents: {
        Row: {
          category: string
          client_id: string | null
          content: string | null
          created_at: string
          created_by: string
          description: string | null
          favorited_by: string[]
          file_name: string | null
          file_path: string | null
          file_type: string | null
          id: string
          segment: string | null
          source_ref: string | null
          source_type: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          client_id?: string | null
          content?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          favorited_by?: string[]
          file_name?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          segment?: string | null
          source_ref?: string | null
          source_type?: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          client_id?: string | null
          content?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          favorited_by?: string[]
          file_name?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          segment?: string | null
          source_ref?: string | null
          source_type?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_grid_products: {
        Row: {
          boletim: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          grid_id: string
          id: string
          image_url: string | null
          links: NonNullable<Json>
          name: string
          notes: string | null
          order_index: number
          responsible_id: string | null
          skus: NonNullable<Json>
          status_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          boletim?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          grid_id: string
          id?: string
          image_url?: string | null
          links?: NonNullable<Json>
          name: string
          notes?: string | null
          order_index?: number
          responsible_id?: string | null
          skus?: NonNullable<Json>
          status_id?: string | null
          updated_at?: string
        }
        Update: {
          boletim?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          grid_id?: string
          id?: string
          image_url?: string | null
          links?: NonNullable<Json>
          name?: string
          notes?: string | null
          order_index?: number
          responsible_id?: string | null
          skus?: NonNullable<Json>
          status_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_grid_products_grid_id_fkey"
            columns: ["grid_id"]
            isOneToOne: false
            referencedRelation: "launch_grids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "launch_grid_products_status_id_fkey"
            columns: ["status_id"]
            isOneToOne: false
            referencedRelation: "job_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_grid_statuses: {
        Row: {
          color: string
          created_at: string
          grid_id: string
          id: string
          is_done: boolean
          label: string
          order_index: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          grid_id: string
          id?: string
          is_done?: boolean
          label: string
          order_index?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          grid_id?: string
          id?: string
          is_done?: boolean
          label?: string
          order_index?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_grid_statuses_grid_id_fkey"
            columns: ["grid_id"]
            isOneToOne: false
            referencedRelation: "launch_grids"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_grids: {
        Row: {
          client_id: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          launch_date: string | null
          owner_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          launch_date?: string | null
          owner_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          launch_date?: string | null
          owner_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "launch_grids_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_activities: {
        Row: {
          content: string | null
          created_at: string
          id: string
          lead_id: string
          metadata: NonNullable<Json>
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          lead_id: string
          metadata?: NonNullable<Json>
          type?: string
          user_id?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          lead_id?: string
          metadata?: NonNullable<Json>
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_source_submissions: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          ip: string | null
          lead_id: string | null
          payload: NonNullable<Json>
          source_id: string | null
          status: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          ip?: string | null
          lead_id?: string | null
          payload?: NonNullable<Json>
          source_id?: string | null
          status?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          ip?: string | null
          lead_id?: string | null
          payload?: NonNullable<Json>
          source_id?: string | null
          status?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_source_submissions_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_source_submissions_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "lead_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_source_submissions_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "lead_sources_public"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_sources: {
        Row: {
          created_at: string
          default_stage_id: string | null
          gtag_id: string | null
          id: string
          is_active: boolean
          landing_accent_color: string | null
          landing_benefits: NonNullable<Json>
          landing_bg_color: string | null
          landing_cta_label: string | null
          landing_description: string | null
          landing_form_fields: NonNullable<Json>
          landing_headline: string | null
          landing_hero_image_url: string | null
          landing_logo_url: string | null
          landing_redirect_url: string | null
          landing_subheadline: string | null
          landing_success_message: string | null
          landing_testimonials: NonNullable<Json>
          name: string
          notify_user_ids: string[]
          owner_id: string | null
          pixel_meta_id: string | null
          secret: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_stage_id?: string | null
          gtag_id?: string | null
          id?: string
          is_active?: boolean
          landing_accent_color?: string | null
          landing_benefits?: NonNullable<Json>
          landing_bg_color?: string | null
          landing_cta_label?: string | null
          landing_description?: string | null
          landing_form_fields?: NonNullable<Json>
          landing_headline?: string | null
          landing_hero_image_url?: string | null
          landing_logo_url?: string | null
          landing_redirect_url?: string | null
          landing_subheadline?: string | null
          landing_success_message?: string | null
          landing_testimonials?: NonNullable<Json>
          name: string
          notify_user_ids?: string[]
          owner_id?: string | null
          pixel_meta_id?: string | null
          secret?: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_stage_id?: string | null
          gtag_id?: string | null
          id?: string
          is_active?: boolean
          landing_accent_color?: string | null
          landing_benefits?: NonNullable<Json>
          landing_bg_color?: string | null
          landing_cta_label?: string | null
          landing_description?: string | null
          landing_form_fields?: NonNullable<Json>
          landing_headline?: string | null
          landing_hero_image_url?: string | null
          landing_logo_url?: string | null
          landing_redirect_url?: string | null
          landing_subheadline?: string | null
          landing_success_message?: string | null
          landing_testimonials?: NonNullable<Json>
          name?: string
          notify_user_ids?: string[]
          owner_id?: string | null
          pixel_meta_id?: string | null
          secret?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_sources_default_stage_id_fkey"
            columns: ["default_stage_id"]
            isOneToOne: false
            referencedRelation: "lead_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_stages: {
        Row: {
          color: string
          created_at: string
          follow_up_days: number | null
          id: string
          is_lost: boolean
          is_won: boolean
          name: string
          order_index: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          follow_up_days?: number | null
          id?: string
          is_lost?: boolean
          is_won?: boolean
          name: string
          order_index?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          follow_up_days?: number | null
          id?: string
          is_lost?: boolean
          is_won?: boolean
          name?: string
          order_index?: number
          updated_at?: string
        }
        Relationships: []
      }
      lead_tasks: {
        Row: {
          assigned_to: string | null
          auto_generated: boolean
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          lead_id: string
          status: string
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          auto_generated?: boolean
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id: string
          status?: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          auto_generated?: boolean
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string
          status?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          company: string | null
          contact_status: string | null
          created_at: string
          email: string | null
          id: string
          landing_page_url: string | null
          lost_reason: string | null
          name: string
          notes: string | null
          order_index: number
          origin_partner_id: string | null
          owner_id: string | null
          phone: string | null
          referrer_url: string | null
          source: string | null
          source_id: string | null
          stage_id: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          value: number
          won_at: string | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          contact_status?: string | null
          created_at?: string
          email?: string | null
          id?: string
          landing_page_url?: string | null
          lost_reason?: string | null
          name: string
          notes?: string | null
          order_index?: number
          origin_partner_id?: string | null
          owner_id?: string | null
          phone?: string | null
          referrer_url?: string | null
          source?: string | null
          source_id?: string | null
          stage_id?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value?: number
          won_at?: string | null
        }
        Update: {
          company?: string | null
          contact_status?: string | null
          created_at?: string
          email?: string | null
          id?: string
          landing_page_url?: string | null
          lost_reason?: string | null
          name?: string
          notes?: string | null
          order_index?: number
          origin_partner_id?: string | null
          owner_id?: string | null
          phone?: string | null
          referrer_url?: string | null
          source?: string | null
          source_id?: string | null
          stage_id?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value?: number
          won_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_origin_partner_id_fkey"
            columns: ["origin_partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "lead_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "lead_sources_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "lead_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read: boolean
          receiver_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          read?: boolean
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read?: boolean
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      mockup_profiles: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          posts: NonNullable<Json>
          share_expires_at: string | null
          share_token_hash: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          posts?: NonNullable<Json>
          share_expires_at?: string | null
          share_token_hash?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          posts?: NonNullable<Json>
          share_expires_at?: string | null
          share_token_hash?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mockup_profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mockup_profiles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          created_at: string | null
          dedupe_key: string | null
          id: string
          lido: boolean | null
          link: string | null
          mensagem: string
          tipo: string | null
          titulo: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dedupe_key?: string | null
          id?: string
          lido?: boolean | null
          link?: string | null
          mensagem: string
          tipo?: string | null
          titulo: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          dedupe_key?: string | null
          id?: string
          lido?: boolean | null
          link?: string | null
          mensagem?: string
          tipo?: string | null
          titulo?: string
          user_id?: string | null
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          agenda: boolean | null
          approvals: boolean | null
          comments: boolean | null
          email_enabled: boolean | null
          finance: boolean | null
          jobs: boolean | null
          mentions: boolean | null
          push_enabled: boolean | null
          sound_agenda: boolean | null
          sound_approvals: boolean | null
          sound_enabled: boolean | null
          sound_jobs: boolean | null
          sound_mentions: boolean | null
          sound_volume: string | null
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean | null
        }
        ComputedFields: never
        Insert: {
          agenda?: boolean | null
          approvals?: boolean | null
          comments?: boolean | null
          email_enabled?: boolean | null
          finance?: boolean | null
          jobs?: boolean | null
          mentions?: boolean | null
          push_enabled?: boolean | null
          sound_agenda?: boolean | null
          sound_approvals?: boolean | null
          sound_enabled?: boolean | null
          sound_jobs?: boolean | null
          sound_mentions?: boolean | null
          sound_volume?: string | null
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean | null
        }
        Update: {
          agenda?: boolean | null
          approvals?: boolean | null
          comments?: boolean | null
          email_enabled?: boolean | null
          finance?: boolean | null
          jobs?: boolean | null
          mentions?: boolean | null
          push_enabled?: boolean | null
          sound_agenda?: boolean | null
          sound_approvals?: boolean | null
          sound_enabled?: boolean | null
          sound_jobs?: boolean | null
          sound_mentions?: boolean | null
          sound_volume?: string | null
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean | null
        }
        Relationships: []
      }
      onboarding_steps: {
        Row: {
          assignee_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          notes: string | null
          onboarding_id: string
          order_index: number
          responsible_type: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          onboarding_id: string
          order_index?: number
          responsible_type?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          onboarding_id?: string
          order_index?: number
          responsible_type?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_steps_onboarding_id_fkey"
            columns: ["onboarding_id"]
            isOneToOne: false
            referencedRelation: "onboardings"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_template_steps: {
        Row: {
          created_at: string
          days_after_start: number
          description: string | null
          id: string
          order_index: number
          responsible_type: string
          template_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_after_start?: number
          description?: string | null
          id?: string
          order_index?: number
          responsible_type?: string
          template_id: string
          title: string
        }
        Update: {
          created_at?: string
          days_after_start?: number
          description?: string | null
          id?: string
          order_index?: number
          responsible_type?: string
          template_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_template_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "onboarding_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      onboardings: {
        Row: {
          client_id: string
          completed_at: string | null
          contract_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          expected_end_date: string | null
          id: string
          owner_id: string | null
          progress_percentage: number
          proposal_id: string | null
          start_date: string
          status: string
          template_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          completed_at?: string | null
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          expected_end_date?: string | null
          id?: string
          owner_id?: string | null
          progress_percentage?: number
          proposal_id?: string | null
          start_date?: string
          status?: string
          template_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          completed_at?: string | null
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          expected_end_date?: string | null
          id?: string
          owner_id?: string | null
          progress_percentage?: number
          proposal_id?: string | null
          start_date?: string
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboardings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboardings_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboardings_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboardings_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "onboarding_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_advances: {
        Row: {
          advance_date: string
          amount: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          notes: string | null
          partner_id: string
          settled_amount: number
          status: string
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advance_date?: string
          amount: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          notes?: string | null
          partner_id: string
          settled_amount?: number
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          advance_date?: string
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          notes?: string | null
          partner_id?: string
          settled_amount?: number
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_advances_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "company_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_advances_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          availability: string | null
          bank_info: string | null
          city: string | null
          commission_type: string | null
          commission_value: number | null
          company_name: string | null
          created_at: string
          created_by: string | null
          document: string | null
          email: string | null
          hourly_rate: number | null
          id: string
          name: string
          observations: string | null
          partnership_type: string | null
          phone: string | null
          photo_url: string | null
          pix_key: string | null
          project_rate: number | null
          responsible_name: string | null
          specialty: string | null
          status: string | null
          type: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          bank_info?: string | null
          city?: string | null
          commission_type?: string | null
          commission_value?: number | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          document?: string | null
          email?: string | null
          hourly_rate?: number | null
          id?: string
          name: string
          observations?: string | null
          partnership_type?: string | null
          phone?: string | null
          photo_url?: string | null
          pix_key?: string | null
          project_rate?: number | null
          responsible_name?: string | null
          specialty?: string | null
          status?: string | null
          type: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          availability?: string | null
          bank_info?: string | null
          city?: string | null
          commission_type?: string | null
          commission_value?: number | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          document?: string | null
          email?: string | null
          hourly_rate?: number | null
          id?: string
          name?: string
          observations?: string | null
          partnership_type?: string | null
          phone?: string | null
          photo_url?: string | null
          pix_key?: string | null
          project_rate?: number | null
          responsible_name?: string | null
          specialty?: string | null
          status?: string | null
          type?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      presentation_slides: {
        Row: {
          body: string | null
          created_at: string
          cta_label: string | null
          cta_url: string | null
          eyebrow: string | null
          id: string
          image_url: string | null
          layout: string
          order_index: number
          presentation_id: string
          subtitle: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          eyebrow?: string | null
          id?: string
          image_url?: string | null
          layout?: string
          order_index?: number
          presentation_id: string
          subtitle?: string | null
          title?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          eyebrow?: string | null
          id?: string
          image_url?: string | null
          layout?: string
          order_index?: number
          presentation_id?: string
          subtitle?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "presentation_slides_presentation_id_fkey"
            columns: ["presentation_id"]
            isOneToOne: false
            referencedRelation: "presentations"
            referencedColumns: ["id"]
          },
        ]
      }
      presentations: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_settings: {
        Row: {
          base_revenue: number
          billable_days: number
          billable_time_percent: number
          commission_percent: number
          created_at: string
          day_rate: number
          fixed_monthly_costs: number
          id: string
          internal_hourly_cost: number
          max_discount_percent: number
          max_freelance_days: number
          mixed_third_party_multiplier: number
          productive_hours_per_member: number
          productive_time_percent: number
          profit_percent: number
          reference_workdays: number
          sizes: NonNullable<Json>
          structure_cost: number
          tax_percent: number
          team_members: number
          third_party_multiplier: number | null
          total_pro_labore: number
          updated_at: string
          updated_by: string | null
          urgency_percent: number
          variable_monthly_costs: number
          workday_hours: number
        }
        ComputedFields: never
        Insert: {
          base_revenue?: number
          billable_days?: number
          billable_time_percent?: number
          commission_percent?: number
          created_at?: string
          day_rate?: number
          fixed_monthly_costs?: number
          id?: string
          internal_hourly_cost?: number
          max_discount_percent?: number
          max_freelance_days?: number
          mixed_third_party_multiplier?: number
          productive_hours_per_member?: number
          productive_time_percent?: number
          profit_percent?: number
          reference_workdays?: number
          sizes?: NonNullable<Json>
          structure_cost?: number
          tax_percent?: number
          team_members?: number
          third_party_multiplier?: number | null
          total_pro_labore?: number
          updated_at?: string
          updated_by?: string | null
          urgency_percent?: number
          variable_monthly_costs?: number
          workday_hours?: number
        }
        Update: {
          base_revenue?: number
          billable_days?: number
          billable_time_percent?: number
          commission_percent?: number
          created_at?: string
          day_rate?: number
          fixed_monthly_costs?: number
          id?: string
          internal_hourly_cost?: number
          max_discount_percent?: number
          max_freelance_days?: number
          mixed_third_party_multiplier?: number
          productive_hours_per_member?: number
          productive_time_percent?: number
          profit_percent?: number
          reference_workdays?: number
          sizes?: NonNullable<Json>
          structure_cost?: number
          tax_percent?: number
          team_members?: number
          third_party_multiplier?: number | null
          total_pro_labore?: number
          updated_at?: string
          updated_by?: string | null
          urgency_percent?: number
          variable_monthly_costs?: number
          workday_hours?: number
        }
        Relationships: []
      }
      pricing_settings_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          pricing_settings_id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          pricing_settings_id: string
          snapshot: NonNullable<Json>
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          pricing_settings_id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "pricing_settings_history_pricing_settings_id_fkey"
            columns: ["pricing_settings_id"]
            isOneToOne: false
            referencedRelation: "pricing_settings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          agency_logo_url: string | null
          avatar_url: string | null
          created_at: string
          custom_role_id: string | null
          department: string | null
          display_name: string | null
          full_name: string | null
          google_calendar_connected: boolean | null
          google_calendar_id: string | null
          google_refresh_token: string | null
          id: string
          job_title: string | null
          last_access: string | null
          phone: string | null
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_logo_url?: string | null
          avatar_url?: string | null
          created_at?: string
          custom_role_id?: string | null
          department?: string | null
          display_name?: string | null
          full_name?: string | null
          google_calendar_connected?: boolean | null
          google_calendar_id?: string | null
          google_refresh_token?: string | null
          id: string
          job_title?: string | null
          last_access?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          agency_logo_url?: string | null
          avatar_url?: string | null
          created_at?: string
          custom_role_id?: string | null
          department?: string | null
          display_name?: string | null
          full_name?: string | null
          google_calendar_connected?: boolean | null
          google_calendar_id?: string | null
          google_refresh_token?: string | null
          id?: string
          job_title?: string | null
          last_access?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_custom_role_id_fkey"
            columns: ["custom_role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_members: {
        Row: {
          created_at: string
          id: string
          project_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          briefing: string | null
          client_id: string
          color: string | null
          completed_jobs: number
          contract_id: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          name: string
          owner_id: string | null
          proposal_id: string | null
          responsible_id: string | null
          start_date: string | null
          status: string
          total_jobs: number
          type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          briefing?: string | null
          client_id: string
          color?: string | null
          completed_jobs?: number
          contract_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          name: string
          owner_id?: string | null
          proposal_id?: string | null
          responsible_id?: string | null
          start_date?: string | null
          status?: string
          total_jobs?: number
          type?: string | null
          updated_at?: string
        }
        Update: {
          briefing?: string | null
          client_id?: string
          color?: string | null
          completed_jobs?: number
          contract_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          name?: string
          owner_id?: string | null
          proposal_id?: string | null
          responsible_id?: string | null
          start_date?: string | null
          status?: string
          total_jobs?: number
          type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_responsible_id_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_events: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string
          id: string
          payload: NonNullable<Json>
          proposal_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          proposal_id: string
          type: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          proposal_id?: string
          type?: string
        }
        Relationships: []
      }
      proposal_items: {
        Row: {
          created_at: string
          deliverables: NonNullable<Json>
          description: string | null
          id: string
          order_index: number
          pricing_snapshot: Json | null
          proposal_id: string
          quantity: number
          recurrence: string
          title: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deliverables?: NonNullable<Json>
          description?: string | null
          id?: string
          order_index?: number
          pricing_snapshot?: Json | null
          proposal_id: string
          quantity?: number
          recurrence?: string
          title: string
          unit_price?: number
        }
        Update: {
          created_at?: string
          deliverables?: NonNullable<Json>
          description?: string | null
          id?: string
          order_index?: number
          pricing_snapshot?: Json | null
          proposal_id?: string
          quantity?: number
          recurrence?: string
          title?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "proposal_items_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          accepted_at: string | null
          accepted_ip: string | null
          accepted_name: string | null
          accepted_user_agent: string | null
          account_id: string | null
          approval_token: string | null
          auto_create_jobs: boolean
          billing_day: number
          briefing: string | null
          cancellation_reason: string | null
          cancellation_type: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          category_id: string | null
          client_cpf: string | null
          client_email: string | null
          client_id: string | null
          client_name: string
          client_role: string | null
          client_signature_data: string | null
          client_signed_email: string | null
          commercial_id: string | null
          contract_content: string | null
          contract_template_id: string | null
          contract_term: string | null
          contract_type: string
          converted_at: string | null
          created_at: string
          currency: string
          deleted_at: string | null
          external_signature_filename: string | null
          external_signature_url: string | null
          first_due_date: string | null
          generated_contract_id: string | null
          generated_project_id: string | null
          id: string
          installments: number
          internal_approval: boolean | null
          internal_approval_at: string | null
          internal_approval_by: string | null
          intro: string | null
          is_special_negotiation: boolean | null
          lead_id: string | null
          monthly_investment: number
          notes: string | null
          number_display: string | null
          one_time_investment: number
          owner_id: string | null
          parent_id: string | null
          payment_installments_config: Json | null
          payment_kind: string
          payment_method: string | null
          public_token: string
          recurring_months: number
          responsible_id: string | null
          root_proposal_id: string | null
          scheduled_adjustments: NonNullable<Json>
          scope: string | null
          scope_text: Json | null
          sent_at: string | null
          service_ids: string[]
          service_start_date: string | null
          service_type: string | null
          signature_agency: string | null
          signature_client: string | null
          signed_at_agency: string | null
          signed_at_client: string | null
          signed_metadata: Json | null
          status: string
          structure_status: string | null
          target_kind: string
          title: string
          total: number
          updated_at: string
          valid_until: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_ip?: string | null
          accepted_name?: string | null
          accepted_user_agent?: string | null
          account_id?: string | null
          approval_token?: string | null
          auto_create_jobs?: boolean
          billing_day?: number
          briefing?: string | null
          cancellation_reason?: string | null
          cancellation_type?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          category_id?: string | null
          client_cpf?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name: string
          client_role?: string | null
          client_signature_data?: string | null
          client_signed_email?: string | null
          commercial_id?: string | null
          contract_content?: string | null
          contract_template_id?: string | null
          contract_term?: string | null
          contract_type?: string
          converted_at?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          external_signature_filename?: string | null
          external_signature_url?: string | null
          first_due_date?: string | null
          generated_contract_id?: string | null
          generated_project_id?: string | null
          id?: string
          installments?: number
          internal_approval?: boolean | null
          internal_approval_at?: string | null
          internal_approval_by?: string | null
          intro?: string | null
          is_special_negotiation?: boolean | null
          lead_id?: string | null
          monthly_investment?: number
          notes?: string | null
          number_display?: string | null
          one_time_investment?: number
          owner_id?: string | null
          parent_id?: string | null
          payment_installments_config?: Json | null
          payment_kind?: string
          payment_method?: string | null
          public_token?: string
          recurring_months?: number
          responsible_id?: string | null
          root_proposal_id?: string | null
          scheduled_adjustments?: NonNullable<Json>
          scope?: string | null
          scope_text?: Json | null
          sent_at?: string | null
          service_ids?: string[]
          service_start_date?: string | null
          service_type?: string | null
          signature_agency?: string | null
          signature_client?: string | null
          signed_at_agency?: string | null
          signed_at_client?: string | null
          signed_metadata?: Json | null
          status?: string
          structure_status?: string | null
          target_kind?: string
          title: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          version?: number | null
        }
        Update: {
          accepted_at?: string | null
          accepted_ip?: string | null
          accepted_name?: string | null
          accepted_user_agent?: string | null
          account_id?: string | null
          approval_token?: string | null
          auto_create_jobs?: boolean
          billing_day?: number
          briefing?: string | null
          cancellation_reason?: string | null
          cancellation_type?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          category_id?: string | null
          client_cpf?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string
          client_role?: string | null
          client_signature_data?: string | null
          client_signed_email?: string | null
          commercial_id?: string | null
          contract_content?: string | null
          contract_template_id?: string | null
          contract_term?: string | null
          contract_type?: string
          converted_at?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          external_signature_filename?: string | null
          external_signature_url?: string | null
          first_due_date?: string | null
          generated_contract_id?: string | null
          generated_project_id?: string | null
          id?: string
          installments?: number
          internal_approval?: boolean | null
          internal_approval_at?: string | null
          internal_approval_by?: string | null
          intro?: string | null
          is_special_negotiation?: boolean | null
          lead_id?: string | null
          monthly_investment?: number
          notes?: string | null
          number_display?: string | null
          one_time_investment?: number
          owner_id?: string | null
          parent_id?: string | null
          payment_installments_config?: Json | null
          payment_kind?: string
          payment_method?: string | null
          public_token?: string
          recurring_months?: number
          responsible_id?: string | null
          root_proposal_id?: string | null
          scheduled_adjustments?: NonNullable<Json>
          scope?: string | null
          scope_text?: Json | null
          sent_at?: string | null
          service_ids?: string[]
          service_start_date?: string | null
          service_type?: string | null
          signature_agency?: string | null
          signature_client?: string | null
          signed_at_agency?: string | null
          signed_at_client?: string | null
          signed_metadata?: Json | null
          status?: string
          structure_status?: string | null
          target_kind?: string
          title?: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "proposals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_contract_template_id_fkey"
            columns: ["contract_template_id"]
            isOneToOne: false
            referencedRelation: "contract_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_root_proposal_id_fkey"
            columns: ["root_proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      report_templates: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_default: boolean
          name: string
          slides: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          name: string
          slides?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          name?: string
          slides?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          client_id: string | null
          created_at: string
          created_by: string | null
          id: string
          slides: NonNullable<Json>
          status: string
          template_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          slides?: NonNullable<Json>
          status?: string
          template_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          slides?: NonNullable<Json>
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "report_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      scope_templates: {
        Row: {
          category: string | null
          content: string
          created_at: string
          id: string
          name: string
          owner_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          id?: string
          name: string
          owner_id?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      script_scenes: {
        Row: {
          created_at: string
          duration_sec: number | null
          id: string
          production_notes: string | null
          reference_image_url: string | null
          reference_url: string | null
          scene_number: number
          script_id: string
          speech: string | null
          updated_at: string
          visual: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_sec?: number | null
          id?: string
          production_notes?: string | null
          reference_image_url?: string | null
          reference_url?: string | null
          scene_number?: number
          script_id: string
          speech?: string | null
          updated_at?: string
          visual?: string
        }
        Update: {
          created_at?: string
          duration_sec?: number | null
          id?: string
          production_notes?: string | null
          reference_image_url?: string | null
          reference_url?: string | null
          scene_number?: number
          script_id?: string
          speech?: string | null
          updated_at?: string
          visual?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_scenes_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      scripts: {
        Row: {
          client_id: string
          content_type: Database["public"]["Enums"]["script_content_type"]
          created_at: string
          created_by: string | null
          estimated_duration_sec: number | null
          id: string
          job_id: string
          platform: Database["public"]["Enums"]["script_platform"]
          status: Database["public"]["Enums"]["script_status"]
          title: string
          updated_at: string
          video_format:
            | Database["public"]["Enums"]["script_video_format"]
            | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          content_type: Database["public"]["Enums"]["script_content_type"]
          created_at?: string
          created_by?: string | null
          estimated_duration_sec?: number | null
          id?: string
          job_id: string
          platform: Database["public"]["Enums"]["script_platform"]
          status?: Database["public"]["Enums"]["script_status"]
          title: string
          updated_at?: string
          video_format?:
            | Database["public"]["Enums"]["script_video_format"]
            | null
        }
        Update: {
          client_id?: string
          content_type?: Database["public"]["Enums"]["script_content_type"]
          created_at?: string
          created_by?: string | null
          estimated_duration_sec?: number | null
          id?: string
          job_id?: string
          platform?: Database["public"]["Enums"]["script_platform"]
          status?: Database["public"]["Enums"]["script_status"]
          title?: string
          updated_at?: string
          video_format?:
            | Database["public"]["Enums"]["script_video_format"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "scripts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scripts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      service_price_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          origin: string
          price: number
          price_type: string
          service_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          origin: string
          price: number
          price_type: string
          service_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          origin?: string
          price?: number
          price_type?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_price_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_price_history_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          archived_at: string | null
          billing_recurrence: string
          category: string | null
          checklist_items: Json | null
          contract_template_id: string | null
          created_at: string
          current_practiced_price: number
          default_scope: Json | null
          description: string | null
          estimated_hours: number
          id: string
          is_active: boolean
          minimum_price: number
          name: string
          order_index: number
          price_origin: string
          recommended_price: number
          service_type: string
          standard_direct_cost: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          billing_recurrence?: string
          category?: string | null
          checklist_items?: Json | null
          contract_template_id?: string | null
          created_at?: string
          current_practiced_price?: number
          default_scope?: Json | null
          description?: string | null
          estimated_hours?: number
          id?: string
          is_active?: boolean
          minimum_price?: number
          name: string
          order_index?: number
          price_origin?: string
          recommended_price?: number
          service_type?: string
          standard_direct_cost?: number
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          billing_recurrence?: string
          category?: string | null
          checklist_items?: Json | null
          contract_template_id?: string | null
          created_at?: string
          current_practiced_price?: number
          default_scope?: Json | null
          description?: string | null
          estimated_hours?: number
          id?: string
          is_active?: boolean
          minimum_price?: number
          name?: string
          order_index?: number
          price_origin?: string
          recommended_price?: number
          service_type?: string
          standard_direct_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_contract_template_id_fkey"
            columns: ["contract_template_id"]
            isOneToOne: false
            referencedRelation: "contract_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      strategic_action_calendars: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          strategic_node_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          strategic_node_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          strategic_node_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategic_action_calendars_strategic_node_id_fkey"
            columns: ["strategic_node_id"]
            isOneToOne: false
            referencedRelation: "strategic_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      strategic_action_job_conflict_audit: {
        Row: {
          created_at: string
          id: string
          kept_execution_id: string | null
          project_id: string | null
          reason: string
          released_execution_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kept_execution_id?: string | null
          project_id?: string | null
          reason: string
          released_execution_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kept_execution_id?: string | null
          project_id?: string | null
          reason?: string
          released_execution_id?: string
        }
        Relationships: []
      }
      strategic_action_jobs: {
        Row: {
          calendar_id: string
          created_at: string
          id: string
          job_id: string | null
          planning_month: string
          project_id: string | null
          strategic_node_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calendar_id: string
          created_at?: string
          id?: string
          job_id?: string | null
          planning_month: string
          project_id?: string | null
          strategic_node_id: string
          updated_at?: string
        }
        Update: {
          calendar_id?: string
          created_at?: string
          id?: string
          job_id?: string | null
          planning_month?: string
          project_id?: string | null
          strategic_node_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategic_action_jobs_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "strategic_action_calendars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategic_action_jobs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategic_action_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategic_action_jobs_strategic_node_id_fkey"
            columns: ["strategic_node_id"]
            isOneToOne: false
            referencedRelation: "strategic_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      strategic_edges: {
        Row: {
          created_at: string
          id: string
          label: string | null
          plan_id: string
          relation: string
          source_node_id: string
          target_node_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string | null
          plan_id: string
          relation?: string
          source_node_id: string
          target_node_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string | null
          plan_id?: string
          relation?: string
          source_node_id?: string
          target_node_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategic_edges_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "strategic_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategic_edges_source_node_id_fkey"
            columns: ["source_node_id"]
            isOneToOne: false
            referencedRelation: "strategic_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategic_edges_target_node_id_fkey"
            columns: ["target_node_id"]
            isOneToOne: false
            referencedRelation: "strategic_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      strategic_nodes: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          linked_job_id: string | null
          linked_project_id: string | null
          metadata: NonNullable<Json>
          plan_id: string
          position_x: number
          position_y: number
          sort_order: number
          status: string
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          linked_job_id?: string | null
          linked_project_id?: string | null
          metadata?: NonNullable<Json>
          plan_id: string
          position_x?: number
          position_y?: number
          sort_order?: number
          status?: string
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          linked_job_id?: string | null
          linked_project_id?: string | null
          metadata?: NonNullable<Json>
          plan_id?: string
          position_x?: number
          position_y?: number
          sort_order?: number
          status?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategic_nodes_linked_job_id_fkey"
            columns: ["linked_job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategic_nodes_linked_project_id_fkey"
            columns: ["linked_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strategic_nodes_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "strategic_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      strategic_plans: {
        Row: {
          client_id: string
          created_at: string
          cycle_end: string | null
          cycle_start: string | null
          id: string
          main_goal: string
          owner_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          cycle_end?: string | null
          cycle_start?: string | null
          id?: string
          main_goal?: string
          owner_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          cycle_end?: string | null
          cycle_start?: string | null
          id?: string
          main_goal?: string
          owner_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategic_plans_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          created_at: string
          document: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          owner_id: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      system_errors_log: {
        Row: {
          column_name: string | null
          created_at: string | null
          error_message: string | null
          id: string
          metadata: Json | null
          query_text: string | null
          table_name: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          column_name?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          query_text?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Update: {
          column_name?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          query_text?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      team_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      transaction_categories: {
        Row: {
          created_at: string | null
          icon: string | null
          id: string
          name: string
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          icon?: string | null
          id?: string
          name: string
          type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          icon?: string | null
          id?: string
          name?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          boleto_internal_status: string | null
          boleto_linha_digitavel: string | null
          boleto_pdf_path: string | null
          boleto_pix_copia_cola: string | null
          category: string | null
          category_id: string | null
          client_id: string | null
          conta_id: string | null
          contract_id: string | null
          created_at: string | null
          description: string
          due_date: string
          effective_date: string | null
          extra_demand_id: string | null
          freelancer_id: string | null
          id: string
          is_internal: boolean
          is_recurring: boolean | null
          kind: string | null
          motivo_diferenca: string | null
          nature: string
          nf_status: string | null
          notes: string | null
          number_display: string | null
          observacao_diferenca: string | null
          paid_value: number | null
          payment_date: string | null
          payment_method: string | null
          project_id: string | null
          proposal_id: string | null
          status: string
          supplier_id: string | null
          type: string
          updated_at: string | null
          valor_previsto: number
          valor_real: number | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          boleto_internal_status?: string | null
          boleto_linha_digitavel?: string | null
          boleto_pdf_path?: string | null
          boleto_pix_copia_cola?: string | null
          category?: string | null
          category_id?: string | null
          client_id?: string | null
          conta_id?: string | null
          contract_id?: string | null
          created_at?: string | null
          description: string
          due_date: string
          effective_date?: never
          extra_demand_id?: string | null
          freelancer_id?: string | null
          id?: string
          is_internal?: boolean
          is_recurring?: boolean | null
          kind?: string | null
          motivo_diferenca?: string | null
          nature?: string
          nf_status?: string | null
          notes?: string | null
          number_display?: string | null
          observacao_diferenca?: string | null
          paid_value?: number | null
          payment_date?: string | null
          payment_method?: string | null
          project_id?: string | null
          proposal_id?: string | null
          status: string
          supplier_id?: string | null
          type: string
          updated_at?: string | null
          valor_previsto?: number
          valor_real?: number | null
        }
        Update: {
          amount?: number
          boleto_internal_status?: string | null
          boleto_linha_digitavel?: string | null
          boleto_pdf_path?: string | null
          boleto_pix_copia_cola?: string | null
          category?: string | null
          category_id?: string | null
          client_id?: string | null
          conta_id?: string | null
          contract_id?: string | null
          created_at?: string | null
          description?: string
          due_date?: string
          effective_date?: never
          extra_demand_id?: string | null
          freelancer_id?: string | null
          id?: string
          is_internal?: boolean
          is_recurring?: boolean | null
          kind?: string | null
          motivo_diferenca?: string | null
          nature?: string
          nf_status?: string | null
          notes?: string | null
          number_display?: string | null
          observacao_diferenca?: string | null
          paid_value?: number | null
          payment_date?: string | null
          payment_method?: string | null
          project_id?: string | null
          proposal_id?: string | null
          status?: string
          supplier_id?: string | null
          type?: string
          updated_at?: string | null
          valor_previsto?: number
          valor_real?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categorias_financeiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_extra_demand_id_fkey"
            columns: ["extra_demand_id"]
            isOneToOne: false
            referencedRelation: "extra_demands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_freelancer_id_fkey"
            columns: ["freelancer_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_invites: {
        Row: {
          created_at: string | null
          email: string
          expires_at: string | null
          full_name: string
          id: string
          inviter_id: string | null
          role_id: string | null
          status: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          expires_at?: string | null
          full_name: string
          id?: string
          inviter_id?: string | null
          role_id?: string | null
          status?: string | null
          token?: string
        }
        Update: {
          created_at?: string | null
          email?: string
          expires_at?: string | null
          full_name?: string
          id?: string
          inviter_id?: string | null
          role_id?: string | null
          status?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_invites_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      lead_sources_public: {
        Row: {
          gtag_id: string | null
          id: string | null
          is_active: boolean | null
          landing_accent_color: string | null
          landing_benefits: Json | null
          landing_bg_color: string | null
          landing_cta_label: string | null
          landing_description: string | null
          landing_form_fields: Json | null
          landing_headline: string | null
          landing_hero_image_url: string | null
          landing_logo_url: string | null
          landing_redirect_url: string | null
          landing_subheadline: string | null
          landing_success_message: string | null
          landing_testimonials: Json | null
          name: string | null
          pixel_meta_id: string | null
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          gtag_id?: string | null
          id?: string | null
          is_active?: boolean | null
          landing_accent_color?: string | null
          landing_benefits?: Json | null
          landing_bg_color?: string | null
          landing_cta_label?: string | null
          landing_description?: string | null
          landing_form_fields?: Json | null
          landing_headline?: string | null
          landing_hero_image_url?: string | null
          landing_logo_url?: string | null
          landing_redirect_url?: string | null
          landing_subheadline?: string | null
          landing_success_message?: string | null
          landing_testimonials?: Json | null
          name?: string | null
          pixel_meta_id?: string | null
          slug?: string | null
        }
        Update: {
          gtag_id?: string | null
          id?: string | null
          is_active?: boolean | null
          landing_accent_color?: string | null
          landing_benefits?: Json | null
          landing_bg_color?: string | null
          landing_cta_label?: string | null
          landing_description?: string | null
          landing_form_fields?: Json | null
          landing_headline?: string | null
          landing_hero_image_url?: string | null
          landing_logo_url?: string | null
          landing_redirect_url?: string | null
          landing_subheadline?: string | null
          landing_success_message?: string | null
          landing_testimonials?: Json | null
          name?: string | null
          pixel_meta_id?: string | null
          slug?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      account_balance: { Args: { _account_id: string }; Returns: number }
      approve_dme_batch: {
        Args: { p_signature: string; p_token: string }
        Returns: string
      }
      check_upcoming_deadlines: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      ensure_strategic_monthly_campaign:
        | {
            Args: {
              p_calendar_id: string
              p_name: string
              p_planning_month: string
              p_strategic_node_id: string
            }
            Returns: {
              execution_id: string
              project_id: string
              project_name: string
            }[]
          }
        | {
            Args: {
              p_name?: string
              p_planning_month: string
              p_strategic_node_id: string
            }
            Returns: {
              execution_id: string
              project_id: string
              project_name: string
            }[]
          }
      fn_record_timeline_event: {
        Args: {
          p_client_id: string
          p_description?: string
          p_lead_id: string
          p_metadata?: Json
          p_title: string
          p_type: string
        }
        Returns: string
      }
      fn_upsert_lead_from_source: {
        Args: {
          p_company?: string
          p_email: string
          p_ip?: string
          p_landing_url?: string
          p_message?: string
          p_name: string
          p_phone: string
          p_raw_payload?: Json
          p_referrer?: string
          p_source_id: string
          p_user_agent?: string
          p_utm?: Json
        }
        Returns: Json
      }
      force_generate_contract_transactions: {
        Args: { p_contract_id: string }
        Returns: undefined
      }
      format_proposal_number: { Args: { n: number }; Returns: string }
      has_module_permission: {
        Args: { _action: string; _module: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_lead_active: { Args: { _lead_id: string }; Returns: boolean }
      is_team_member: { Args: { _user_id: string }; Returns: boolean }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      project_progress: { Args: { _project_id: string }; Returns: number }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      reject_dme_batch: {
        Args: { p_reason: string; p_token: string }
        Returns: undefined
      }
      unconsolidate_dme_batch: {
        Args: { p_batch_id: string; p_restore_individual_transactions: boolean }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "ceo" | "gestor" | "operador" | "cliente"
      editorial_content_type: "reels" | "static" | "carousel"
      editorial_post_status: "planned" | "in_production" | "review" | "approved"
      editorial_social_network:
        | "instagram"
        | "youtube"
        | "tiktok"
        | "linkedin"
        | "facebook"
        | "other"
      project_type: "automatic" | "special"
      script_content_type:
        | "reels"
        | "youtube"
        | "story"
        | "live"
        | "event"
        | "institutional"
        | "other"
      script_platform:
        | "instagram"
        | "youtube"
        | "tiktok"
        | "linkedin"
        | "facebook"
        | "other"
      script_status: "draft" | "review" | "approved"
      script_video_format: "vertical" | "horizontal" | "square"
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
      app_role: ["admin", "ceo", "gestor", "operador", "cliente"],
      editorial_content_type: ["reels", "static", "carousel"],
      editorial_post_status: ["planned", "in_production", "review", "approved"],
      editorial_social_network: [
        "instagram",
        "youtube",
        "tiktok",
        "linkedin",
        "facebook",
        "other",
      ],
      project_type: ["automatic", "special"],
      script_content_type: [
        "reels",
        "youtube",
        "story",
        "live",
        "event",
        "institutional",
        "other",
      ],
      script_platform: [
        "instagram",
        "youtube",
        "tiktok",
        "linkedin",
        "facebook",
        "other",
      ],
      script_status: ["draft", "review", "approved"],
      script_video_format: ["vertical", "horizontal", "square"],
    },
  },
} as const
