
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Download, Search, RefreshCw, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/historial")({
  head: () => ({
    meta: [
      { title: "Historial general · INVENTARIO" },
      { name: "description", content: "Revisa todos los movimientos registrados en el inventario." },
    ],
  }),
  component: HistorialPage,
});

const PAGE_SIZE = 15;

const fechaCorta = (fecha: string) =>
  new Date(fecha).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const fechaHora = (fecha: string) =>
  new Date(fecha).toLocaleString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const normalizar = (valor: string) =>
  valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function HistorialPage() {
  const [busqueda, setBusqueda] = useState("");
  const [tipo, setTipo] = useState("TODOS");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [pagina, setPagina] = useState(1);

  const movimientosQuery = useQuery({
    queryKey: ["movimientos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movimientos")
        .select("*")
        .order("fecha", { ascending: false });

      if (error) throw error;
      return data ?? [];
    },
  });

  const productosQuery = useQuery({
    queryKey: ["v_inventario"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_inventario")
        .select("codigo, descripcion, unidad");

      if (error) throw error;
      return data ?? [];
    },
  });

  const productos = useMemo(() => {
    const mapa = new Map<number, { descripcion: string; unidad: string }>();
    (productosQuery.data ?? []).forEach((p) => {
      if (p.codigo !== null) {
        mapa.set(p.codigo, {
          descripcion: p.descripcion ?? "Producto sin descripción",
          unidad: p.unidad ?? "",
        });
      }
    });
    return mapa;
  }, [productosQuery.data]);

  const movimientos = useMemo(() => {
    return (movimientosQuery.data ?? []).map((m) => ({
      ...m,
      producto: productos.get(m.codigo),
    }));
  }, [movimientosQuery.data, productos]);

  const filtrados = useMemo(() => {
    const texto = normalizar(busqueda.trim());

    return movimientos.filter((m) => {
      const fecha = m.fecha.slice(0, 10);
      const coincideTipo = tipo === "TODOS" || m.tipo.toUpperCase() === tipo;
      const coincideDesde = !desde || fecha >= desde;
      const coincideHasta = !hasta || fecha <= hasta;

      const contenido = normalizar([
        String(m.codigo),
        m.producto?.descripcion ?? "",
        m.responsable ?? "",
        m.orden_compra ?? "",
        m.observaciones ?? "",
        m.id_tablero ?? "",
      ].join(" "));

      return (
        coincideTipo &&
        coincideDesde &&
        coincideHasta &&
        (!texto || contenido.includes(texto))
      );
    });
  }, [movimientos, busqueda, tipo, desde, hasta]);

  const totalEntradas = filtrados.filter((m) => m.tipo.toUpperCase() === "ENTRADA").length;
  const totalSalidas = filtrados.filter((m) => m.tipo.toUpperCase() === "SALIDA").length;

  const paginas = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtrados.slice(
    (paginaActual - 1) * PAGE_SIZE,
    paginaActual * PAGE_SIZE,
  );

  function limpiarFiltros() {
    setBusqueda("");
    setTipo("TODOS");
    setDesde("");
    setHasta("");
    setPagina(1);
  }

  function exportarCSV() {
    const encabezados = [
      "Fecha",
      "Tipo",
      "Código",
      "Descripción",
      "Cantidad",
      "Unidad",
      "Responsable",
      "Orden de compra",
      "Tablero",
      "Observaciones",
    ];

    const filas = filtrados.map((m) => [
      fechaHora(m.fecha),
      m.tipo,
      m.codigo,
      m.producto?.descripcion ?? "",
      m.cantidad,
      m.producto?.unidad ?? "",
      m.responsable ?? "",
      m.orden_compra ?? "",
      m.id_tablero ?? "",
      m.observaciones ?? "",
    ]);

    const escapar = (valor: unknown) =>
      `"${String(valor ?? "").replace(/"/g, '""')}"`;

    const contenido = [encabezados, ...filas]
      .map((fila) => fila.map(escapar).join(";"))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + contenido], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `historial_inventario_${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  const cargando = movimientosQuery.isLoading || productosQuery.isLoading;
  const error = movimientosQuery.error || productosQuery.error;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold text-foreground md:text-5xl">
            Historial general
          </h1>
          <div className="mt-3 h-px w-16 bg-gold" />
          <p className="mt-4 text-muted-foreground">
            
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              movimientosQuery.refetch();
              productosQuery.refetch();
            }}
            disabled={cargando}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Actualizar
          </Button>
          <Button onClick={exportarCSV} disabled={filtrados.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Movimientos
          </p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {cargando ? "—" : filtrados.length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <ArrowDownToLine className="h-4 w-4 text-primary" />
            Entradas
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-primary">
            {cargando ? "—" : totalEntradas}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <ArrowUpFromLine className="h-4 w-4 text-destructive" />
            Salidas
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-destructive">
            {cargando ? "—" : totalSalidas}
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-soft">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative h-10 self-start">
  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
  <Input
    value={busqueda}
    onChange={(e) => {
      setBusqueda(e.target.value);
      setPagina(1);
    }}
    placeholder="Buscar producto, código..."
    className="h-10 bg-background pl-9"
  />
          </div>

          <select
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value);
              setPagina(1);
            }}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="TODOS">Todos los movimientos</option>
            <option value="ENTRADA">Entradas</option>
            <option value="SALIDA">Salidas</option>
          </select>

          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Desde</label>
            <Input
              type="date"
              value={desde}
              onChange={(e) => {
                setDesde(e.target.value);
                setPagina(1);
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Hasta</label>
            <Input
              type="date"
              value={hasta}
              min={desde || undefined}
              onChange={(e) => {
                setHasta(e.target.value);
                setPagina(1);
              }}
            />
          </div>
        </div>

        {(busqueda || tipo !== "TODOS" || desde || hasta) && (
          <div className="mt-3 flex justify-end">
            <Button variant="ghost" size="sm" onClick={limpiarFiltros}>
              Limpiar filtros
            </Button>
          </div>
        )}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        {error ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-destructive">
              No se pudo cargar el historial.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Error desconocido"}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => movimientosQuery.refetch()}
            >
              Reintentar
            </Button>
          </div>
        ) : cargando ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No hay movimientos que coincidan con los filtros.
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-3 py-3">Tipo</th>
                    <th className="px-3 py-3">Producto</th>
                    <th className="px-3 py-3 text-right">Cantidad</th>
                    <th className="px-3 py-3">Responsable</th>
                    <th className="px-3 py-3">Orden de compra</th>
                    <th className="px-4 py-3">Observaciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((m) => (
                    <tr
                      key={m.id_movimiento}
                      className="border-b border-border/60 last:border-0 hover:bg-muted/30"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {fechaHora(m.fecha)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            m.tipo.toUpperCase() === "ENTRADA"
                              ? "border-primary/30 bg-primary/10 text-primary"
                              : "border-destructive/30 bg-destructive/10 text-destructive"
                          }`}
                        >
                          {m.tipo}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-olive">#{m.codigo}</p>
                        <p className="max-w-56 truncate text-xs text-muted-foreground">
                          {m.producto?.descripcion ?? "Producto no encontrado"}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                        {m.cantidad} {m.producto?.unidad ?? ""}
                      </td>
                      <td className="px-3 py-3">{m.responsable ?? "—"}</td>
                      <td className="px-3 py-3">{m.orden_compra ?? "—"}</td>
                      <td className="max-w-48 px-4 py-3 text-muted-foreground">
                        <span className="line-clamp-2">{m.observaciones ?? "—"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {visibles.map((m) => (
                <li key={m.id_movimiento} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {fechaCorta(m.fecha)}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        m.tipo.toUpperCase() === "ENTRADA"
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-destructive/30 bg-destructive/10 text-destructive"
                      }`}
                    >
                      {m.tipo}
                    </span>
                  </div>
                  <p className="font-semibold text-foreground">
                    {m.producto?.descripcion ?? `Producto #${m.codigo}`}
                  </p>
                  <p className="text-xs text-muted-foreground">Código {m.codigo}</p>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Cantidad</span>
                    <strong>{m.cantidad} {m.producto?.unidad ?? ""}</strong>
                  </div>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Responsable</span>
                    <span>{m.responsable ?? "—"}</span>
                  </div>
                  {m.orden_compra && (
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">Orden de compra</span>
                      <span>{m.orden_compra}</span>
                    </div>
                  )}
                  {m.observaciones && (
                    <p className="text-xs text-muted-foreground">{m.observaciones}</p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {!cargando && filtrados.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Mostrando {(paginaActual - 1) * PAGE_SIZE + 1}–
            {Math.min(paginaActual * PAGE_SIZE, filtrados.length)} de {filtrados.length}
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={paginaActual <= 1}
              onClick={() => setPagina(paginaActual - 1)}
            >
              Anterior
            </Button>
            <span>{paginaActual} / {paginas}</span>
            <Button
              size="sm"
              variant="outline"
              disabled={paginaActual >= paginas}
              onClick={() => setPagina(paginaActual + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
