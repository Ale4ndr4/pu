
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Package,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/salidas-por-tablero")({
  head: () => ({
    meta: [
      { title: "Salidas por tablero · INVENTARIO" },
      {
        name: "description",
        content: "Materiales utilizados en cada tablero de control y protección.",
      },
    ],
  }),
  component: SalidasPorTableroPage,
});

function SalidasPorTableroPage() {
  const queryClient = useQueryClient();

  const [tableroId, setTableroId] = useState("");
  const [unidades, setUnidades] = useState("1");
  const [responsable, setResponsable] = useState("");
  const [numeroOC, setNumeroOC] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [errorRegistro, setErrorRegistro] = useState("");

  const tablerosQuery = useQuery({
    queryKey: ["tableros"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tableros")
        .select("id_tablero, nombre_tablero, descripcion")
        .eq("activo", true)
        .order("nombre_tablero");

      if (error) throw error;
      return data ?? [];
    },
  });

  const bomQuery = useQuery({
    queryKey: ["bom_detalle"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bom_detalle")
        .select("id_tablero, codigo, cantidad_requerida");

      if (error) throw error;
      return data ?? [];
    },
  });

  const inventarioQuery = useQuery({
    queryKey: ["v_inventario"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_inventario")
        .select(
          "codigo, descripcion, unidad, stock_actual, stock_minimo, foto_archivo, activo",
        );

      if (error) throw error;
      return data ?? [];
    },
  });

  const tableroSeleccionado = tableroId;

  const tablero = tablerosQuery.data?.find(
    (t) => t.id_tablero === tableroSeleccionado,
  );

  const cantidadUnidades = Number(unidades);

  const materiales = useMemo(() => {
    if (!tableroSeleccionado) return [];

    const detalles = (bomQuery.data ?? []).filter(
      (item) => item.id_tablero === tableroSeleccionado,
    );

    const productos = new Map(
      (inventarioQuery.data ?? []).map((p) => [p.codigo, p]),
    );

    return detalles
      .map((item) => {
        const producto = productos.get(item.codigo);
        const disponible = Number(producto?.stock_actual ?? 0);
        const stockMinimo = Number(producto?.stock_minimo ?? 0);
        const requeridoPorTablero = Number(item.cantidad_requerida);
        const requeridoTotal = requeridoPorTablero * cantidadUnidades;
        const faltante = Math.max(0, requeridoTotal - disponible);
        const restante = Math.max(0, disponible - requeridoTotal);
        const suficiente =
          Boolean(producto?.activo) && disponible >= requeridoTotal;

        const proximoAgotarse =
          suficiente && restante > 0 && restante <= stockMinimo;

        return {
          codigo: item.codigo,
          descripcion: producto?.descripcion ?? "Producto no encontrado",
          unidad: producto?.unidad ?? "",
          disponible,
          stockMinimo,
          restante,
          requeridoPorTablero,
          requeridoTotal,
          faltante,
          existeProducto: Boolean(producto?.activo),
          suficiente,
          proximoAgotarse,
        };
      })
      .sort((a, b) => a.codigo - b.codigo);
  }, [
    bomQuery.data,
    inventarioQuery.data,
    tableroSeleccionado,
    cantidadUnidades,
  ]);

  const totalMateriales = materiales.length;
  const materialesInsuficientes = materiales.filter((m) => !m.suficiente);
  const materialesProximos = materiales.filter((m) => m.proximoAgotarse);
  const materialesSuficientes = materiales.filter((m) => m.suficiente);

  const puedeRegistrar =
    totalMateriales > 0 &&
    materialesInsuficientes.length === 0 &&
    Number.isInteger(cantidadUnidades) &&
    cantidadUnidades > 0 &&
    responsable.trim().length > 0 &&
    numeroOC.trim().length > 0 &&
    !guardando;

  const cargando =
    tablerosQuery.isLoading ||
    bomQuery.isLoading ||
    inventarioQuery.isLoading;

  const errorCarga =
    tablerosQuery.error || bomQuery.error || inventarioQuery.error;

  async function registrarSalida() {
    setMensaje("");
    setErrorRegistro("");

    if (!tableroSeleccionado || !tablero) {
      setErrorRegistro("Selecciona un tablero.");
      return;
    }

    if (!Number.isInteger(cantidadUnidades) || cantidadUnidades <= 0) {
      setErrorRegistro(
        "Ingresa una cantidad de tableros válida (número entero mayor que cero).",
      );
      return;
    }

    if (!responsable.trim()) {
      setErrorRegistro("Ingresa el nombre del responsable.");
      return;
    }

    if (!numeroOC.trim()) {
      setErrorRegistro("Ingresa el número de OC cliente u oferta PWT.");
      return;
    }

    if (materiales.length === 0) {
      setErrorRegistro("Este tablero no tiene materiales configurados en su BOM.");
      return;
    }

    if (materialesInsuficientes.length > 0) {
      setErrorRegistro("No hay existencias suficientes para todos los materiales.");
      return;
    }

    setGuardando(true);

    try {
      const observacionesCompletas = [
        `Número de OC cliente u oferta PWT: ${numeroOC.trim()}`,
        observaciones.trim(),
      ]
        .filter(Boolean)
        .join("\n");

      const { error } = await supabase.rpc("registrar_salida_tablero", {
        p_id_tablero: tableroSeleccionado,
        p_unidades: cantidadUnidades,
        p_responsable: responsable.trim(),
        p_observaciones: observacionesCompletas,
      });

      if (error) throw error;

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["v_inventario"] }),
        queryClient.invalidateQueries({ queryKey: ["movimientos"] }),
        queryClient.invalidateQueries({ queryKey: ["bom_detalle"] }),
      ]);

      setMensaje(
        `Salida registrada correctamente: ${cantidadUnidades} unidad(es) de ${tablero.nombre_tablero}.`,
      );
      setUnidades("1");
      setNumeroOC("");
      setObservaciones("");
    } catch (err) {
      setErrorRegistro(
        err instanceof Error
          ? err.message
          : "No se pudo registrar la salida del tablero.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold text-foreground md:text-5xl">
            Salidas por tablero
          </h1>
          <div className="mt-3 h-px w-16 bg-gold" />
        </div>

        <Button
          variant="outline"
          onClick={() => {
            tablerosQuery.refetch();
            bomQuery.refetch();
            inventarioQuery.refetch();
          }}
          disabled={cargando || guardando}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Actualizar datos
        </Button>
      </div>

      {errorCarga ? (
        <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
          <p className="font-semibold text-destructive">
            No se pudieron cargar los datos.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {errorCarga instanceof Error
              ? errorCarga.message
              : "Error desconocido"}
          </p>
        </div>
      ) : cargando ? (
        <div className="mt-8 rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
          <Loader2 className="mx-auto h-7 w-7 animate-spin" />
          <p className="mt-3 text-sm">Cargando tableros y materiales...</p>
        </div>
      ) : tablerosQuery.data?.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-border bg-card p-8 text-center">
          <Package className="mx-auto h-9 w-9 text-muted-foreground" />
          <p className="mt-3 font-semibold">No hay tableros activos.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Primero debes configurar un tablero desde Administración.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-soft md:p-7">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-semibold">Datos de fabricación</h2>
                  <p className="text-xs text-muted-foreground">
                    Define el tablero y la cantidad a fabricar.
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Tablero
                  </label>
                  <select
                    value={tableroSeleccionado}
                    onChange={(e) => {
                      setTableroId(e.target.value);
                      setMensaje("");
                      setErrorRegistro("");
                    }}
                    disabled={guardando}
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Ninguno</option>
                    {tablerosQuery.data?.map((t) => (
                      <option key={t.id_tablero} value={t.id_tablero}>
                        {t.nombre_tablero}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Cantidad de tableros
                  </label>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    value={unidades}
                    onChange={(e) => {
                      setUnidades(e.target.value);
                      setMensaje("");
                      setErrorRegistro("");
                    }}
                    disabled={guardando}
                    placeholder="Ej. 2"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Responsable
                  </label>
                  <Input
                    value={responsable}
                    onChange={(e) => setResponsable(e.target.value)}
                    disabled={guardando}
                    placeholder="Nombre del responsable"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Número de OC 
                    <span className="ml-1 text-destructive">*</span>
                  </label>
                  <Input
                    value={numeroOC}
                    onChange={(e) => {
                      setNumeroOC(e.target.value);
                      setMensaje("");
                      setErrorRegistro("");
                    }}
                    disabled={guardando}
                    placeholder="Ej. OC-12345 o PWT-123"
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    Ingresa el número de orden de compra o de la oferta del
                    cliente.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Observaciones
                  </label>
                  <Textarea
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    disabled={guardando}
                    placeholder="Información adicional (opcional)"
                    rows={3}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-soft md:p-7">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold">Resumen de materiales</h2>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                  {totalMateriales} materiales
                </span>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-xl bg-muted/50 p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">Suficientes</p>
                  <p className="mt-1 text-2xl font-semibold text-primary">
                    {materialesSuficientes.length}
                  </p>
                </div>

                <div className="rounded-xl bg-muted/50 p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">Faltantes</p>
                  <p className="mt-1 text-2xl font-semibold text-destructive">
                    {materialesInsuficientes.length}
                  </p>
                </div>

                <div className="rounded-xl bg-muted/50 p-3 sm:p-4">
                  <p className="text-xs text-muted-foreground">
                    Próximos a acabarse
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-amber-600">
                    {materialesProximos.length}
                  </p>
                </div>
              </div>

              {!tableroSeleccionado ? (
                <div className="mt-5 rounded-xl border border-border p-5 text-center text-sm text-muted-foreground">
                  Selecciona un tablero para consultar sus materiales.
                </div>
              ) : totalMateriales === 0 ? (
                <div className="mt-5 rounded-xl border border-border p-5 text-center text-sm text-muted-foreground">
                  Este tablero todavía no tiene materiales en su BOM.
                </div>
              ) : materialesInsuficientes.length === 0 ? (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-primary">
                      Existencias suficientes
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Hay existencias para realizar esta fabricación.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  <div>
                    <p className="text-sm font-semibold text-destructive">
                      No hay material suficiente
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Debes reponer los materiales faltantes antes de registrar
                      esta salida.
                    </p>
                  </div>
                </div>
              )}
            </section>
          </div>

          {totalMateriales > 0 && (
            <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
              <div className="border-b border-border px-5 py-4">
                <h2 className="font-semibold">Detalle de materiales</h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Material</th>
                      <th className="px-3 py-3 text-right">Por tablero</th>
                      <th className="px-3 py-3 text-right">Requerido</th>
                      <th className="px-3 py-3 text-right">Disponible</th>
                      <th className="px-4 py-3 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materiales.map((m) => (
                      <tr
                        key={m.codigo}
                        className="border-t border-border/60 hover:bg-muted/20"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-foreground">
                            {m.descripcion}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Código {m.codigo}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          {m.requeridoPorTablero} {m.unidad}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                          {m.requeridoTotal} {m.unidad}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          {m.disponible} {m.unidad}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!m.suficiente ? (
                            <span className="inline-flex rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">
                              Faltan {m.faltante} {m.unidad}
                            </span>
                          ) : m.proximoAgotarse ? (
                            <span className="inline-flex rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700">
                              Próximo a acabarse
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                              Disponible
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {errorRegistro && (
            <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              {errorRegistro}
            </div>
          )}

          {mensaje && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <p>{mensaje}</p>
            </div>
          )}

          <div className="mt-6 flex flex-col items-end gap-3 border-t border-border pt-6">
            <Button
              onClick={registrarSalida}
              disabled={!puedeRegistrar}
              className="w-full sm:w-auto"
            >
              {guardando ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registrando salida...
                </>
              ) : (
                "Registrar salida"
              )}
            </Button>

            {!puedeRegistrar && !guardando && (
              <p className="text-right text-xs text-muted-foreground">
                Completa los datos y verifica que haya existencias suficientes
                para habilitar el registro.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
