import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "armador";

// Shared accounts sign in with a short user name; it maps to this internal email domain.
export const LOGIN_EMAIL_DOMAIN = "inventario.local";

export function toLoginEmail(identifier: string): string {
  const v = identifier.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${LOGIN_EMAIL_DOMAIN}`;
}

export function pickRole(roles: string[]): AppRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("armador")) return "armador";
  return null;
}

export const roleLabel: Record<AppRole, string> = { admin: "ADMIN", armador: "ARMADOR" };

export async function fetchMyRole(userId: string): Promise<AppRole | null> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  return pickRole((data ?? []).map((r) => r.role));
}

export function friendlyAuthError(message: string): string {
  if (/invalid login credentials/i.test(message)) return "Usuario o contraseña incorrectos.";
  if (/email not confirmed/i.test(message)) return "La cuenta aún no está confirmada en Supabase.";
  if (/rate limit|too many/i.test(message)) return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  return "No se pudo iniciar sesión. Inténtalo de nuevo.";
}
