import { signOut } from "./sign-out";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

export function NoRole() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
        <h1 className="text-3xl font-semibold text-foreground">Cuenta sin permisos</h1>
        <div className="mx-auto mt-3 h-px w-12 bg-gold" />
        <p className="mt-4 text-sm text-muted-foreground">
          Tu sesión es válida, pero esta cuenta todavía no tiene asignado el perfil ADMIN o ARMADOR. Pide al administrador que lo asigne.
        </p>
        <button onClick={() => signOut(qc, () => navigate({ to: "/auth", replace: true }))}
          className="mt-6 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
