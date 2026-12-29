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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      ai_provider_configs: {
        Row: {
          active: boolean
          created_at: string
          id: string
          model_name: string
          monthly_token_limit: number
          provider: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          model_name: string
          monthly_token_limit?: number
          provider: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          model_name?: string
          monthly_token_limit?: number
          provider?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_provider_configs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_logs: {
        Row: {
          action_type: string
          approved_by_human: boolean
          consent_confirmed: boolean
          created_at: string
          id: string
          organization_id: string
          provider: string
          status: string
          tokens_used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          approved_by_human?: boolean
          consent_confirmed?: boolean
          created_at?: string
          id?: string
          organization_id: string
          provider: string
          status: string
          tokens_used?: number
          user_id: string
        }
        Update: {
          action_type?: string
          approved_by_human?: boolean
          consent_confirmed?: boolean
          created_at?: string
          id?: string
          organization_id?: string
          provider?: string
          status?: string
          tokens_used?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string
          id: string
          metadata: NonNullable<Json>
          occurred_at: string
          organization_id: string | null
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          id?: string
          metadata?: NonNullable<Json>
          occurred_at?: string
          organization_id?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          id?: string
          metadata?: NonNullable<Json>
          occurred_at?: string
          organization_id?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_jobs: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          last_error: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          payload: NonNullable<Json>
          rule_id: string | null
          status: string
          trigger_event: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key: string
          last_error?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id: string
          payload?: NonNullable<Json>
          rule_id?: string | null
          status?: string
          trigger_event: string
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string
          last_error?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id?: string
          payload?: NonNullable<Json>
          rule_id?: string | null
          status?: string
          trigger_event?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_jobs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_rules: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          event_id: string | null
          id: string
          last_triggered_at: string | null
          name: string
          organization_id: string
          threshold_value: number
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by: string
          event_id?: string | null
          id?: string
          last_triggered_at?: string | null
          name: string
          organization_id: string
          threshold_value?: number
          trigger_type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          event_id?: string | null
          id?: string
          last_triggered_at?: string | null
          name?: string
          organization_id?: string
          threshold_value?: number
          trigger_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_rules_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_records: {
        Row: {
          amount_cents: number
          created_at: string
          due_date: string
          external_invoice_id: string | null
          id: string
          organization_id: string
          paid_at: string | null
          plan_id: string
          provider: string
          status: string
          subscription_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          due_date?: string
          external_invoice_id?: string | null
          id?: string
          organization_id: string
          paid_at?: string | null
          plan_id: string
          provider?: string
          status?: string
          subscription_id: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          due_date?: string
          external_invoice_id?: string | null
          id?: string
          organization_id?: string
          paid_at?: string | null
          plan_id?: string
          provider?: string
          status?: string
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_records_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_records_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_records_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_items: {
        Row: {
          actual_cost_cents: number
          budget_id: string
          category: string
          created_at: string
          description: string
          id: string
          notes: string | null
          organization_id: string
          quantity: number
          unit_cost_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_cost_cents?: number
          budget_id: string
          category: string
          created_at?: string
          description: string
          id?: string
          notes?: string | null
          organization_id: string
          quantity?: number
          unit_cost_cents?: number
          updated_at?: string
        }
        Update: {
          actual_cost_cents?: number
          budget_id?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          notes?: string | null
          organization_id?: string
          quantity?: number
          unit_cost_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_items_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      budgets: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string
          event_id: string
          id: string
          notes: string | null
          organization_id: string
          status: string
          tax_rate_bps: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by: string
          event_id: string
          id?: string
          notes?: string | null
          organization_id: string
          status?: string
          tax_rate_bps?: number
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string
          event_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          status?: string
          tax_rate_bps?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budgets_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budgets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budgets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budgets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_devices: {
        Row: {
          active: boolean
          created_at: string
          device_label: string
          event_id: string
          id: string
          last_synced_at: string | null
          operator_id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          device_label: string
          event_id: string
          id?: string
          last_synced_at?: string | null
          operator_id: string
          organization_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          device_label?: string
          event_id?: string
          id?: string
          last_synced_at?: string | null
          operator_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_devices_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_devices_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_devices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_sync_logs: {
        Row: {
          accepted_count: number
          device_id: string | null
          duplicate_count: number
          event_id: string
          id: string
          invalid_count: number
          operator_id: string
          organization_id: string
          synced_at: string
          total_submitted: number
        }
        ComputedFields: never
        Insert: {
          accepted_count?: number
          device_id?: string | null
          duplicate_count?: number
          event_id: string
          id?: string
          invalid_count?: number
          operator_id: string
          organization_id: string
          synced_at?: string
          total_submitted?: number
        }
        Update: {
          accepted_count?: number
          device_id?: string | null
          duplicate_count?: number
          event_id?: string
          id?: string
          invalid_count?: number
          operator_id?: string
          organization_id?: string
          synced_at?: string
          total_submitted?: number
        }
        Relationships: [
          {
            foreignKeyName: "checkin_sync_logs_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "checkin_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_sync_logs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_sync_logs_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_sync_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      checkins: {
        Row: {
          checked_in_at: string
          device_label: string
          event_id: string
          id: string
          operator_id: string
          organization_id: string
          result: string
          ticket_id: string | null
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string
          device_label?: string
          event_id: string
          id?: string
          operator_id: string
          organization_id: string
          result: string
          ticket_id?: string | null
        }
        Update: {
          checked_in_at?: string
          device_label?: string
          event_id?: string
          id?: string
          operator_id?: string
          organization_id?: string
          result?: string
          ticket_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "checkins_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkins_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkins_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkins_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_preferences: {
        Row: {
          channel: string
          contact_identifier: string
          id: string
          opted_in: boolean
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          contact_identifier: string
          id?: string
          opted_in?: boolean
          organization_id: string
          updated_at?: string
        }
        Update: {
          channel?: string
          contact_identifier?: string
          id?: string
          opted_in?: boolean
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_preferences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          created_by: string
          discount_type: string
          discount_value: number
          event_id: string
          expires_at: string | null
          id: string
          max_uses: number | null
          organization_id: string
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          created_by: string
          discount_type: string
          discount_value: number
          event_id: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          organization_id: string
          updated_at?: string
          used_count?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          created_by?: string
          discount_type?: string
          discount_value?: number
          event_id?: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          organization_id?: string
          updated_at?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "coupons_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupons_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupons_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_activities: {
        Row: {
          activity_type: string
          completed_at: string | null
          created_at: string
          created_by: string
          id: string
          lead_id: string
          scheduled_at: string | null
          summary: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          completed_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          lead_id: string
          scheduled_at?: string | null
          summary: string
        }
        Update: {
          activity_type?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          lead_id?: string
          scheduled_at?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_activities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_leads: {
        Row: {
          company: string | null
          consent_at: string
          email: string
          estimated_participants: number | null
          event_type: string | null
          id: string
          name: string
          need: string
          phone: string | null
          privacy_notice_version: string
          source: string
          status: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          consent_at?: string
          email: string
          estimated_participants?: number | null
          event_type?: string | null
          id?: string
          name: string
          need: string
          phone?: string | null
          privacy_notice_version: string
          source?: string
          status?: string
          submitted_at?: string
        }
        Update: {
          company?: string | null
          consent_at?: string
          email?: string
          estimated_participants?: number | null
          event_type?: string | null
          id?: string
          name?: string
          need?: string
          phone?: string | null
          privacy_notice_version?: string
          source?: string
          status?: string
          submitted_at?: string
        }
        Relationships: []
      }
      crm_proposals: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string
          id: string
          lead_id: string
          notes: string | null
          status: string
          title: string
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by: string
          id?: string
          lead_id: string
          notes?: string | null
          status?: string
          title: string
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string
          id?: string
          lead_id?: string
          notes?: string | null
          status?: string
          title?: string
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_proposals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_proposals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      event_categories: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      event_documents: {
        Row: {
          category: string
          created_at: string
          event_id: string
          id: string
          mime_type: string | null
          organization_id: string
          size_bytes: number | null
          storage_path: string
          title: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          event_id: string
          id?: string
          mime_type?: string | null
          organization_id: string
          size_bytes?: number | null
          storage_path: string
          title: string
          uploaded_by: string
        }
        Update: {
          category?: string
          created_at?: string
          event_id?: string
          id?: string
          mime_type?: string | null
          organization_id?: string
          size_bytes?: number | null
          storage_path?: string
          title?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_documents_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_locations: {
        Row: {
          address_line: string | null
          city: string | null
          country: string
          created_at: string
          event_id: string
          id: string
          is_online: boolean
          name: string
          online_url: string | null
          organization_id: string
          postal_code: string | null
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line?: string | null
          city?: string | null
          country?: string
          created_at?: string
          event_id: string
          id?: string
          is_online?: boolean
          name: string
          online_url?: string | null
          organization_id: string
          postal_code?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          address_line?: string | null
          city?: string | null
          country?: string
          created_at?: string
          event_id?: string
          id?: string
          is_online?: boolean
          name?: string
          online_url?: string | null
          organization_id?: string
          postal_code?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_locations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_locations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_schedules: {
        Row: {
          created_at: string
          description: string | null
          ends_at: string | null
          event_id: string
          id: string
          location_name: string | null
          organization_id: string
          sort_order: number
          speaker_or_owner: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          ends_at?: string | null
          event_id: string
          id?: string
          location_name?: string | null
          organization_id: string
          sort_order?: number
          speaker_or_owner?: string | null
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          ends_at?: string | null
          event_id?: string
          id?: string
          location_name?: string | null
          organization_id?: string
          sort_order?: number
          speaker_or_owner?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_schedules_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_schedules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_supplier_engagements: {
        Row: {
          contracted_amount_cents: number | null
          created_at: string
          created_by: string
          event_id: string
          id: string
          notes: string | null
          organization_id: string
          quoted_amount_cents: number | null
          service_description: string
          status: string
          supplier_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contracted_amount_cents?: number | null
          created_at?: string
          created_by: string
          event_id: string
          id?: string
          notes?: string | null
          organization_id: string
          quoted_amount_cents?: number | null
          service_description: string
          status?: string
          supplier_id: string
          updated_at?: string
        }
        Update: {
          contracted_amount_cents?: number | null
          created_at?: string
          created_by?: string
          event_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          quoted_amount_cents?: number | null
          service_description?: string
          status?: string
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_supplier_engagements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_supplier_engagements_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_supplier_engagements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_supplier_engagements_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      event_tasks: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          description: string | null
          due_at: string | null
          event_id: string
          id: string
          organization_id: string
          priority: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          due_at?: string | null
          event_id: string
          id?: string
          organization_id: string
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_at?: string | null
          event_id?: string
          id?: string
          organization_id?: string
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          banner_url: string | null
          capacity: number | null
          category_id: string | null
          created_at: string
          created_by: string
          description: string | null
          ends_at: string | null
          featured: boolean
          featured_order: number
          featured_tagline: string | null
          id: string
          organization_id: string
          slug: string
          starts_at: string | null
          status: string
          timezone: string
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          capacity?: number | null
          category_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          ends_at?: string | null
          featured?: boolean
          featured_order?: number
          featured_tagline?: string | null
          id?: string
          organization_id: string
          slug: string
          starts_at?: string | null
          status?: string
          timezone?: string
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          banner_url?: string | null
          capacity?: number | null
          category_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          ends_at?: string | null
          featured?: boolean
          featured_order?: number
          featured_tagline?: string | null
          id?: string
          organization_id?: string
          slug?: string
          starts_at?: string | null
          status?: string
          timezone?: string
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "event_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_accounts: {
        Row: {
          account_type: string
          active: boolean
          created_at: string
          currency: string
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          account_type?: string
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_accounts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transactions: {
        Row: {
          account_id: string
          amount_cents: number
          budget_item_id: string | null
          category: string
          cost_center: string | null
          created_at: string
          created_by: string
          description: string
          direction: string
          due_date: string
          event_id: string | null
          id: string
          organization_id: string
          revenue_bucket: string
          settled_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount_cents: number
          budget_item_id?: string | null
          category: string
          cost_center?: string | null
          created_at?: string
          created_by: string
          description: string
          direction: string
          due_date?: string
          event_id?: string | null
          id?: string
          organization_id: string
          revenue_bucket: string
          settled_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          amount_cents?: number
          budget_item_id?: string | null
          category?: string
          cost_center?: string | null
          created_at?: string
          created_by?: string
          description?: string
          direction?: string
          due_date?: string
          event_id?: string | null
          id?: string
          organization_id?: string
          revenue_bucket?: string
          settled_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_budget_item_id_fkey"
            columns: ["budget_item_id"]
            isOneToOne: false
            referencedRelation: "budget_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_roles: {
        Row: {
          invitation_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          invitation_id: string
          role_id: string
        }
        Update: {
          invitation_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_roles_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organization_id: string
          status: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by: string
          organization_id: string
          status?: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organization_id?: string
          status?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_categories: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      marketplace_listings: {
        Row: {
          base_price_cents: number | null
          category_id: string | null
          commission_rate_bps: number
          created_at: string
          created_by: string
          description: string
          id: string
          organization_id: string
          pricing_mode: string
          published: boolean
          service_region: string | null
          supplier_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_price_cents?: number | null
          category_id?: string | null
          commission_rate_bps?: number
          created_at?: string
          created_by: string
          description: string
          id?: string
          organization_id: string
          pricing_mode?: string
          published?: boolean
          service_region?: string | null
          supplier_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          base_price_cents?: number | null
          category_id?: string | null
          commission_rate_bps?: number
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          organization_id?: string
          pricing_mode?: string
          published?: boolean
          service_region?: string | null
          supplier_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_listings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "marketplace_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_listings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_listings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_listings_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_orders: {
        Row: {
          buyer_organization_id: string
          commission_amount_cents: number
          commission_rate_bps: number
          created_at: string
          created_by: string
          event_id: string | null
          id: string
          listing_id: string
          proposed_amount_cents: number | null
          request_notes: string
          seller_organization_id: string
          status: string
          terms_accepted: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_organization_id: string
          commission_amount_cents?: number
          commission_rate_bps?: number
          created_at?: string
          created_by: string
          event_id?: string | null
          id?: string
          listing_id: string
          proposed_amount_cents?: number | null
          request_notes: string
          seller_organization_id: string
          status?: string
          terms_accepted?: boolean
          updated_at?: string
        }
        Update: {
          buyer_organization_id?: string
          commission_amount_cents?: number
          commission_rate_bps?: number
          created_at?: string
          created_by?: string
          event_id?: string | null
          id?: string
          listing_id?: string
          proposed_amount_cents?: number | null
          request_notes?: string
          seller_organization_id?: string
          status?: string
          terms_accepted?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_orders_buyer_organization_id_fkey"
            columns: ["buyer_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_orders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_orders_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_orders_seller_organization_id_fkey"
            columns: ["seller_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_reviews: {
        Row: {
          buyer_organization_id: string
          comment: string | null
          created_at: string
          created_by: string
          id: string
          listing_id: string
          order_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          buyer_organization_id: string
          comment?: string | null
          created_at?: string
          created_by: string
          id?: string
          listing_id: string
          order_id: string
          rating: number
        }
        Update: {
          buyer_organization_id?: string
          comment?: string | null
          created_at?: string
          created_by?: string
          id?: string
          listing_id?: string
          order_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_reviews_buyer_organization_id_fkey"
            columns: ["buyer_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_reviews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_reviews_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "marketplace_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      member_roles: {
        Row: {
          created_at: string
          id: string
          member_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          role_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_roles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      omnichannel_dispatches: {
        Row: {
          channel: string
          created_at: string
          created_by: string | null
          error_message: string | null
          event_id: string | null
          id: string
          organization_id: string
          provider_message_id: string | null
          recipient_contact: string
          rendered_preview: string
          status: string
          template_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          event_id?: string | null
          id?: string
          organization_id: string
          provider_message_id?: string | null
          recipient_contact: string
          rendered_preview: string
          status?: string
          template_id?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          event_id?: string | null
          id?: string
          organization_id?: string
          provider_message_id?: string | null
          recipient_contact?: string
          rendered_preview?: string
          status?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "omnichannel_dispatches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "omnichannel_dispatches_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "omnichannel_dispatches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "omnichannel_dispatches_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "omnichannel_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      omnichannel_templates: {
        Row: {
          active: boolean
          body_template: string
          channel: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          subject: string | null
          template_name: string
          trigger_event: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body_template: string
          channel: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          subject?: string | null
          template_name: string
          trigger_event: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          body_template?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          subject?: string | null
          template_name?: string
          trigger_event?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "omnichannel_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "omnichannel_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_branding: {
        Row: {
          accent_color: string
          brand_name: string | null
          created_at: string
          custom_domain: string | null
          domain_verified: boolean
          logo_url: string | null
          organization_id: string
          primary_color: string
          updated_at: string
          updated_by: string | null
          whitelabel_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          brand_name?: string | null
          created_at?: string
          custom_domain?: string | null
          domain_verified?: boolean
          logo_url?: string | null
          organization_id: string
          primary_color?: string
          updated_at?: string
          updated_by?: string | null
          whitelabel_enabled?: boolean
        }
        Update: {
          accent_color?: string
          brand_name?: string | null
          created_at?: string
          custom_domain?: string | null
          domain_verified?: boolean
          logo_url?: string | null
          organization_id?: string
          primary_color?: string
          updated_at?: string
          updated_by?: string | null
          whitelabel_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "organization_branding_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_branding_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          active: boolean
          created_at: string
          id: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          organization_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          slug: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          slug?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          slug?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_gateway_configs: {
        Row: {
          active: boolean
          created_at: string
          default_fee_bps: number
          environment: string
          id: string
          notes: string | null
          provider: string
          split_enabled: boolean
          updated_at: string
          updated_by: string | null
          webhook_endpoint: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          default_fee_bps?: number
          environment?: string
          id?: string
          notes?: string | null
          provider: string
          split_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          webhook_endpoint?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          default_fee_bps?: number
          environment?: string
          id?: string
          notes?: string | null
          provider?: string
          split_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          webhook_endpoint?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_gateway_configs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount_cents: number
          created_at: string
          external_charge_id: string | null
          external_id: string | null
          failure_reason: string | null
          fee_cents: number
          id: string
          idempotency_key: string
          net_amount_cents: number
          order_id: string
          organization_id: string
          paid_at: string | null
          provider: string
          refunded_at: string | null
          refunded_cents: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          external_charge_id?: string | null
          external_id?: string | null
          failure_reason?: string | null
          fee_cents?: number
          id?: string
          idempotency_key: string
          net_amount_cents?: number
          order_id: string
          organization_id: string
          paid_at?: string | null
          provider: string
          refunded_at?: string | null
          refunded_cents?: number
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          external_charge_id?: string | null
          external_id?: string | null
          failure_reason?: string | null
          fee_cents?: number
          id?: string
          idempotency_key?: string
          net_amount_cents?: number
          order_id?: string
          organization_id?: string
          paid_at?: string | null
          provider?: string
          refunded_at?: string | null
          refunded_cents?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "ticket_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_webhook_events: {
        Row: {
          error_message: string | null
          event_type: string
          external_event_id: string
          id: string
          payload_summary: NonNullable<Json>
          processed_at: string | null
          processing_status: string
          provider: string
          received_at: string
          signature_valid: boolean
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          event_type: string
          external_event_id: string
          id?: string
          payload_summary?: NonNullable<Json>
          processed_at?: string | null
          processing_status?: string
          provider: string
          received_at?: string
          signature_valid?: boolean
        }
        Update: {
          error_message?: string | null
          event_type?: string
          external_event_id?: string
          id?: string
          payload_summary?: NonNullable<Json>
          processed_at?: string | null
          processing_status?: string
          provider?: string
          received_at?: string
          signature_valid?: boolean
        }
        Relationships: []
      }
      permissions: {
        Row: {
          code: string
          created_at: string
          description: string
          domain: string
          id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description: string
          domain: string
          id?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          domain?: string
          id?: string
        }
        Relationships: []
      }
      photo_assets: {
        Row: {
          bib_tag: string | null
          created_at: string
          gallery_id: string
          id: string
          organization_id: string
          price_cents: number
          storage_path: string
          title: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          bib_tag?: string | null
          created_at?: string
          gallery_id: string
          id?: string
          organization_id: string
          price_cents?: number
          storage_path: string
          title: string
          uploaded_by: string
        }
        Update: {
          bib_tag?: string | null
          created_at?: string
          gallery_id?: string
          id?: string
          organization_id?: string
          price_cents?: number
          storage_path?: string
          title?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "photo_assets_gallery_id_fkey"
            columns: ["gallery_id"]
            isOneToOne: false
            referencedRelation: "photo_galleries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_assets_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_galleries: {
        Row: {
          commission_rate_bps: number
          created_at: string
          created_by: string
          description: string | null
          event_id: string
          id: string
          organization_id: string
          published: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_rate_bps?: number
          created_at?: string
          created_by: string
          description?: string | null
          event_id: string
          id?: string
          organization_id: string
          published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          commission_rate_bps?: number
          created_at?: string
          created_by?: string
          description?: string | null
          event_id?: string
          id?: string
          organization_id?: string
          published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "photo_galleries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_galleries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_galleries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_orders: {
        Row: {
          amount_cents: number
          asset_id: string
          buyer_user_id: string
          created_at: string
          id: string
          organization_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          asset_id: string
          buyer_user_id: string
          created_at?: string
          id?: string
          organization_id: string
          status?: string
        }
        Update: {
          amount_cents?: number
          asset_id?: string
          buyer_user_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "photo_orders_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "photo_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_orders_buyer_user_id_fkey"
            columns: ["buyer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          active: boolean
          billing_interval: string
          code: string
          created_at: string
          description: string | null
          features: NonNullable<Json>
          highlighted: boolean
          id: string
          is_custom_price: boolean
          limits: NonNullable<Json>
          name: string
          price_cents: number | null
          sort_order: number
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing_interval?: string
          code: string
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          highlighted?: boolean
          id?: string
          is_custom_price?: boolean
          limits?: NonNullable<Json>
          name: string
          price_cents?: number | null
          sort_order?: number
          tagline?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          billing_interval?: string
          code?: string
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          highlighted?: boolean
          id?: string
          is_custom_price?: boolean
          limits?: NonNullable<Json>
          name?: string
          price_cents?: number | null
          sort_order?: number
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_admins: {
        Row: {
          granted_at: string
          granted_by: string | null
          revoked_at: string | null
          role_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          revoked_at?: string | null
          role_id: string
          status?: string
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          revoked_at?: string | null
          role_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_admins_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_admins_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_admins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      predictive_bi_snapshots: {
        Row: {
          break_even_gap_cents: number
          created_at: string
          event_id: string | null
          forecast_horizon_days: number
          generated_by: string | null
          id: string
          margin_alert_level: string
          organization_id: string
          projected_revenue_cents: number
          projected_tickets: number
          recommendation: string
        }
        ComputedFields: never
        Insert: {
          break_even_gap_cents?: number
          created_at?: string
          event_id?: string | null
          forecast_horizon_days?: number
          generated_by?: string | null
          id?: string
          margin_alert_level?: string
          organization_id: string
          projected_revenue_cents?: number
          projected_tickets?: number
          recommendation: string
        }
        Update: {
          break_even_gap_cents?: number
          created_at?: string
          event_id?: string | null
          forecast_horizon_days?: number
          generated_by?: string | null
          id?: string
          margin_alert_level?: string
          organization_id?: string
          projected_revenue_cents?: number
          projected_tickets?: number
          recommendation?: string
        }
        Relationships: [
          {
            foreignKeyName: "predictive_bi_snapshots_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predictive_bi_snapshots_generated_by_fkey"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predictive_bi_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      privacy_requests: {
        Row: {
          id: string
          internal_notes: string | null
          notes: string | null
          request_type: string
          requested_at: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          internal_notes?: string | null
          notes?: string | null
          request_type: string
          requested_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          id?: string
          internal_notes?: string | null
          notes?: string | null
          request_type?: string
          requested_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "privacy_requests_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "privacy_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      production_projects: {
        Row: {
          created_at: string
          created_by: string
          event_id: string | null
          id: string
          lead_producer_id: string | null
          organization_id: string
          request_id: string | null
          scope_summary: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          event_id?: string | null
          id?: string
          lead_producer_id?: string | null
          organization_id: string
          request_id?: string | null
          scope_summary?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          event_id?: string | null
          id?: string
          lead_producer_id?: string | null
          organization_id?: string
          request_id?: string | null
          scope_summary?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_projects_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_projects_lead_producer_id_fkey"
            columns: ["lead_producer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_projects_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          cancellation_accepted_at: string | null
          company_name: string | null
          cookies_accepted_at: string | null
          created_at: string
          display_name: string
          document_number: string | null
          id: string
          phone: string | null
          preferences: NonNullable<Json>
          privacy_accepted_at: string | null
          privacy_version: string | null
          terms_accepted_at: string | null
          terms_version: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancellation_accepted_at?: string | null
          company_name?: string | null
          cookies_accepted_at?: string | null
          created_at?: string
          display_name?: string
          document_number?: string | null
          id: string
          phone?: string | null
          preferences?: NonNullable<Json>
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Update: {
          cancellation_accepted_at?: string | null
          company_name?: string | null
          cookies_accepted_at?: string | null
          created_at?: string
          display_name?: string
          document_number?: string | null
          id?: string
          phone?: string | null
          preferences?: NonNullable<Json>
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          permission_id: string
          role_id: string
        }
        Update: {
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          created_at: string
          delegable_by_org_manager: boolean
          description: string
          id: string
          scope: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          delegable_by_org_manager?: boolean
          description: string
          id?: string
          scope: string
        }
        Update: {
          code?: string
          created_at?: string
          delegable_by_org_manager?: boolean
          description?: string
          id?: string
          scope?: string
        }
        Relationships: []
      }
      service_catalog: {
        Row: {
          active: boolean
          base_price_cents: number | null
          category: string
          created_at: string
          description: string
          id: string
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          base_price_cents?: number | null
          category: string
          created_at?: string
          description: string
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          base_price_cents?: number | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_requests: {
        Row: {
          assigned_to: string | null
          brief: string
          created_at: string
          created_by: string
          event_id: string | null
          id: string
          organization_id: string
          service_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          brief: string
          created_at?: string
          created_by: string
          event_id?: string | null
          id?: string
          organization_id: string
          service_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          brief?: string
          created_at?: string
          created_by?: string
          event_id?: string | null
          id?: string
          organization_id?: string
          service_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsors: {
        Row: {
          active: boolean
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          created_by: string
          id: string
          name: string
          notes: string | null
          organization_id: string
          segment: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by: string
          id?: string
          name: string
          notes?: string | null
          organization_id: string
          segment?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          notes?: string | null
          organization_id?: string
          segment?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsors_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsorship_contracts: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string
          event_id: string
          id: string
          organization_id: string
          package_name: string
          sponsor_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          created_at?: string
          created_by: string
          event_id: string
          id?: string
          organization_id: string
          package_name: string
          sponsor_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string
          event_id?: string
          id?: string
          organization_id?: string
          package_name?: string
          sponsor_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsorship_contracts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_contracts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_contracts_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsorship_deliverables: {
        Row: {
          contract_id: string
          created_at: string
          due_at: string | null
          id: string
          notes: string | null
          organization_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contract_id: string
          created_at?: string
          due_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          contract_id?: string
          created_at?: string
          due_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsorship_deliverables_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "sponsorship_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_deliverables_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sports_categories: {
        Row: {
          created_at: string
          created_by: string
          distance_km: number | null
          event_id: string
          id: string
          max_age: number | null
          min_age: number | null
          modality: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          distance_km?: number | null
          event_id: string
          id?: string
          max_age?: number | null
          min_age?: number | null
          modality: string
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          distance_km?: number | null
          event_id?: string
          id?: string
          max_age?: number | null
          min_age?: number | null
          modality?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sports_categories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sports_categories_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sports_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sports_registrations: {
        Row: {
          athlete_email: string | null
          athlete_name: string
          bib_number: number | null
          category_id: string
          created_at: string
          created_by: string
          event_id: string
          finish_time_ms: number | null
          id: string
          kit_picked_up_at: string | null
          organization_id: string
          overall_rank: number | null
          team_name: string | null
          tshirt_size: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_email?: string | null
          athlete_name: string
          bib_number?: number | null
          category_id: string
          created_at?: string
          created_by: string
          event_id: string
          finish_time_ms?: number | null
          id?: string
          kit_picked_up_at?: string | null
          organization_id: string
          overall_rank?: number | null
          team_name?: string | null
          tshirt_size?: string | null
          updated_at?: string
        }
        Update: {
          athlete_email?: string | null
          athlete_name?: string
          bib_number?: number | null
          category_id?: string
          created_at?: string
          created_by?: string
          event_id?: string
          finish_time_ms?: number | null
          id?: string
          kit_picked_up_at?: string | null
          organization_id?: string
          overall_rank?: number | null
          team_name?: string | null
          tshirt_size?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sports_registrations_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "sports_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sports_registrations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sports_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sports_registrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          notes: string | null
          organization_id: string
          plan_id: string
          starts_at: string
          status: string
          subscriber_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          plan_id: string
          starts_at?: string
          status?: string
          subscriber_user_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          plan_id?: string
          starts_at?: string
          status?: string
          subscriber_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_subscriber_user_id_fkey"
            columns: ["subscriber_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          active: boolean
          category: string
          created_at: string
          created_by: string
          email: string | null
          id: string
          legal_name: string | null
          name: string
          notes: string | null
          organization_id: string
          phone: string | null
          service_region: string | null
          tax_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          created_by: string
          email?: string | null
          id?: string
          legal_name?: string | null
          name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          service_region?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          created_by?: string
          email?: string | null
          id?: string
          legal_name?: string | null
          name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          service_region?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_orders: {
        Row: {
          buyer_email: string
          buyer_name: string
          buyer_user_id: string
          cancelled_at: string | null
          coupon_id: string | null
          created_at: string
          discount_cents: number
          event_id: string
          id: string
          organization_id: string
          platform_fee_cents: number
          refunded_at: string | null
          reserved_until: string | null
          status: string
          subtotal_cents: number
          total_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_email: string
          buyer_name: string
          buyer_user_id: string
          cancelled_at?: string | null
          coupon_id?: string | null
          created_at?: string
          discount_cents?: number
          event_id: string
          id?: string
          organization_id: string
          platform_fee_cents?: number
          refunded_at?: string | null
          reserved_until?: string | null
          status?: string
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
        }
        Update: {
          buyer_email?: string
          buyer_name?: string
          buyer_user_id?: string
          cancelled_at?: string | null
          coupon_id?: string | null
          created_at?: string
          discount_cents?: number
          event_id?: string
          id?: string
          organization_id?: string
          platform_fee_cents?: number
          refunded_at?: string | null
          reserved_until?: string | null
          status?: string
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_orders_buyer_user_id_fkey"
            columns: ["buyer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_orders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_types: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          currency: string
          description: string | null
          event_id: string
          id: string
          max_per_order: number
          name: string
          organization_id: string
          price_cents: number
          quantity_sold: number
          quantity_total: number
          sales_ends_at: string | null
          sales_starts_at: string | null
          show_remaining_stock: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by: string
          currency?: string
          description?: string | null
          event_id: string
          id?: string
          max_per_order?: number
          name: string
          organization_id: string
          price_cents?: number
          quantity_sold?: number
          quantity_total: number
          sales_ends_at?: string | null
          sales_starts_at?: string | null
          show_remaining_stock?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          currency?: string
          description?: string | null
          event_id?: string
          id?: string
          max_per_order?: number
          name?: string
          organization_id?: string
          price_cents?: number
          quantity_sold?: number
          quantity_total?: number
          sales_ends_at?: string | null
          sales_starts_at?: string | null
          show_remaining_stock?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_types_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_types_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          checked_in_at: string | null
          created_at: string
          event_id: string
          id: string
          order_id: string
          organization_id: string
          participant_email: string | null
          participant_name: string
          qr_token_hash: string
          status: string
          ticket_type_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string | null
          created_at?: string
          event_id: string
          id?: string
          order_id: string
          organization_id: string
          participant_email?: string | null
          participant_name: string
          qr_token_hash: string
          status?: string
          ticket_type_id: string
        }
        Update: {
          checked_in_at?: string | null
          created_at?: string
          event_id?: string
          id?: string
          order_id?: string
          organization_id?: string
          participant_email?: string | null
          participant_name?: string
          qr_token_hash?: string
          status?: string
          ticket_type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "ticket_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_ticket_type_id_fkey"
            columns: ["ticket_type_id"]
            isOneToOne: false
            referencedRelation: "ticket_types"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["organization_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          organization_id: string
          role: Database["public"]["Enums"]["organization_role"]
          user_id: string
        }
        Update: {
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["organization_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { raw_token_hash: string }; Returns: string }
      admin_delete_user_account: {
        Args: { p_target_user_id: string }
        Returns: Json
      }
      bootstrap_first_platform_admin: {
        Args: { target_user_id: string }
        Returns: string
      }
      can_manage_organization: { Args: { org: string }; Returns: boolean }
      check_organization_plan_limit: {
        Args: { p_org_id: string; p_resource: string }
        Returns: Json
      }
      create_invitation: {
        Args: {
          invite_email: string
          org: string
          p_expires_at: string
          p_token_hash: string
          role_codes: string[]
        }
        Returns: string
      }
      create_organization: { Args: { org_name: string }; Returns: string }
      create_ticket_order_and_issue: {
        Args: {
          p_buyer_email: string
          p_buyer_name: string
          p_coupon_code?: string
          p_event_id: string
          p_participant_names: string[]
          p_quantity: number
          p_ticket_type_id: string
        }
        Returns: Json
      }
      current_organization_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_event_checkin_roster: {
        Args: { p_event_id: string; p_organization_id: string }
        Returns: {
          checked_in_at: string
          participant_name: string
          qr_token_hash_hex: string
          status: string
          ticket_id: string
          ticket_type_name: string
        }[]
      }
      has_org_permission: {
        Args: { org: string; perm_code: string }
        Returns: boolean
      }
      has_platform_permission: { Args: { perm_code: string }; Returns: boolean }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      perform_ticket_checkin: {
        Args: {
          p_device_label?: string
          p_event_id: string
          p_organization_id: string
          p_qr_token: string
        }
        Returns: Json
      }
      process_payment_webhook_event: {
        Args: {
          p_action: string
          p_external_charge_id?: string
          p_external_event_id: string
          p_fee_cents?: number
          p_order_id?: string
          p_provider: string
        }
        Returns: Json
      }
      rename_organization: {
        Args: { org: string; org_name: string }
        Returns: undefined
      }
      revoke_invitation: {
        Args: { target_invitation_id: string }
        Returns: undefined
      }
      revoke_member_role: {
        Args: { role_code: string; target_member_id: string }
        Returns: undefined
      }
      set_member_role: {
        Args: { role_code: string; target_member_id: string }
        Returns: undefined
      }
      submit_crm_lead: {
        Args: {
          p_company?: string
          p_email: string
          p_estimated_participants?: number
          p_event_type?: string
          p_name: string
          p_need: string
          p_phone?: string
          p_privacy_notice_version: string
          p_source?: string
        }
        Returns: string
      }
      sync_legacy_user_role: {
        Args: { p_org_id: string; p_user_id: string }
        Returns: undefined
      }
      sync_offline_checkins: {
        Args: {
          p_device_label: string
          p_entries: Json
          p_event_id: string
          p_organization_id: string
        }
        Returns: Json
      }
      transfer_ticket_ownership: {
        Args: {
          p_new_participant_email: string
          p_new_participant_name: string
          p_ticket_id: string
        }
        Returns: Json
      }
      validate_public_coupon: {
        Args: { p_code: string; p_event_id: string }
        Returns: Json
      }
    }
    Enums: {
      organization_role: "owner" | "administrator" | "collaborator"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      organization_role: ["owner", "administrator", "collaborator"],
    },
  },
} as const
