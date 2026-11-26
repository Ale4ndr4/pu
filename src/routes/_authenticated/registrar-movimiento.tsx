
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  ImageOff,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/registrar-movimiento")({
  head: () => ({
    meta: [
      { title: "Registrar movimiento · INVENTARIO" },
      {
        name: "description",
        content: "Registra entradas y salidas de materiales eléctricos.",
      },
    ],
  }),
  component: RegistrarMovimientoPage,
});

function RegistrarMovimientoPage() {
  const queryClient = useQueryClient();

  const {
    data: productos = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["v_inventario"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_inventario")
        .select("*")
        .eq("activo", true)
        .order("codigo", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
  });

  const [tipo, setTipo] = useState<"ENTRADA" | "SALIDA">("ENTRADA");
  const [codigo, setCodigo] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [responsable, setResponsable] = useState("");
  const [ordenCompra, setOrdenCompra] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [errorGuardado, setErrorGuardado] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("todas");
  const [orden, setOrden] = useState<
    "codigo-asc" | "codigo-desc" | "categoria" | "alfabetico"
  >("codigo-asc");

  const categorias = useMemo(() => {
    return Array.from(
      new Set(
        productos
          .map((p) => p.categoria)
          .filter((categoria): categoria is string => Boolean(categoria)),
      ),
    ).sort((a, b) => a.localeCompare(b, "es"));
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    const filtrados = productos.filter((p) => {
      const coincideBusqueda =
        !termino ||
        String(p.codigo).toLowerCase().includes(termino) ||
        String(p.descripcion ?? "").toLowerCase().includes(termino);

      const coincideCategoria =
        categoriaFiltro === "todas" || p.categoria === categoriaFiltro;

      return coincideBusqueda && coincideCategoria;
    });

    return [...filtrados].sort((a, b) => {
      if (orden === "codigo-asc") {
        return Number(a.codigo) - Number(b.codigo);
      }

      if (orden === "codigo-desc") {
        return Number(b.codigo) - Number(a.codigo);
      }

      if (orden === "categoria") {
        return String(a.categoria ?? "").localeCompare(
          String(b.categoria ?? ""),
          "es",
        );
      }

      return String(a.descripcion ?? "").localeCompare(
        String(b.descripcion ?? ""),
        "es",
      );
    });
  }, [productos, busqueda, categoriaFiltro, orden]);

  const producto = productos.find((p) => String(p.codigo) === codigo);
  const stock = Number(producto?.stock_actual ?? 0);
  const cantidadNumero = Number(cantidad);

  const foto = producto?.foto_archivo
    ? supabase.storage
        .from("fotos-productos")
        .getPublicUrl(producto.foto_archivo).data.publicUrl
    : null;

  async function registrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensaje("");
    setErrorGuardado("");

    if (!producto) {
      setErrorGuardado("Selecciona un producto.");
      return;
    }

    if (!Number.isFinite(cantidadNumero) || cantidadNumero <= 0) {
      setErrorGuardado("Ingresa una cantidad mayor que cero.");
      return;
    }

    if (tipo === "SALIDA" && cantidadNumero > stock) {
      setErrorGuardado(
        `Stock insuficiente. Solo hay ${stock} ${producto.unidad ?? ""} disponibles.`,
      );
      return;
    }

    if (!responsable.trim()) {
      setErrorGuardado("Ingresa el nombre del responsable.");
      return;
    }

    if (tipo === "ENTRADA" && !ordenCompra.trim()) {
      setErrorGuardado("La orden de compra es obligatoria para las entradas.");
      return;
    }

    setGuardando(true);

    try {
      const { error } = await supabase.from("movimientos").insert({
        tipo: tipo === "ENTRADA" ? "Entrada" : "Salida",
        codigo: producto.codigo!,
        cantidad: cantidadNumero,
        responsable: responsable.trim(),
        orden_compra: tipo === "ENTRADA" ? ordenCompra.trim() : null,
        observaciones: observaciones.trim() || null,
      });

      if (error) throw error;

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["v_inventario"] }),
        queryClient.invalidateQueries({ queryKey: ["movimientos"] }),
      ]);

      setMensaje("Movimiento registrado correctamente.");
      setCodigo("");
      setCantidad("");
      setOrdenCompra("");
      setObservaciones("");
    } catch (err) {
      setErrorGuardado(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el movimiento.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-10 md:py-10">
      <div>
        <h1 className="text-4xl font-semibold text-foreground md:text-5xl">
          Registrar movimiento
        </h1>
        <div className="mt-3 h-px w-16 bg-gold" />
        <p className="mt-4 text-muted-foreground">
          Registra las entradas y salidas de materiales del inventario.
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-soft md:p-8">
        <form onSubmit={registrar} className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Tipo de movimiento
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTipo("ENTRADA");
                  setMensaje("");
                  setErrorGuardado("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border p-4 font-semibold transition ${
                  tipo === "ENTRADA"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <ArrowDownToLine className="h-5 w-5" />
                Entrada
              </button>

              <button
                type="button"
                onClick={() => {
                  setTipo("SALIDA");
                  setMensaje("");
                  setErrorGuardado("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border p-4 font-semibold transition ${
                  tipo === "SALIDA"
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <ArrowUpFromLine className="h-5 w-5" />
                Salida
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Producto
            </label>

            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por código o descripción..."
                  className="h-11 pl-9"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={categoriaFiltro}
                  onChange={(e) => setCategoriaFiltro(e.target.value)}
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="todas">Todas las categorías</option>
                  {categorias.map((categoria) => (
                    <option key={categoria} value={categoria}>
                      {categoria}
                    </option>
                  ))}
                </select>

                <select
                  value={orden}
                  onChange={(e) =>
                    setOrden(
                      e.target.value as
                        | "codigo-asc"
                        | "codigo-desc"
                        | "categoria"
                        | "alfabetico",
                    )
                  }
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="codigo-asc">Número: menor a mayor</option>
                  <option value="codigo-desc">Número: mayor a menor</option>
                  <option value="categoria">Categoría: A-Z</option>
                  <option value="alfabetico">Nombre: A-Z</option>
                </select>
              </div>

              {(busqueda || categoriaFiltro !== "todas" || orden !== "codigo-asc") && (
                <button
                  type="button"
                  onClick={() => {
                    setBusqueda("");
                    setCategoriaFiltro("todas");
                    setOrden("codigo-asc");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpiar filtros
                </button>
              )}

              <p className="text-xs text-muted-foreground">
                {productosFiltrados.length} productos encontrados
              </p>
            </div>

            <select
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              disabled={isLoading}
              className="mt-3 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
              required
            >
              <option value="">
                {isLoading
                  ? "Cargando productos..."
                  : "Selecciona un producto"}
              </option>

              {productosFiltrados.map((p) => (
                <option key={p.codigo} value={String(p.codigo)}>
                  {p.codigo} — {p.descripcion}
                </option>
              ))}
            </select>

            {error && (
              <p className="mt-2 text-sm text-destructive">
                No se pudieron cargar los productos: {error.message}
              </p>
            )}
          </div>

          {producto && (
            <div className="flex gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                {foto ? (
                  <img
                    src={foto}
                    alt={producto.descripcion ?? ""}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageOff className="h-8 w-8 text-muted-foreground" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Código {producto.codigo}
                </p>

                <p className="mt-1 font-semibold text-foreground">
                  {producto.descripcion}
                </p>

                <p className="mt-2 text-sm text-muted-foreground">
                  {producto.categoria} · Unidad: {producto.unidad}
                </p>

                <p className="mt-1 text-sm">
                  Stock actual: <strong>{stock} {producto.unidad}</strong>
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Cantidad
              </label>

              <Input
                type="number"
                min="0.01"
                step="any"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                placeholder="Ingresa la cantidad"
                required
              />

              {tipo === "SALIDA" && producto && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Máximo disponible: {stock} {producto.unidad}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Responsable
              </label>

              <Input
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
                placeholder="Nombre del responsable"
                required
              />
            </div>
          </div>

          {tipo === "ENTRADA" && (
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Orden de compra <span className="text-destructive">*</span>
              </label>

              <Input
                value={ordenCompra}
                onChange={(e) => setOrdenCompra(e.target.value)}
                placeholder="Número de orden de compra"
                required
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Observaciones
            </label>

            <Textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Información adicional (opcional)"
              rows={3}
            />
          </div>

          {errorGuardado && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {errorGuardado}
            </div>
          )}

          {mensaje && (
            <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm text-primary">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              {mensaje}
            </div>
          )}

          <div className="flex justify-end border-t border-border pt-5">
            <Button
              type="submit"
              disabled={guardando || isLoading || !producto}
            >
              {guardando ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                "Registrar movimiento"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
