
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { friendlyAuthError, toLoginEmail } from "@/lib/auth";
import hero from "@/assets/hero-inventario.jpg";
import logoEmpresa from "@/assets/logo-empresa.png";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión · INVENTARIO" },
      { name: "description", content: "Accede al sistema de inventario de materiales eléctricos para tableros solares." },
      { property: "og:title", content: "Iniciar sesión · INVENTARIO" },
      { property: "og:description", content: "Accede al sistema de inventario de materiales eléctricos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError("Escribe tu usuario y tu contraseña.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: toLoginEmail(identifier), password });
    setLoading(false);
    if (error) {
      setError(friendlyAuthError(error.message));
      return;
    }
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={hero} alt="Materiales eléctricos ordenados junto a un tablero solar" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="absolute bottom-12 left-12 max-w-sm text-primary-foreground">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">ENERGÍA SOLAR</p>
          <p className="mt-3 font-display text-3xl">POWERTEK SOLAR</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <form onSubmit={onSubmit} className="w-full max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="text-center">
            <div className="mx-auto flex h-50 w-50 items-center justify-center">
              <img
                src={logoEmpresa}
                alt="Logo de POWERTEK SOLAR"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="mt-5 text-4xl font-semibold tracking-[0.2em] text-foreground">
              INVENTARIO BOMBEO
            </h1>
            <div className="mx-auto mt-3 h-px w-12 bg-gold" />
            <p className="mt-4 text-sm text-muted-foreground">Inicia sesión para continuar</p>
          </div>

          <div className="mt-10 space-y-5">
            <div>
              <label htmlFor="identifier" className="text-sm font-medium text-foreground">Usuario o correo</label>
              <input
                id="identifier"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
                placeholder="admin o armador"
              />
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-medium text-foreground">Contraseña</label>
              <div className="relative mt-2">
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 pr-12 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-soft transition hover:bg-primary/90 disabled:opacity-70"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              Iniciar sesión
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
