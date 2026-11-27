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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          auth_user_id: string | null
          created_at: string
          customer_id: string | null
          failed_attempts: number
          id: string
          locked_until: string | null
          mobile: string
          must_change_pin: boolean
          name: string
          pin_hash: string | null
          role: Database["public"]["Enums"]["user_role"]
          salt: string | null
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
        }
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          customer_id?: string | null
          failed_attempts?: number
          id: string
          locked_until?: string | null
          mobile: string
          must_change_pin?: boolean
          name: string
          pin_hash?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          salt?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          customer_id?: string | null
          failed_attempts?: number
          id?: string
          locked_until?: string | null
          mobile?: string
          must_change_pin?: boolean
          name?: string
          pin_hash?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          salt?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          created_at: string
          customer_id: string
          id: string
          purpose: string
          staff: string | null
          status: Database["public"]["Enums"]["appointment_status"]
          updated_at: string
        }
        Insert: {
          appointment_date: string
          appointment_time: string
          created_at?: string
          customer_id: string
          id?: string
          purpose?: string
          staff?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          created_at?: string
          customer_id?: string
          id?: string
          purpose?: string
          staff?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor: string
          actor_id: string | null
          actor_role: string | null
          created_at: string
          details: string | null
          id: string
          metadata: Json | null
          target_account_id: string | null
          target_customer_id: string | null
        }
        Insert: {
          action: string
          actor?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          details?: string | null
          id?: string
          metadata?: Json | null
          target_account_id?: string | null
          target_customer_id?: string | null
        }
        Update: {
          action?: string
          actor?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          details?: string | null
          id?: string
          metadata?: Json | null
          target_account_id?: string | null
          target_customer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_target_customer_id_fkey"
            columns: ["target_customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      checkup_requests: {
        Row: {
          created_at: string
          customer_id: string | null
          handled_at: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          preferred_time: string | null
          status: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          handled_at?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
          preferred_time?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          handled_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          preferred_time?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkup_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_activations: {
        Row: {
          activated_at: string | null
          created_at: string
          customer_id: string
          device_info: string | null
          expires_at: string
          id: string
          raw_token_display: string | null
          status: string
          token_hash: string
        }
        Insert: {
          activated_at?: string | null
          created_at?: string
          customer_id: string
          device_info?: string | null
          expires_at: string
          id?: string
          raw_token_display?: string | null
          status?: string
          token_hash: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          customer_id?: string
          device_info?: string | null
          expires_at?: string
          id?: string
          raw_token_display?: string | null
          status?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_activations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_autopay_authorizations: {
        Row: {
          authorized_at: string
          cancelled_at: string | null
          created_at: string
          customer_id: string
          id: string
          last_verified_at: string
          razorpay_mandate_id: string | null
          razorpay_subscription_id: string
          status: string
        }
        Insert: {
          authorized_at?: string
          cancelled_at?: string | null
          created_at?: string
          customer_id: string
          id?: string
          last_verified_at?: string
          razorpay_mandate_id?: string | null
          razorpay_subscription_id: string
          status?: string
        }
        Update: {
          authorized_at?: string
          cancelled_at?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          last_verified_at?: string
          razorpay_mandate_id?: string | null
          razorpay_subscription_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_autopay_authorizations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_consent_events: {
        Row: {
          acceptance_source: string
          action: string
          consent_status: string
          created_at: string
          customer_id: string
          document_content_hash: string
          document_id: string
          document_type: string
          document_version: string
          id: string
          ip_address: string | null
          server_timestamp: string
          session_reference: string | null
          user_agent: string | null
        }
        Insert: {
          acceptance_source?: string
          action: string
          consent_status?: string
          created_at?: string
          customer_id: string
          document_content_hash: string
          document_id: string
          document_type: string
          document_version: string
          id?: string
          ip_address?: string | null
          server_timestamp?: string
          session_reference?: string | null
          user_agent?: string | null
        }
        Update: {
          acceptance_source?: string
          action?: string
          consent_status?: string
          created_at?: string
          customer_id?: string
          document_content_hash?: string
          document_id?: string
          document_type?: string
          document_version?: string
          id?: string
          ip_address?: string | null
          server_timestamp?: string
          session_reference?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_consent_events_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_consent_events_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_marketing_consents: {
        Row: {
          channel: string
          consent_source: string
          consented_at: string | null
          customer_id: string
          id: string
          is_consented: boolean
          updated_at: string
          withdrawn_at: string | null
        }
        Insert: {
          channel: string
          consent_source?: string
          consented_at?: string | null
          customer_id: string
          id?: string
          is_consented?: boolean
          updated_at?: string
          withdrawn_at?: string | null
        }
        Update: {
          channel?: string
          consent_source?: string
          consented_at?: string | null
          customer_id?: string
          id?: string
          is_consented?: boolean
          updated_at?: string
          withdrawn_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_marketing_consents_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_privacy_requests: {
        Row: {
          acknowledged_at: string | null
          assigned_admin: string | null
          created_at: string
          customer_id: string
          description: string
          id: string
          request_type: string
          resolution_details: string | null
          resolved_at: string | null
          status: string
          submitted_at: string
          updated_at: string
        }
        Insert: {
          acknowledged_at?: string | null
          assigned_admin?: string | null
          created_at?: string
          customer_id: string
          description: string
          id?: string
          request_type: string
          resolution_details?: string | null
          resolved_at?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          assigned_admin?: string | null
          created_at?: string
          customer_id?: string
          description?: string
          id?: string
          request_type?: string
          resolution_details?: string | null
          resolved_at?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_privacy_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dynamic_qr_codes: {
        Row: {
          created_at: string | null
          description: string | null
          destination_url: string
          id: string
          is_enabled: boolean | null
          last_scanned_at: string | null
          permanent_url: string
          scan_count: number | null
          slug: string
          title: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          destination_url: string
          id: string
          is_enabled?: boolean | null
          last_scanned_at?: string | null
          permanent_url: string
          scan_count?: number | null
          slug: string
          title?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          destination_url?: string
          id?: string
          is_enabled?: boolean | null
          last_scanned_at?: string | null
          permanent_url?: string
          scan_count?: number | null
          slug?: string
          title?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      legal_documents: {
        Row: {
          content: string
          content_hash: string
          created_at: string
          created_by: string
          document_type: string
          effective_date: string
          id: string
          published_at: string
          slug: string
          status: string
          title: string
          updated_at: string
          version: string
        }
        Insert: {
          content: string
          content_hash: string
          created_at?: string
          created_by?: string
          document_type: string
          effective_date?: string
          id: string
          published_at?: string
          slug: string
          status?: string
          title: string
          updated_at?: string
          version?: string
        }
        Update: {
          content?: string
          content_hash?: string
          created_at?: string
          created_by?: string
          document_type?: string
          effective_date?: string
          id?: string
          published_at?: string
          slug?: string
          status?: string
          title?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      membership_card_photos: {
        Row: {
          created_at: string | null
          customer_id: string
          file_size: number | null
          id: string
          mime_type: string | null
          photo_url: string
          storage_path: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          photo_url: string
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          photo_url?: string
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      membership_plans: {
        Row: {
          amount_inr: number
          billing_interval: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          plan_code: string
        }
        Insert: {
          amount_inr?: number
          billing_interval?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          plan_code: string
        }
        Update: {
          amount_inr?: number
          billing_interval?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          plan_code?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          customer_id: string | null
          id: string
          is_read: boolean
          message: string
          read_at: string | null
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          id?: string
          is_read?: boolean
          message: string
          read_at?: string | null
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          id?: string
          is_read?: boolean
          message?: string
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          cancellation_reason: string | null
          created_at: string
          customer_id: string
          id: string
          notes: string | null
          service_type: string
          status: string
          updated_at: string
        }
        Insert: {
          appointment_date: string
          appointment_time: string
          cancellation_reason?: string | null
          created_at?: string
          customer_id: string
          id?: string
          notes?: string | null
          service_type?: string
          status?: string
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          cancellation_reason?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          notes?: string | null
          service_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nr_appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_role: string
          change_summary: string | null
          correlation_id: string | null
          created_at: string
          id: string
          ip_address: string | null
          new_state: Json | null
          previous_state: Json | null
          target_id: string | null
          target_table: string
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string
          change_summary?: string | null
          correlation_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_state?: Json | null
          previous_state?: Json | null
          target_id?: string | null
          target_table: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string
          change_summary?: string | null
          correlation_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_state?: Json | null
          previous_state?: Json | null
          target_id?: string | null
          target_table?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      nr_business_settings: {
        Row: {
          description: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          description?: string | null
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      nr_grievances: {
        Row: {
          category: string
          created_at: string
          customer_id: string
          description: string
          id: string
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          subject: string
          ticket_number: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          customer_id: string
          description: string
          id?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          subject: string
          ticket_number: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          customer_id?: string
          description?: string
          id?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          subject?: string
          ticket_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nr_grievances_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_legal_consents: {
        Row: {
          accepted: boolean
          accepted_at_ist: string
          consent_type: string
          created_at: string
          customer_id: string
          id: string
          ip_address: string | null
          policy_slug: string
          policy_version: string
          timestamp_utc: string
          user_agent: string | null
          withdrawal_at: string | null
          withdrawal_reason: string | null
        }
        Insert: {
          accepted?: boolean
          accepted_at_ist: string
          consent_type: string
          created_at?: string
          customer_id: string
          id?: string
          ip_address?: string | null
          policy_slug: string
          policy_version: string
          timestamp_utc?: string
          user_agent?: string | null
          withdrawal_at?: string | null
          withdrawal_reason?: string | null
        }
        Update: {
          accepted?: boolean
          accepted_at_ist?: string
          consent_type?: string
          created_at?: string
          customer_id?: string
          id?: string
          ip_address?: string | null
          policy_slug?: string
          policy_version?: string
          timestamp_utc?: string
          user_agent?: string | null
          withdrawal_at?: string | null
          withdrawal_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nr_legal_consents_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_membership_plans: {
        Row: {
          benefits: Json
          billing_interval: string
          created_at: string
          description: string
          effective_date: string
          id: string
          is_active: boolean
          name: string
          plan_code: string
          price_inr: number
          razorpay_plan_id: string | null
          updated_at: string
        }
        Insert: {
          benefits?: Json
          billing_interval?: string
          created_at?: string
          description?: string
          effective_date?: string
          id?: string
          is_active?: boolean
          name?: string
          plan_code?: string
          price_inr?: number
          razorpay_plan_id?: string | null
          updated_at?: string
        }
        Update: {
          benefits?: Json
          billing_interval?: string
          created_at?: string
          description?: string
          effective_date?: string
          id?: string
          is_active?: boolean
          name?: string
          plan_code?: string
          price_inr?: number
          razorpay_plan_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      nr_notifications: {
        Row: {
          action_url: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          action_url?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nr_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_offers: {
        Row: {
          code: string
          created_at: string
          description: string
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean
          is_member_only: boolean
          title: string
          valid_from: string
          valid_until: string
        }
        Insert: {
          code: string
          created_at?: string
          description: string
          discount_type: string
          discount_value?: number
          id?: string
          is_active?: boolean
          is_member_only?: boolean
          title: string
          valid_from?: string
          valid_until: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          is_member_only?: boolean
          title?: string
          valid_from?: string
          valid_until?: string
        }
        Relationships: []
      }
      nr_orders: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string
          id: string
          invoice_url: string | null
          items: Json
          notes: string | null
          order_number: string
          order_status: string
          payment_status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id: string
          id?: string
          invoice_url?: string | null
          items?: Json
          notes?: string | null
          order_number: string
          order_status?: string
          payment_status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string
          id?: string
          invoice_url?: string | null
          items?: Json
          notes?: string | null
          order_number?: string
          order_status?: string
          payment_status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nr_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_payments: {
        Row: {
          amount_inr: number
          billing_cycle_end: string | null
          billing_cycle_start: string | null
          created_at: string
          currency: string
          customer_id: string
          error_code: string | null
          error_description: string | null
          id: string
          metadata: Json | null
          payment_method: string | null
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          razorpay_signature: string | null
          receipt_number: string
          status: string
          subscription_id: string | null
        }
        Insert: {
          amount_inr?: number
          billing_cycle_end?: string | null
          billing_cycle_start?: string | null
          created_at?: string
          currency?: string
          customer_id: string
          error_code?: string | null
          error_description?: string | null
          id?: string
          metadata?: Json | null
          payment_method?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_signature?: string | null
          receipt_number: string
          status?: string
          subscription_id?: string | null
        }
        Update: {
          amount_inr?: number
          billing_cycle_end?: string | null
          billing_cycle_start?: string | null
          created_at?: string
          currency?: string
          customer_id?: string
          error_code?: string | null
          error_description?: string | null
          id?: string
          metadata?: Json | null
          payment_method?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_signature?: string | null
          receipt_number?: string
          status?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nr_payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nr_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "nr_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_policy_versions: {
        Row: {
          content_markdown: string
          created_at: string
          document_hash: string
          effective_date: string
          id: string
          is_current: boolean
          slug: string
          title: string
          version: string
        }
        Insert: {
          content_markdown: string
          created_at?: string
          document_hash: string
          effective_date?: string
          id?: string
          is_current?: boolean
          slug: string
          title: string
          version: string
        }
        Update: {
          content_markdown?: string
          created_at?: string
          document_hash?: string
          effective_date?: string
          id?: string
          is_current?: boolean
          slug?: string
          title?: string
          version?: string
        }
        Relationships: []
      }
      nr_prescriptions: {
        Row: {
          attachment_url: string | null
          clinical_notes: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          follow_up_recommendation: string | null
          id: string
          left_eye_os: Json
          near_addition_add: string | null
          optometrist_name: string
          prescription_date: string
          pupillary_distance_pd: number | null
          right_eye_od: Json
          updated_at: string
        }
        Insert: {
          attachment_url?: string | null
          clinical_notes?: string | null
          created_at?: string
          created_by?: string | null
          customer_id: string
          follow_up_recommendation?: string | null
          id?: string
          left_eye_os?: Json
          near_addition_add?: string | null
          optometrist_name?: string
          prescription_date?: string
          pupillary_distance_pd?: number | null
          right_eye_od?: Json
          updated_at?: string
        }
        Update: {
          attachment_url?: string | null
          clinical_notes?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string
          follow_up_recommendation?: string | null
          id?: string
          left_eye_os?: Json
          near_addition_add?: string | null
          optometrist_name?: string
          prescription_date?: string
          pupillary_distance_pd?: number | null
          right_eye_od?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nr_prescriptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_products: {
        Row: {
          brand: string
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          min_stock_alert: number
          name: string
          purchase_price: number
          selling_price: number
          sku: string
          stock_quantity: number
          updated_at: string
        }
        Insert: {
          brand: string
          category: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          min_stock_alert?: number
          name: string
          purchase_price?: number
          selling_price?: number
          sku: string
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          brand?: string
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          min_stock_alert?: number
          name?: string
          purchase_price?: number
          selling_price?: number
          sku?: string
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: []
      }
      nr_profiles: {
        Row: {
          address: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          failed_pin_attempts: number
          full_name: string
          id: string
          metadata: Json | null
          mobile_number: string
          pin_hash: string | null
          pin_locked_until: string | null
          pin_salt: string | null
          role: string
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          failed_pin_attempts?: number
          full_name: string
          id: string
          metadata?: Json | null
          mobile_number: string
          pin_hash?: string | null
          pin_locked_until?: string | null
          pin_salt?: string | null
          role?: string
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          failed_pin_attempts?: number
          full_name?: string
          id?: string
          metadata?: Json | null
          mobile_number?: string
          pin_hash?: string | null
          pin_locked_until?: string | null
          pin_salt?: string | null
          role?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      nr_qr_tokens: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_metadata: Json | null
          expires_at: string
          id: string
          is_used: boolean
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_metadata?: Json | null
          expires_at: string
          id?: string
          is_used?: boolean
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_metadata?: Json | null
          expires_at?: string
          id?: string
          is_used?: boolean
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nr_qr_tokens_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_services: {
        Row: {
          created_at: string
          description: string
          duration_minutes: number
          id: string
          is_active: boolean
          is_free_for_members: boolean
          price_inr: number
          title: string
        }
        Insert: {
          created_at?: string
          description: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          is_free_for_members?: boolean
          price_inr?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          is_free_for_members?: boolean
          price_inr?: number
          title?: string
        }
        Relationships: []
      }
      nr_subscriptions: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          customer_id: string
          failure_reason: string | null
          id: string
          last_payment_date: string | null
          metadata: Json | null
          next_billing_at: string | null
          plan_id: string
          razorpay_customer_id: string | null
          razorpay_subscription_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_id: string
          failure_reason?: string | null
          id?: string
          last_payment_date?: string | null
          metadata?: Json | null
          next_billing_at?: string | null
          plan_id: string
          razorpay_customer_id?: string | null
          razorpay_subscription_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_id?: string
          failure_reason?: string | null
          id?: string
          last_payment_date?: string | null
          metadata?: Json | null
          next_billing_at?: string | null
          plan_id?: string
          razorpay_customer_id?: string | null
          razorpay_subscription_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nr_subscriptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nr_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "nr_membership_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_visits: {
        Row: {
          conducted_by: string
          created_at: string
          customer_id: string
          findings: string | null
          id: string
          next_recommended_visit: string | null
          purpose: string
          visit_date: string
        }
        Insert: {
          conducted_by?: string
          created_at?: string
          customer_id: string
          findings?: string | null
          id?: string
          next_recommended_visit?: string | null
          purpose?: string
          visit_date?: string
        }
        Update: {
          conducted_by?: string
          created_at?: string
          customer_id?: string
          findings?: string | null
          id?: string
          next_recommended_visit?: string | null
          purpose?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "nr_visits_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "nr_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nr_webhook_events: {
        Row: {
          created_at: string
          error_message: string | null
          event_id: string
          event_type: string
          id: string
          payload: Json
          processed_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          event_id: string
          event_type: string
          id?: string
          payload: Json
          processed_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_id?: string
          event_type?: string
          id?: string
          payload?: Json
          processed_at?: string | null
          status?: string
        }
        Relationships: []
      }
      offers: {
        Row: {
          created_at: string
          description: string
          discount_percentage: number | null
          id: string
          is_active: boolean
          is_members_only: boolean
          terms: string | null
          title: string
          updated_at: string
          valid_until: string
        }
        Insert: {
          created_at?: string
          description: string
          discount_percentage?: number | null
          id?: string
          is_active?: boolean
          is_members_only?: boolean
          terms?: string | null
          title: string
          updated_at?: string
          valid_until: string
        }
        Update: {
          created_at?: string
          description?: string
          discount_percentage?: number | null
          id?: string
          is_active?: boolean
          is_members_only?: boolean
          terms?: string | null
          title?: string
          updated_at?: string
          valid_until?: string
        }
        Relationships: []
      }
      partner_distributions: {
        Row: {
          created_at: string
          developer_share: number
          doctor_share: number
          gateway_fee: number
          gross_amount: number
          id: string
          net_distributable: number
          notes: string | null
          optical_owner_share: number
          payment_id: string | null
          payout_reference: string | null
          settled_at: string | null
          status: string
          tax_deductions: number
        }
        Insert: {
          created_at?: string
          developer_share?: number
          doctor_share?: number
          gateway_fee?: number
          gross_amount?: number
          id?: string
          net_distributable: number
          notes?: string | null
          optical_owner_share: number
          payment_id?: string | null
          payout_reference?: string | null
          settled_at?: string | null
          status?: string
          tax_deductions?: number
        }
        Update: {
          created_at?: string
          developer_share?: number
          doctor_share?: number
          gateway_fee?: number
          gross_amount?: number
          id?: string
          net_distributable?: number
          notes?: string | null
          optical_owner_share?: number
          payment_id?: string | null
          payout_reference?: string | null
          settled_at?: string | null
          status?: string
          tax_deductions?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_distributions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      partnership_agreement: {
        Row: {
          calculation_order: string
          created_at: string
          developer_name: string
          developer_share_inr: number
          doctor_name: string
          doctor_share_inr: number
          effective_date: string
          id: string
          notes: string | null
          optical_owner_name: string
          status: string
          version: string
        }
        Insert: {
          calculation_order?: string
          created_at?: string
          developer_name?: string
          developer_share_inr?: number
          doctor_name?: string
          doctor_share_inr?: number
          effective_date?: string
          id?: string
          notes?: string | null
          optical_owner_name?: string
          status?: string
          version?: string
        }
        Update: {
          calculation_order?: string
          created_at?: string
          developer_name?: string
          developer_share_inr?: number
          doctor_name?: string
          doctor_share_inr?: number
          effective_date?: string
          id?: string
          notes?: string | null
          optical_owner_name?: string
          status?: string
          version?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_inr: number
          billing_period: string | null
          created_at: string
          customer_id: string
          failure_reason: string | null
          id: string
          method: string | null
          payment_date: string | null
          provider_payment_id: string | null
          purpose: string
          receipt_number: string | null
          reference: string
          status: Database["public"]["Enums"]["payment_status"]
          subscription_id: string | null
          updated_at: string | null
        }
        Insert: {
          amount_inr: number
          billing_period?: string | null
          created_at?: string
          customer_id: string
          failure_reason?: string | null
          id?: string
          method?: string | null
          payment_date?: string | null
          provider_payment_id?: string | null
          purpose?: string
          receipt_number?: string | null
          reference: string
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string | null
        }
        Update: {
          amount_inr?: number
          billing_period?: string | null
          created_at?: string
          customer_id?: string
          failure_reason?: string | null
          id?: string
          method?: string | null
          payment_date?: string | null
          provider_payment_id?: string | null
          purpose?: string
          receipt_number?: string | null
          reference?: string
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          created_at: string
          customer_id: string
          follow_up_date: string | null
          id: string
          left_add: number | null
          left_axis: number | null
          left_cyl: number | null
          left_sph: number | null
          near_add: number | null
          notes: string | null
          od_axis: number
          od_cyl: number
          od_sph: number
          optometrist: string | null
          os_axis: number
          os_cyl: number
          os_sph: number
          pd: number | null
          pd_mm: number
          prescribing_optometrist: string | null
          prescription_date: string
          right_add: number | null
          right_axis: number | null
          right_cyl: number | null
          right_sph: number | null
          visit_id: string | null
        }
        Insert: {
          created_at?: string
          customer_id: string
          follow_up_date?: string | null
          id?: string
          left_add?: number | null
          left_axis?: number | null
          left_cyl?: number | null
          left_sph?: number | null
          near_add?: number | null
          notes?: string | null
          od_axis?: number
          od_cyl?: number
          od_sph?: number
          optometrist?: string | null
          os_axis?: number
          os_cyl?: number
          os_sph?: number
          pd?: number | null
          pd_mm?: number
          prescribing_optometrist?: string | null
          prescription_date?: string
          right_add?: number | null
          right_axis?: number | null
          right_cyl?: number | null
          right_sph?: number | null
          visit_id?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          follow_up_date?: string | null
          id?: string
          left_add?: number | null
          left_axis?: number | null
          left_cyl?: number | null
          left_sph?: number | null
          near_add?: number | null
          notes?: string | null
          od_axis?: number
          od_cyl?: number
          od_sph?: number
          optometrist?: string | null
          os_axis?: number
          os_cyl?: number
          os_sph?: number
          pd?: number | null
          pd_mm?: number
          prescribing_optometrist?: string | null
          prescription_date?: string
          right_add?: number | null
          right_axis?: number | null
          right_cyl?: number | null
          right_sph?: number | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_history: {
        Row: {
          changed_by: string
          changed_by_role: string
          created_at: string
          effective_from: string
          id: string
          new_price: number
          old_price: number
          plan_code: string
          reason: string | null
        }
        Insert: {
          changed_by: string
          changed_by_role?: string
          created_at?: string
          effective_from?: string
          id?: string
          new_price: number
          old_price: number
          plan_code?: string
          reason?: string | null
        }
        Update: {
          changed_by?: string
          changed_by_role?: string
          created_at?: string
          effective_from?: string
          id?: string
          new_price?: number
          old_price?: number
          plan_code?: string
          reason?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          brand: string | null
          category: string
          created_at: string
          description: string | null
          frame_type: string | null
          id: string
          image_url: string | null
          is_active: boolean
          min_stock_alert: number
          model_number: string | null
          name: string
          price: number
          sku: string | null
          stock_quantity: number
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category?: string
          created_at?: string
          description?: string | null
          frame_type?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          min_stock_alert?: number
          model_number?: string | null
          name: string
          price?: number
          sku?: string | null
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string
          created_at?: string
          description?: string | null
          frame_type?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          min_stock_alert?: number
          model_number?: string | null
          name?: string
          price?: number
          sku?: string | null
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          age: number | null
          auth_user_id: string | null
          city: string | null
          created_at: string
          email: string | null
          id: string
          membership_card_url: string | null
          name: string
          notes: string | null
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          address?: string | null
          age?: number | null
          auth_user_id?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          id?: string
          membership_card_url?: string | null
          name: string
          notes?: string | null
          phone: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          age?: number | null
          auth_user_id?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          id?: string
          membership_card_url?: string | null
          name?: string
          notes?: string | null
          phone?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount_inr: number
          created_at: string
          customer_id: string
          id: string
          invoice_id: string | null
          item: string
          payment_id: string | null
          product_id: string | null
          purchase_date: string
        }
        Insert: {
          amount_inr: number
          created_at?: string
          customer_id: string
          id?: string
          invoice_id?: string | null
          item: string
          payment_id?: string | null
          product_id?: string | null
          purchase_date?: string
        }
        Update: {
          amount_inr?: number
          created_at?: string
          customer_id?: string
          id?: string
          invoice_id?: string | null
          item?: string
          payment_id?: string | null
          product_id?: string | null
          purchase_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          category: string
          created_at: string
          description: string
          display_order: number
          id: string
          is_active: boolean
          price: number | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          description: string
          display_order?: number
          id?: string
          is_active?: boolean
          price?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          display_order?: number
          id?: string
          is_active?: boolean
          price?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_settings: {
        Row: {
          address: string | null
          build_by_brand: string | null
          build_by_show: boolean | null
          build_by_text: string | null
          build_by_url: string | null
          closing_time: string | null
          desktop_hero_image: string | null
          email: string | null
          hours: string | null
          id: string
          lockout_duration_minutes: number | null
          lockout_threshold: number | null
          map_query: string | null
          membership_price: number
          membership_terms: string | null
          mobile_hero_image: string | null
          opening_time: string | null
          phone: string | null
          razorpay_key_id: string | null
          shop_name: string
          social_columns: number | null
          social_greeting: string | null
          social_heading: string | null
          social_platforms: Json | null
          social_subtitle: string | null
          tagline: string | null
          updated_at: string
          weekly_holiday: string | null
          whatsapp: string | null
        }
        Insert: {
          address?: string | null
          build_by_brand?: string | null
          build_by_show?: boolean | null
          build_by_text?: string | null
          build_by_url?: string | null
          closing_time?: string | null
          desktop_hero_image?: string | null
          email?: string | null
          hours?: string | null
          id?: string
          lockout_duration_minutes?: number | null
          lockout_threshold?: number | null
          map_query?: string | null
          membership_price?: number
          membership_terms?: string | null
          mobile_hero_image?: string | null
          opening_time?: string | null
          phone?: string | null
          razorpay_key_id?: string | null
          shop_name?: string
          social_columns?: number | null
          social_greeting?: string | null
          social_heading?: string | null
          social_platforms?: Json | null
          social_subtitle?: string | null
          tagline?: string | null
          updated_at?: string
          weekly_holiday?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          build_by_brand?: string | null
          build_by_show?: boolean | null
          build_by_text?: string | null
          build_by_url?: string | null
          closing_time?: string | null
          desktop_hero_image?: string | null
          email?: string | null
          hours?: string | null
          id?: string
          lockout_duration_minutes?: number | null
          lockout_threshold?: number | null
          map_query?: string | null
          membership_price?: number
          membership_terms?: string | null
          mobile_hero_image?: string | null
          opening_time?: string | null
          phone?: string | null
          razorpay_key_id?: string | null
          shop_name?: string
          social_columns?: number | null
          social_greeting?: string | null
          social_heading?: string | null
          social_platforms?: Json | null
          social_subtitle?: string | null
          tagline?: string | null
          updated_at?: string
          weekly_holiday?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      staff: {
        Row: {
          account_id: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          joining_date: string
          name: string
          phone: string
          profile_id: string | null
          role: string
        }
        Insert: {
          account_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          joining_date?: string
          name: string
          phone: string
          profile_id?: string | null
          role?: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          joining_date?: string
          name?: string
          phone?: string
          profile_id?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_cancellation_requests: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          notes: string | null
          provider_subscription_id: string | null
          reason: string | null
          requested_at: string
          status: string
          subscription_id: string | null
          updated_at: string
          upi_app: string | null
          verification_logs: Json | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          notes?: string | null
          provider_subscription_id?: string | null
          reason?: string | null
          requested_at?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
          upi_app?: string | null
          verification_logs?: Json | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          notes?: string | null
          provider_subscription_id?: string | null
          reason?: string | null
          requested_at?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
          upi_app?: string | null
          verification_logs?: Json | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscription_cancellation_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_cancellation_requests_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          activated_at: string | null
          cancellation_confirmed_at: string | null
          cancellation_reason: string | null
          cancellation_requested_at: string | null
          cancellation_source: string | null
          cancelled_at: string | null
          card_photo_url: string | null
          created_at: string
          customer_id: string
          id: string
          last_verification_at: string | null
          mandate_reference: string | null
          mandate_status: string | null
          next_billing_at: string | null
          payment_method: string | null
          plan_id: string | null
          plan_name: string | null
          price_inr: number
          provider_subscription_id: string | null
          started_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
          upi_app: string | null
          verification_notes: string | null
          verification_status: string | null
        }
        Insert: {
          activated_at?: string | null
          cancellation_confirmed_at?: string | null
          cancellation_reason?: string | null
          cancellation_requested_at?: string | null
          cancellation_source?: string | null
          cancelled_at?: string | null
          card_photo_url?: string | null
          created_at?: string
          customer_id: string
          id?: string
          last_verification_at?: string | null
          mandate_reference?: string | null
          mandate_status?: string | null
          next_billing_at?: string | null
          payment_method?: string | null
          plan_id?: string | null
          plan_name?: string | null
          price_inr?: number
          provider_subscription_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          upi_app?: string | null
          verification_notes?: string | null
          verification_status?: string | null
        }
        Update: {
          activated_at?: string | null
          cancellation_confirmed_at?: string | null
          cancellation_reason?: string | null
          cancellation_requested_at?: string | null
          cancellation_source?: string | null
          cancelled_at?: string | null
          card_photo_url?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          last_verification_at?: string | null
          mandate_reference?: string | null
          mandate_status?: string | null
          next_billing_at?: string | null
          payment_method?: string | null
          plan_id?: string | null
          plan_name?: string | null
          price_inr?: number
          provider_subscription_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          upi_app?: string | null
          verification_notes?: string | null
          verification_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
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
      videos: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          title: string
          updated_at: string
          youtube_url: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
          youtube_url: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          youtube_url?: string
        }
        Relationships: []
      }
      visits: {
        Row: {
          created_at: string
          customer_id: string
          follow_up_recommendation: string | null
          id: string
          notes: string
          optometrist: string | null
          staff: string
          summary: string | null
          visit_date: string
          visit_type: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          follow_up_recommendation?: string | null
          id?: string
          notes: string
          optometrist?: string | null
          staff?: string
          summary?: string | null
          visit_date?: string
          visit_type?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          follow_up_recommendation?: string | null
          id?: string
          notes?: string
          optometrist?: string | null
          staff?: string
          summary?: string | null
          visit_date?: string
          visit_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          event_id: string
          event_type: string
          id: string
          payload: Json
          processed: boolean | null
          processed_at: string
          provider: string
          status: string
        }
        Insert: {
          event_id: string
          event_type: string
          id?: string
          payload: Json
          processed?: boolean | null
          processed_at?: string
          provider?: string
          status?: string
        }
        Update: {
          event_id?: string
          event_type?: string
          id?: string
          payload?: Json
          processed?: boolean | null
          processed_at?: string
          provider?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_customer_atomic: {
        Args: {
          p_actor_id?: string
          p_actor_role?: string
          p_address?: string
          p_age?: number
          p_city?: string
          p_id: string
          p_name: string
          p_notes?: string
          p_phone: string
          p_sub_id?: string
          p_sub_price?: number
        }
        Returns: Json
      }
      get_public_shop_settings: {
        Args: never
        Returns: {
          address: string
          build_by_brand: string
          build_by_show: boolean
          build_by_text: string
          build_by_url: string
          closing_time: string
          desktop_hero_image: string
          email: string
          hours: string
          id: string
          map_query: string
          membership_price: number
          membership_terms: string
          mobile_hero_image: string
          opening_time: string
          phone: string
          razorpay_key_id: string
          shop_name: string
          social_columns: number
          social_greeting: string
          social_heading: string
          social_platforms: Json
          social_subtitle: string
          tagline: string
          updated_at: string
          weekly_holiday: string
          whatsapp: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      is_master_admin: { Args: never; Returns: boolean }
      is_staff: { Args: never; Returns: boolean }
      is_supervisor: { Args: never; Returns: boolean }
      nr_current_user_role: { Args: never; Returns: string }
      nr_is_admin: { Args: never; Returns: boolean }
      nr_is_master_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      account_status: "active" | "disabled" | "locked"
      app_role: "customer" | "staff" | "supervisor" | "admin" | "master_admin"
      appointment_status: "scheduled" | "completed" | "cancelled"
      payment_status: "paid" | "failed" | "pending" | "refunded"
      subscription_status:
        | "pending_auth"
        | "active"
        | "past_due"
        | "cancelled"
        | "expired"
        | "failed"
        | "cancellation_pending"
        | "mandate_cancelled"
        | "paused"
        | "payment_failed"
        | "halted"
      user_role:
        | "guest"
        | "customer"
        | "staff"
        | "supervisor"
        | "admin"
        | "master_admin"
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
      account_status: ["active", "disabled", "locked"],
      app_role: ["customer", "staff", "supervisor", "admin", "master_admin"],
      appointment_status: ["scheduled", "completed", "cancelled"],
      payment_status: ["paid", "failed", "pending", "refunded"],
      subscription_status: [
        "pending_auth",
        "active",
        "past_due",
        "cancelled",
        "expired",
        "failed",
        "cancellation_pending",
        "mandate_cancelled",
        "paused",
        "payment_failed",
        "halted",
      ],
      user_role: [
        "guest",
        "customer",
        "staff",
        "supervisor",
        "admin",
        "master_admin",
      ],
    },
  },
} as const
