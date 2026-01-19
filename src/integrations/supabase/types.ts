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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      daily_records: {
        Row: {
          check_in_location_address: string | null
          check_in_location_city: string | null
          check_in_location_state: string | null
          check_in_photo: string | null
          check_in_time: string | null
          check_out_location_address: string | null
          check_out_location_city: string | null
          check_out_location_state: string | null
          check_out_time: string | null
          created_at: string
          created_by: string | null
          epi_checklist: Json | null
          epi_photos: Json | null
          id: string
          is_finalized: boolean
          materials_used: string[] | null
          observations: string | null
          project_id: string
          record_date: string
          service_photos: Json | null
          services_description: string | null
          signature: string | null
          signed_at: string | null
          status: string
          team_present: Json | null
          updated_at: string
        }
        Insert: {
          check_in_location_address?: string | null
          check_in_location_city?: string | null
          check_in_location_state?: string | null
          check_in_photo?: string | null
          check_in_time?: string | null
          check_out_location_address?: string | null
          check_out_location_city?: string | null
          check_out_location_state?: string | null
          check_out_time?: string | null
          created_at?: string
          created_by?: string | null
          epi_checklist?: Json | null
          epi_photos?: Json | null
          id?: string
          is_finalized?: boolean
          materials_used?: string[] | null
          observations?: string | null
          project_id: string
          record_date: string
          service_photos?: Json | null
          services_description?: string | null
          signature?: string | null
          signed_at?: string | null
          status?: string
          team_present?: Json | null
          updated_at?: string
        }
        Update: {
          check_in_location_address?: string | null
          check_in_location_city?: string | null
          check_in_location_state?: string | null
          check_in_photo?: string | null
          check_in_time?: string | null
          check_out_location_address?: string | null
          check_out_location_city?: string | null
          check_out_location_state?: string | null
          check_out_time?: string | null
          created_at?: string
          created_by?: string | null
          epi_checklist?: Json | null
          epi_photos?: Json | null
          id?: string
          is_finalized?: boolean
          materials_used?: string[] | null
          observations?: string | null
          project_id?: string
          record_date?: string
          service_photos?: Json | null
          services_description?: string | null
          signature?: string | null
          signed_at?: string | null
          status?: string
          team_present?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_records_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string | null
          created_at: string
          email: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          email: string
          id: string
          name: string
          updated_at?: string
        }
        Update: {
          avatar?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          client: string
          contract_object: string | null
          created_at: string
          end_date: string
          equipment_installed: string[] | null
          equipment_removed: string[] | null
          id: string
          location_address: string | null
          location_city: string | null
          location_latitude: number | null
          location_longitude: number | null
          location_state: string | null
          order_id: string | null
          start_date: string
          status: string
          supervisor_id: string | null
          updated_at: string
          validation_status: string | null
          work_type: string
        }
        Insert: {
          client: string
          contract_object?: string | null
          created_at?: string
          end_date: string
          equipment_installed?: string[] | null
          equipment_removed?: string[] | null
          id?: string
          location_address?: string | null
          location_city?: string | null
          location_latitude?: number | null
          location_longitude?: number | null
          location_state?: string | null
          order_id?: string | null
          start_date: string
          status?: string
          supervisor_id?: string | null
          updated_at?: string
          validation_status?: string | null
          work_type: string
        }
        Update: {
          client?: string
          contract_object?: string | null
          created_at?: string
          end_date?: string
          equipment_installed?: string[] | null
          equipment_removed?: string[] | null
          id?: string
          location_address?: string | null
          location_city?: string | null
          location_latitude?: number | null
          location_longitude?: number | null
          location_state?: string | null
          order_id?: string | null
          start_date?: string
          status?: string
          supervisor_id?: string | null
          updated_at?: string
          validation_status?: string | null
          work_type?: string
        }
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "leader" | "supervisor" | "manager" | "third_party"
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
      app_role: ["leader", "supervisor", "manager", "third_party"],
    },
  },
} as const
