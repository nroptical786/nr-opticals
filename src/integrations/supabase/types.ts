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
          auth_user_id: string | null
          city: string | null
          created_at: string
          email: string
          id: string
          name: string
          notes: string | null
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          address?: string | null
          auth_user_id?: string | null
          city?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          notes?: string | null
          phone: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          auth_user_id?: string | null
          city?: string | null
          created_at?: string
          email?: string
          id?: string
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
          email: string | null
          hours: string | null
          id: string
          lockout_duration_minutes: number | null
          lockout_threshold: number | null
          map_query: string | null
          membership_price: number
          membership_terms: string | null
          phone: string | null
          razorpay_key_id: string | null
          shop_name: string
          tagline: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          email?: string | null
          hours?: string | null
          id?: string
          lockout_duration_minutes?: number | null
          lockout_threshold?: number | null
          map_query?: string | null
          membership_price?: number
          membership_terms?: string | null
          phone?: string | null
          razorpay_key_id?: string | null
          shop_name?: string
          tagline?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          email?: string | null
          hours?: string | null
          id?: string
          lockout_duration_minutes?: number | null
          lockout_threshold?: number | null
          map_query?: string | null
          membership_price?: number
          membership_terms?: string | null
          phone?: string | null
          razorpay_key_id?: string | null
          shop_name?: string
          tagline?: string | null
          updated_at?: string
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
      subscriptions: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          customer_id: string
          id: string
          next_billing_at: string | null
          plan_id: string | null
          plan_name: string | null
          price_inr: number
          provider_subscription_id: string | null
          started_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          customer_id: string
          id?: string
          next_billing_at?: string | null
          plan_id?: string | null
          plan_name?: string | null
          price_inr?: number
          provider_subscription_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          next_billing_at?: string | null
          plan_id?: string | null
          plan_name?: string | null
          price_inr?: number
          provider_subscription_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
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
      account_is_disabled: { Args: { _user_id: string }; Returns: boolean }
      current_customer_id: { Args: never; Returns: string }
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
