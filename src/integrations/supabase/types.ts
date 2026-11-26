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
      bom_detalle: {
        Row: {
          cantidad_requerida: number
          codigo: number
          id_tablero: string
        }
        Insert: {
          cantidad_requerida: number
          codigo: number
          id_tablero: string
        }
        Update: {
          cantidad_requerida?: number
          codigo?: number
          id_tablero?: string
        }
        Relationships: [
          {
            foreignKeyName: "bom_detalle_codigo_fkey"
            columns: ["codigo"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "bom_detalle_codigo_fkey"
            columns: ["codigo"]
            isOneToOne: false
            referencedRelation: "v_inventario"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "bom_detalle_id_tablero_fkey"
            columns: ["id_tablero"]
            isOneToOne: false
            referencedRelation: "tableros"
            referencedColumns: ["id_tablero"]
          },
        ]
      }
      categorias: {
        Row: {
          categoria: string
          id_categoria: string
        }
        Insert: {
          categoria: string
          id_categoria: string
        }
        Update: {
          categoria?: string
          id_categoria?: string
        }
        Relationships: []
      }
      movimientos: {
        Row: {
          cantidad: number
          codigo: number
          fecha: string
          id_movimiento: string
          id_tablero: string | null
          observaciones: string | null
          orden_compra: string | null
          responsable: string | null
          tipo: string
        }
        Insert: {
          cantidad: number
          codigo: number
          fecha?: string
          id_movimiento?: string
          id_tablero?: string | null
          observaciones?: string | null
          orden_compra?: string | null
          responsable?: string | null
          tipo: string
        }
        Update: {
          cantidad?: number
          codigo?: number
          fecha?: string
          id_movimiento?: string
          id_tablero?: string | null
          observaciones?: string | null
          orden_compra?: string | null
          responsable?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_codigo_fkey"
            columns: ["codigo"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "movimientos_codigo_fkey"
            columns: ["codigo"]
            isOneToOne: false
            referencedRelation: "v_inventario"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "movimientos_id_tablero_fkey"
            columns: ["id_tablero"]
            isOneToOne: false
            referencedRelation: "tableros"
            referencedColumns: ["id_tablero"]
          },
        ]
      }
      productos: {
        Row: {
          activo: boolean
          codigo: number
          descripcion: string
          foto_archivo: string | null
          id_categoria: string
          stock_inicial: number
          stock_minimo: number
          unidad: string
        }
        Insert: {
          activo?: boolean
          codigo: number
          descripcion: string
          foto_archivo?: string | null
          id_categoria: string
          stock_inicial?: number
          stock_minimo?: number
          unidad: string
        }
        Update: {
          activo?: boolean
          codigo?: number
          descripcion?: string
          foto_archivo?: string | null
          id_categoria?: string
          stock_inicial?: number
          stock_minimo?: number
          unidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "productos_id_categoria_fkey"
            columns: ["id_categoria"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id_categoria"]
          },
        ]
      }
      tableros: {
        Row: {
          activo: boolean
          descripcion: string | null
          id_tablero: string
          nombre_tablero: string
        }
        Insert: {
          activo?: boolean
          descripcion?: string | null
          id_tablero: string
          nombre_tablero: string
        }
        Update: {
          activo?: boolean
          descripcion?: string | null
          id_tablero?: string
          nombre_tablero?: string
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
      v_inventario: {
        Row: {
          activo: boolean | null
          categoria: string | null
          codigo: number | null
          descripcion: string | null
          estado_stock: string | null
          foto_archivo: string | null
          id_categoria: string | null
          stock_actual: number | null
          stock_inicial: number | null
          stock_minimo: number | null
          total_movimientos: number | null
          unidad: string | null
        }
        Relationships: [
          {
            foreignKeyName: "productos_id_categoria_fkey"
            columns: ["id_categoria"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id_categoria"]
          },
        ]
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      registrar_salida_tablero: {
        Args: {
          p_id_tablero: string
          p_observaciones?: string
          p_responsable?: string
          p_unidades?: number
        }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "armador"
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
      app_role: ["admin", "armador"],
    },
  },
} as const
