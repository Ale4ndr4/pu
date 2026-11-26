import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff, RefreshCw, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const inventarioQuery = queryOptions({
  queryKey: ["v_inventario"],
  queryFn: async () => {
    const { data, error } = await supabase.from("v_inventario").select("*").order("codigo", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

type Row = Database["public"]["Views"]["v_inventario"]["Row"];

export const Route = createFileRoute("/_authenticated/inventario")({
  head: () => ({
    meta: [
      { title: "Consultar inventario · INVENTARIO" },
      { name: "description", content: "Consulta existencias y ubicación de cada material." },
      { property: "og:title", content: "Consultar inventario · INVENTARIO" },
      { property: "og:description", content: "Consulta existencias y ubicación de cada material." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InventarioPage,
});

const PAGE_SIZE = 15;
const ESTADOS = ["DISPONIBLE", "STOCK BAJO", "AGOTADO"] as const;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const fmt = (n: number | null) => (n ?? 0).toLocaleString("es-CO", { maximumFractionDigits: 2 });
const fotoUrl = (f: string | null) => (f ? supabase.storage.from("fotos-productos").getPublicUrl(f).data.publicUrl : null);

function estadoClass(e: string | null) {
  if (e === "DISPONIBLE") return "border-primary/30 bg-primary/10 text-primary";
  if (e === "STOCK BAJO") return "border-gold/40 bg-gold/15 text-foreground";
  return "border-destructive/30 bg-destructive/10 text-destructive";
}

function EstadoBadge({ e }: { e: string | null }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${estadoClass(e)}`}>{e ?? "—"}</span>;
}

function Foto({ src, alt, className }: { src: string | null; alt: string; className: string }) {
  const [err, setErr] = useState(false);
  if (!src || err)
    return <div className={`flex items-center justify-center bg-muted text-muted-foreground ${className}`}><ImageOff className="h-1/3 w-1/3" /></div>;
  return <img src={src} alt={alt} loading="lazy" onError={() => setErr(true)} className={`object-cover ${className}`} />;
}

function InventarioPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery(inventarioQuery);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("todas");
  const [estado, setEstado] = useState("todos");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<Row | null>(null);

  const activos = useMemo(() => (data ?? []).filter((r) => r.activo === true), [data]);
  const kpis = useMemo(() => ({
    total: activos.length,
    disp: activos.filter((r) => r.estado_stock === "DISPONIBLE").length,
    bajo: activos.filter((r) => r.estado_stock === "STOCK BAJO").length,
    agot: activos.filter((r) => r.estado_stock === "AGOTADO").length,
  }), [activos]);
  const categorias = useMemo(() => {
    const m = new Map<string, string>();
    activos.forEach((r) => r.id_categoria && m.set(r.id_categoria, r.categoria ?? r.id_categoria));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [activos]);

  const filtered = useMemo(() => {
    const t = norm(q.trim());
    return activos.filter((r) =>
      (cat === "todas" || r.id_categoria === cat) &&
      (estado === "todos" || r.estado_stock === estado) &&
      (!t || String(r.codigo ?? "").includes(t) || norm(r.descripcion ?? "").includes(t)));
  }, [activos, q, cat, estado]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const hasFilters = q !== "" || cat !== "todas" || estado !== "todos";
  const clear = () => { setQ(""); setCat("todas"); setEstado("todos"); setPage(1); };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold text-foreground md:text-5xl">Consultar inventario</h1>
          <div className="mt-3 h-px w-16 bg-gold" />
          <p className="mt-4 max-w-2xl text-muted-foreground">Existencias actuales de cada material activo.</p>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Actualizar
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Productos activos", kpis.total, "bg-gold"],
          ["Disponibles", kpis.disp, "bg-primary"],
          ["Stock bajo", kpis.bajo, "bg-olive"],
          ["Agotados", kpis.agot, "bg-destructive"],
        ].map(([label, val, dot]) => (
          <div key={label as string} className="rounded-2xl border border-border bg-card p-4 shadow-soft md:p-5">
            <p className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-muted-foreground"><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{label}</p>
            {isLoading ? <Skeleton className="mt-3 h-9 w-14" /> : <p className="mt-2 font-display text-4xl font-semibold text-foreground">{val}</p>}
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Buscar por código o descripción" className="bg-card pl-9" />
        </div>
        <Select value={cat} onValueChange={(v) => { setCat(v); setPage(1); }}>
          <SelectTrigger className="bg-card md:w-56"><SelectValue placeholder="Categoría" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las categorías</SelectItem>
            {categorias.map(([id, n]) => <SelectItem key={id} value={id}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={estado} onValueChange={(v) => { setEstado(v); setPage(1); }}>
          <SelectTrigger className="bg-card md:w-44"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los estados</SelectItem>
            {ESTADOS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
          </SelectContent>
        </Select>
        {hasFilters && <Button variant="ghost" onClick={clear}><X className="h-4 w-4" /> Limpiar</Button>}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        {isError ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-destructive">No se pudo cargar el inventario.</p>
            <p className="mt-1 text-sm text-muted-foreground">{error instanceof Error ? error.message : ""}</p>
            <Button className="mt-4" variant="outline" onClick={() => refetch()}>Reintentar</Button>
          </div>
        ) : isLoading ? (
          <div className="space-y-3 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : slice.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No se encontraron materiales con esos criterios.
            {hasFilters && <div><Button className="mt-4" variant="outline" onClick={clear}>Limpiar filtros</Button></div>}
          </div>
        ) : (
          <>
            <table className="hidden w-full text-sm md:table">
              <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Foto</th><th className="px-2 py-3">Código</th><th className="px-2 py-3">Descripción</th>
                  <th className="px-2 py-3">Categoría</th><th className="px-2 py-3 text-right">Stock actual</th>
                  <th className="px-2 py-3 text-right">Mínimo</th><th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {slice.map((r) => (
                  <tr key={r.codigo} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-2">
                      <button onClick={() => setSel(r)} aria-label={`Ver foto de ${r.descripcion}`}>
                        <Foto src={fotoUrl(r.foto_archivo)} alt={r.descripcion ?? ""} className="h-11 w-11 rounded-lg" />
                      </button>
                    </td>
                    <td className="px-2 py-2 font-semibold text-olive">{r.codigo}</td>
                    <td className="px-2 py-2 text-foreground">{r.descripcion}</td>
                    <td className="px-2 py-2 text-muted-foreground">{r.categoria}</td>
                    <td className="px-2 py-2 text-right font-semibold">{fmt(r.stock_actual)} <span className="text-xs font-normal text-muted-foreground">{r.unidad}</span></td>
                    <td className="px-2 py-2 text-right text-muted-foreground">{fmt(r.stock_minimo)} <span className="text-xs">{r.unidad}</span></td>
                    <td className="px-4 py-2"><EstadoBadge e={r.estado_stock} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-border md:hidden">
              {slice.map((r) => (
                <li key={r.codigo} className="flex gap-3 p-3">
                  <button onClick={() => setSel(r)} aria-label={`Ver foto de ${r.descripcion}`} className="shrink-0">
                    <Foto src={fotoUrl(r.foto_archivo)} alt={r.descripcion ?? ""} className="h-16 w-16 rounded-lg" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-olive">#{r.codigo}</span>
                      <EstadoBadge e={r.estado_stock} />
                    </div>
                    <p className="mt-0.5 text-sm font-medium leading-snug text-foreground">{r.descripcion}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{r.categoria}</p>
                    <p className="mt-1 text-xs"><span className="font-semibold text-foreground">{fmt(r.stock_actual)} {r.unidad}</span> <span className="text-muted-foreground">· mín. {fmt(r.stock_minimo)}</span></p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {!isLoading && !isError && filtered.length > 0 && (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>Mostrando {(cur - 1) * PAGE_SIZE + 1}–{Math.min(cur * PAGE_SIZE, filtered.length)} de {filtered.length} materiales</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={cur <= 1} onClick={() => setPage(cur - 1)}><ChevronLeft className="h-4 w-4" /> Anterior</Button>
            <span className="hidden sm:inline">{cur} / {pages}</span>
            <Button size="sm" variant="outline" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Siguiente <ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-w-lg">
          {sel && (
            <>
              <Foto key={sel.codigo ?? 0} src={fotoUrl(sel.foto_archivo)} alt={sel.descripcion ?? ""} className="aspect-square w-full rounded-xl" />
              <DialogHeader>
                <DialogTitle className="text-2xl">{sel.descripcion}</DialogTitle>
                <DialogDescription>Código {sel.codigo} · {sel.categoria}</DialogDescription>
              </DialogHeader>
              <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3 text-sm">
                <span>Stock actual: <strong className="text-foreground">{fmt(sel.stock_actual)} {sel.unidad}</strong></span>
                <EstadoBadge e={sel.estado_stock} />
              </div>
              <p className="text-xs text-muted-foreground">Unidad: {sel.unidad} · Stock mínimo: {fmt(sel.stock_minimo)} {sel.unidad}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
