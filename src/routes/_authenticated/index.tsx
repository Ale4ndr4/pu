
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { navItems } from "@/components/nav-items";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "INVENTARIO · Panel principal" },
      { name: "description", content: "Accesos rápidos al sistema de inventario." },
      { property: "og:title", content: "INVENTARIO" },
      { property: "og:description", content: "Panel principal de inventario." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Index,
});

const modules: Record<
  string,
  { description: string; color: string }
> = {
  "/registrar-movimiento": {
    description: "Registra entradas y salidas de materiales.",
    color: "bg-[#E8EEDC] text-[#526B50]",
  },
  "/inventario": {
    description: "Consulta existencias y disponibilidad.",
    color: "bg-[#F4EFD9] text-[#927B32]",
  },
  "/historial": {
    description: "Revisa los movimientos registrados.",
    color: "bg-[#E5EDF1] text-[#58798D]",
  },
  "/salidas-por-tablero": {
    description: "Consulta los materiales requeridos por tablero.",
    color: "bg-[#EAEDE4] text-[#687653]",
  },
};

function Index() {
  const cards = navItems.filter((item) => item.url !== "/");

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 md:px-10 md:py-12">
      <header className="mb-9 md:mb-12">
        <div className="mb-3 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#A5AD55]" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Panel principal
          </span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
          Hola, ¿qué te gustaría hacer?
        </h1>
      </header>

      <section>
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-foreground">
            Accesos rápidos
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
          {cards.map((item) => {
            const details = modules[item.url];

            return (
              <Link
                key={item.url}
                to={item.url}
                className="group relative flex min-h-[150px] items-center gap-5 overflow-hidden rounded-2xl border border-border/80 bg-card p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#A5AD55]/60 hover:shadow-lg md:p-7"
              >
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                    details?.color ?? "bg-muted text-foreground"
                  }`}
                >
                  <item.icon className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-semibold text-foreground transition-colors group-hover:text-[#526B50] md:text-xl">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {details?.description ?? ""}
                  </p>
                </div>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted/70 transition-all group-hover:bg-[#E8EEDC] group-hover:text-[#526B50]">
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
