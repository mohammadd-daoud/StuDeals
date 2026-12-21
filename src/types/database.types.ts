/**
 * Database types for STUDEALS.
 *
 * This mirrors the output of `supabase gen types typescript` for the schema in
 * `supabase/migrations`. It is committed so the app type-checks without a live
 * connection. Regenerate against a linked project with `npm run gen:types`.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          email: string | null;
          avatar_url: string | null;
          role: Database['public']['Enums']['user_role'];
          verification_status: Database['public']['Enums']['verification_status'];
          university_id: string | null;
          university_name: string | null;
          onboarding_completed_at: string | null;
          terms_accepted_at: string | null;
          terms_version: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          email?: string | null;
          avatar_url?: string | null;
          role?: Database['public']['Enums']['user_role'];
          verification_status?: Database['public']['Enums']['verification_status'];
          university_id?: string | null;
          university_name?: string | null;
          onboarding_completed_at?: string | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          email?: string | null;
          avatar_url?: string | null;
          role?: Database['public']['Enums']['user_role'];
          verification_status?: Database['public']['Enums']['verification_status'];
          university_id?: string | null;
          university_name?: string | null;
          onboarding_completed_at?: string | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          icon: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          icon?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          icon?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      businesses: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          category_id: string | null;
          logo_url: string | null;
          cover_url: string | null;
          address: string | null;
          latitude: number | null;
          longitude: number | null;
          phone: string | null;
          instagram: string | null;
          website: string | null;
          active: boolean;
          rating_avg: number | null;
          rating_count: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          category_id?: string | null;
          logo_url?: string | null;
          cover_url?: string | null;
          address?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          phone?: string | null;
          instagram?: string | null;
          website?: string | null;
          active?: boolean;
          rating_avg?: number | null;
          rating_count?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          category_id?: string | null;
          logo_url?: string | null;
          cover_url?: string | null;
          address?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          phone?: string | null;
          instagram?: string | null;
          website?: string | null;
          active?: boolean;
          rating_avg?: number | null;
          rating_count?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'businesses_category_id_fkey';
            columns: ['category_id'];
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      offers: {
        Row: {
          id: string;
          category_id: string | null;
          business_id: string | null;
          title: string;
          subtitle: string | null;
          merchant: string;
          description: string;
          image_url: string | null;
          terms: string | null;
          status: Database['public']['Enums']['offer_status'];
          starts_at: string | null;
          expires_at: string | null;
          redemption_limit: number | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          business_id?: string | null;
          title: string;
          subtitle?: string | null;
          merchant: string;
          description?: string;
          image_url?: string | null;
          terms?: string | null;
          status?: Database['public']['Enums']['offer_status'];
          starts_at?: string | null;
          expires_at?: string | null;
          redemption_limit?: number | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          category_id?: string | null;
          business_id?: string | null;
          title?: string;
          subtitle?: string | null;
          merchant?: string;
          description?: string;
          image_url?: string | null;
          terms?: string | null;
          status?: Database['public']['Enums']['offer_status'];
          starts_at?: string | null;
          expires_at?: string | null;
          redemption_limit?: number | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'offers_category_id_fkey';
            columns: ['category_id'];
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'offers_business_id_fkey';
            columns: ['business_id'];
            referencedRelation: 'businesses';
            referencedColumns: ['id'];
          },
        ];
      };
      offer_views: {
        Row: {
          id: string;
          offer_id: string;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          offer_id: string;
          user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          offer_id?: string;
          user_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      student_verifications: {
        Row: {
          id: string;
          user_id: string;
          provider: Database['public']['Enums']['verification_provider'];
          external_id: string | null;
          document_url: string | null;
          status: Database['public']['Enums']['verification_status'];
          review_notes: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider?: Database['public']['Enums']['verification_provider'];
          external_id?: string | null;
          document_url?: string | null;
          status?: Database['public']['Enums']['verification_status'];
          review_notes?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: Database['public']['Enums']['verification_provider'];
          external_id?: string | null;
          document_url?: string | null;
          status?: Database['public']['Enums']['verification_status'];
          review_notes?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      saved_offers: {
        Row: {
          id: string;
          user_id: string;
          offer_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          offer_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          offer_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_offers_offer_id_fkey';
            columns: ['offer_id'];
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
        ];
      };
      redemptions: {
        Row: {
          id: string;
          user_id: string;
          offer_id: string;
          business_id: string | null;
          code: string;
          status: Database['public']['Enums']['redemption_status'];
          redeemed_at: string;
          expires_at: string | null;
          used_at: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          offer_id: string;
          business_id?: string | null;
          code: string;
          status?: Database['public']['Enums']['redemption_status'];
          redeemed_at?: string;
          expires_at?: string | null;
          used_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          offer_id?: string;
          business_id?: string | null;
          code?: string;
          status?: Database['public']['Enums']['redemption_status'];
          redeemed_at?: string;
          expires_at?: string | null;
          used_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'redemptions_offer_id_fkey';
            columns: ['offer_id'];
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'redemptions_business_id_fkey';
            columns: ['business_id'];
            referencedRelation: 'businesses';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: Database['public']['Enums']['notification_type'];
          title: string;
          body: string;
          data: Json;
          read_at: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          type?: Database['public']['Enums']['notification_type'];
          title: string;
          body?: string;
          data?: Json;
          read_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: Database['public']['Enums']['notification_type'];
          title?: string;
          body?: string;
          data?: Json;
          read_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          id: string;
          user_id: string;
          token: string;
          platform: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          token: string;
          platform: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          token?: string;
          platform?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_category_preferences: {
        Row: {
          user_id: string;
          category_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          category_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          category_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      business_ratings: {
        Row: {
          id: string;
          user_id: string;
          business_id: string;
          redemption_id: string | null;
          stars: number;
          comment: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          business_id: string;
          redemption_id?: string | null;
          stars: number;
          comment?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          business_id?: string;
          redemption_id?: string | null;
          stars?: number;
          comment?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_user_profile: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      redeem_offer: {
        Args: { p_offer_id: string };
        Returns: Database['public']['Tables']['redemptions']['Row'];
      };
      create_notification: {
        Args: {
          p_user_id: string;
          p_type: Database['public']['Enums']['notification_type'];
          p_title: string;
          p_body?: string;
          p_data?: Json;
        };
        Returns: Database['public']['Tables']['notifications']['Row'];
      };
      check_email_domain: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_list_pending_verifications: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_review_verification: {
        Args: {
          p_verification_id: string;
          p_status: Database['public']['Enums']['verification_status'];
          p_notes?: string | null;
        };
        Returns: Database['public']['Tables']['student_verifications']['Row'];
      };
      admin_mark_redemption_used: {
        Args: { p_redemption_id: string };
        Returns: Database['public']['Tables']['redemptions']['Row'];
      };
      admin_list_redemptions: {
        Args: { p_limit?: number };
        Returns: Json;
      };
      admin_dashboard_stats: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      record_offer_view: {
        Args: { p_offer_id: string };
        Returns: undefined;
      };
      rate_business: {
        Args: { p_business_id: string; p_stars: number; p_comment?: string | null };
        Returns: Json;
      };
      save_onboarding_preferences: {
        Args: { p_category_ids: string[] };
        Returns: undefined;
      };
      accept_terms: {
        Args: { p_version: string };
        Returns: undefined;
      };
    };
    Enums: {
      user_role: 'student' | 'admin';
      verification_status: 'pending' | 'approved' | 'rejected';
      verification_provider: 'sheerid' | 'document' | 'domain_check';
      offer_status: 'active' | 'expired' | 'draft';
      redemption_status: 'active' | 'used' | 'expired';
      notification_type: 'verification' | 'offer' | 'redemption' | 'system';
    };
    CompositeTypes: Record<string, never>;
  };
}

// ---------------------------------------------------------------------------
// Convenience helper generics (subset of what supabase-js ships).
// ---------------------------------------------------------------------------
type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
