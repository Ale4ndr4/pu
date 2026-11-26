import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { fetchMyRole } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { NoRole } from "@/components/NoRole";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const role = await fetchMyRole(data.user.id);
    return { user: data.user, role };
  },
  component: Layout,
});

function Layout() {
  const { role } = Route.useRouteContext();
  if (!role) return <NoRole />;
  return (
    <AppShell role={role}>
      <Outlet />
    </AppShell>
  );
}
