import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Tipo = "Entrada" | "Salida";
export type InvRow = Database["public"]["Views"]["v_inventario"]["Row"];
export type MovRow = Database["public"]["Tables"]["movimientos"]["Row"] & {
  productos: { descripcion: string; unidad: string } | null;
  tableros: { nombre_tablero: string } | null;
};

export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const fmt = (n: number | null | undefined) => (n ?? 0).toLocaleString("es-CO", { maximumFractionDigits: 2 });
export const fotoUrl = (f: string | null) => (f ? supabase.storage.from("fotos-productos").getPublicUrl(f).data.publicUrl : null);
export const fmtFecha = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });

export const inventarioQuery = queryOptions({
  queryKey: ["v_inventario"],
  queryFn: async () => {
    const { data, error } = await supabase.from("v_inventario").select("*").order("codigo", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

const MOV_SELECT = "*, productos(descripcion, unidad), tableros(nombre_tablero)";

/** All movements, newest first; pages through the 1000-row API limit. */
export const movimientosQuery = queryOptions({
  queryKey: ["movimientos"],
  queryFn: async () => {
    const out: MovRow[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("movimientos").select(MOV_SELECT)
        .order("fecha", { ascending: false }).order("id_movimiento", { ascending: false })
        .range(from, from + 999);
      if (error) throw new Error(error.message);
      out.push(...((data ?? []) as unknown as MovRow[]));
      if (!data || data.length < 1000) return out;
    }
  },
});

export function stockResultante(actual: number, tipo: Tipo, cantidad: number): number {
  return tipo === "Entrada" ? actual + cantidad : actual - cantidad;
}

export type MovForm = { codigo: number | null; tipo: Tipo; cantidad: string; responsable: string; orden_compra: string; stockActual: number };

export function validarMovimiento(f: MovForm): string[] {
  const errs: string[] = [];
  const n = Number(f.cantidad.replace(",", "."));
  if (f.codigo == null) errs.push("Selecciona un producto.");
  if (!f.cantidad.trim() || !Number.isFinite(n) || n <= 0) errs.push("La cantidad debe ser un número mayor que cero.");
  if (!f.responsable.trim()) errs.push("Indica el responsable.");
  if (f.tipo === "Entrada" && !f.orden_compra.trim()) errs.push("La orden de compra es obligatoria para entradas.");
  if (f.tipo === "Salida" && Number.isFinite(n) && n > f.stockActual) errs.push(`Stock insuficiente: solo hay ${fmt(f.stockActual)} disponibles.`);
  return errs;
}

export function parseCantidad(s: string): number {
  return Number(s.replace(",", "."));
}

export type HistFiltros = { tipo: "todos" | Tipo; desde: string; hasta: string; responsable: string; q: string };

export function filtrarMovimientos(rows: MovRow[], f: HistFiltros): MovRow[] {
  const t = norm(f.q.trim());
  const r = norm(f.responsable.trim());
  return rows.filter((m) =>
    (f.tipo === "todos" || m.tipo === f.tipo) &&
    (!f.desde || m.fecha >= f.desde) &&
    (!f.hasta || m.fecha <= f.hasta) &&
    (!r || norm(m.responsable ?? "").includes(r)) &&
    (!t || String(m.codigo).includes(t) || norm(m.productos?.descripcion ?? "").includes(t) ||
      norm(m.orden_compra ?? "").includes(t) || norm(m.observaciones ?? "").includes(t) || norm(m.id_tablero ?? "").includes(t)));
}

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function movimientosCsv(rows: MovRow[]): string {
  const head = ["Fecha", "Tipo", "Código", "Descripción", "Cantidad", "Unidad", "Responsable", "Orden de compra", "Observaciones", "Tablero"];
  const lines = rows.map((m) => [m.fecha, m.tipo, m.codigo, m.productos?.descripcion, m.cantidad, m.productos?.unidad,
    m.responsable, m.orden_compra, m.observaciones, m.id_tablero ? `${m.id_tablero}${m.tableros ? ` - ${m.tableros.nombre_tablero}` : ""}` : ""]
    .map(csvCell).join(";"));
  return "\uFEFF" + [head.join(";"), ...lines].join("\r\n");
}

export function friendlyDbError(msg: string): string {
  if (/stock insuficiente/i.test(msg)) return msg;
  if (/row-level security|permission denied/i.test(msg)) return "No tienes permiso para realizar esta operación.";
  return `No se pudo guardar: ${msg}`;
}
