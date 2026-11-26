
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { navItems } from "./nav-items";
import { signOut } from "./sign-out";
import { roleLabel, type AppRole } from "@/lib/auth";
import logoEmpresa from "@/assets/logo-empresa.png";

export function AppShell({ children, role }: { children: ReactNode; role: AppRole }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();
  const qc = useQueryClient();

  const isHome = path === "/";
  const activeItem = navItems.find((item) => item.url === path);

  const onSignOut = () =>
    signOut(qc, () => navigate({ to: "/auth", replace: true }));

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* MENÚ LATERAL DESPLEGABLE */}
      <aside className="sticky top-0 z-40 hidden h-screen w-16 shrink-0 lg:block">
        <div className="group/sidebar absolute left-0 top-0 flex h-screen w-16 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-sm transition-[width] duration-300 ease-in-out hover:w-[260px] focus-within:w-[260px]">
          {/* LOGO */}
          <div className="flex h-[105px] shrink-0 items-center border-b border-sidebar-border px-4">
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <img
                src={logoEmpresa}
                alt="Logo de la empresa"
                className="h-10 w-10 shrink-0 object-contain"
              />

              <div className="flex min-w-0 flex-col leading-none">
                <span className="whitespace-nowrap font-display text-[23px] font-semibold tracking-[0.12em] opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100">
                  INVENTARIO
                </span>
                <span className="mt-1 whitespace-nowrap font-display text-[23px] font-semibold tracking-[0.12em] opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100">
                  SOLAR
                </span>
              </div>
            </Link>
          </div>

          {/* DESCRIPCIÓN */}
          <div className="shrink-0 overflow-hidden px-5 pt-4 opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100">
            <p className="whitespace-nowrap text-xs text-sidebar-foreground/60">
              TABLEROS DE BOMBEO SOLAR
            </p>
          </div>

          {/* NAVEGACIÓN */}
          <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-3">
            <p className="mb-3 hidden whitespace-nowrap px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/45 group-hover/sidebar:block group-focus-within/sidebar:block">
              Menú principal
            </p>

            {navItems.map((item) => {
              const active = path === item.url;

              return (
                <Link
                  key={item.url}
                  to={item.url}
                  title={item.title}
                  className={`flex h-11 items-center justify-center gap-3 rounded-xl px-3 transition-all duration-200 group-hover/sidebar:justify-start group-focus-within/sidebar:justify-start ${
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  }`}
                >
                  <item.icon
                    className={`h-[19px] w-[19px] shrink-0 ${
                      active ? "text-gold" : ""
                    }`}
                  />
                  <span className="hidden overflow-hidden whitespace-nowrap text-[13px] font-medium group-hover/sidebar:block group-focus-within/sidebar:block">
                    {item.title}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* PERFIL Y CERRAR SESIÓN */}
          <div className="shrink-0 border-t border-sidebar-border p-3">
            <div className="flex h-12 items-center justify-center gap-3 rounded-xl px-2 group-hover/sidebar:justify-between group-focus-within/sidebar:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-semibold text-gold">
                  {roleLabel[role].charAt(0)}
                </span>
                <div className="hidden min-w-0 group-hover/sidebar:block group-focus-within/sidebar:block">
                  <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/50">
                    Sesión activa
                  </p>
                  <p className="truncate text-sm font-semibold text-gold">
                    {roleLabel[role]}
                  </p>
                </div>
              </div>

              <button
                onClick={onSignOut}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="hidden shrink-0 rounded-lg p-2 text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground group-hover/sidebar:block group-focus-within/sidebar:block"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>

              <button
                onClick={onSignOut}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="rounded-lg p-2 text-sidebar-foreground/70 hover:bg-sidebar-accent group-hover/sidebar:hidden group-focus-within/sidebar:hidden"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* CONTENIDO */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md lg:hidden">
          <div className="flex w-12 items-center">
            {!isHome && (
              <button
                onClick={() => navigate({ to: "/" })}
                aria-label="Volver al inicio"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground hover:bg-muted"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
          </div>

          <Link
            to="/"
            className="whitespace-nowrap font-display text-[19px] font-semibold tracking-[0.13em] text-foreground"
          >
            INVENTARIO
          </Link>

          <div className="flex w-12 justify-end">
            <button
              onClick={onSignOut}
              aria-label="Cerrar sesión"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </button>
          </div>
        </header>

        <div className="hidden h-12 items-center border-b border-border/60 bg-background px-8 lg:flex">
          {!isHome && (
            <button
              onClick={() => navigate({ to: "/" })}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al inicio
            </button>
          )}

          {isHome && (
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground/60">
              Panel de gestión
            </span>
          )}

          {!isHome && activeItem && (
            <span className="ml-auto text-xs text-muted-foreground">
              {activeItem.title}
            </span>
          )}
        </div>

        <main className="min-w-0 flex-1 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

      {/* MENÚ INFERIOR PARA CELULAR */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        {navItems.map((item) => {
          const active = path === item.url;

          return (
            <Link
              key={item.url}
              to={item.url}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 py-2.5 ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon className="h-[19px] w-[19px]" />
              <span className="max-w-full truncate px-0.5 text-[10px] font-medium">
                {item.short}
              </span>
              <span
                className={`h-[2px] w-5 rounded-full ${
                  active ? "bg-gold" : "bg-transparent"
                }`}
              />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-7 md:px-10 md:py-9">
      <h1 className="text-[30px] font-semibold leading-tight tracking-tight text-foreground md:text-[42px]">
        {title}
      </h1>
      <div className="mt-3 h-[2px] w-10 rounded-full bg-gold" />
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
        {description}
      </p>
      <div className="mt-8 rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">
        Esta sección se conectará a los datos existentes en la próxima etapa.
      </div>
    </div>
  );
}
