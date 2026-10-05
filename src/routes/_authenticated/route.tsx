import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity, BedDouble, CalendarDays, ClipboardList, FileBarChart, FlaskConical, LayoutDashboard, LogOut, Pill, Receipt, ShieldCheck, Stethoscope, Users, UserCog,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, useMe, type AppRole } from "@/lib/hms";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: Shell,
});

type R = AppRole;
const NAV: { to: string; label: string; icon: any; roles: R[] }[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["receptionist", "doctor", "nurse", "lab_technician", "pharmacist", "billing"] },
  { to: "/patients", label: "Patients", icon: Users, roles: ["receptionist", "doctor", "nurse", "billing"] },
  { to: "/appointments", label: "Appointments", icon: CalendarDays, roles: ["receptionist", "doctor"] },
  { to: "/opd", label: "OPD Consultation", icon: Stethoscope, roles: ["doctor"] },
  { to: "/lab", label: "Laboratory", icon: FlaskConical, roles: ["lab_technician", "doctor"] },
  { to: "/pharmacy", label: "Pharmacy", icon: Pill, roles: ["pharmacist", "nurse"] },
  { to: "/ipd", label: "IPD & Beds", icon: BedDouble, roles: ["receptionist", "doctor", "nurse", "billing"] },
  { to: "/billing", label: "Billing", icon: Receipt, roles: ["billing", "receptionist"] },
  { to: "/doctors", label: "Doctors", icon: Activity, roles: ["receptionist"] },
  { to: "/reports", label: "Reports", icon: FileBarChart, roles: [] },
  { to: "/audit", label: "Audit Logs", icon: ClipboardList, roles: [] },
  { to: "/staff", label: "Staff & Roles", icon: UserCog, roles: [] },
];

function Shell() {
  const { data: me, isLoading } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  if (isLoading) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading workspace…</div>;
  if (!me || !me.is_active || me.roles.length === 0)
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="max-w-sm text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="mt-3 text-xl font-bold">Account not active</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your account is deactivated or has no role assigned. Contact your administrator.</p>
          <Button className="mt-4" variant="outline" onClick={signOut}>Sign out</Button>
        </div>
      </div>
    );

  const isAdmin = me.roles.includes("admin");
  const items = NAV.filter((n) => isAdmin || n.roles.some((r) => me.roles.includes(r)));

  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex items-center gap-2 px-5 py-5 font-display text-base font-extrabold text-sidebar-accent-foreground">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">+</span> CarePoint HMS
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {items.map((n) => (
            <Link
              key={n.to}
              to={n.to as any}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent"
              activeProps={{ className: "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" }}
            >
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4 text-sm">
          <div className="font-medium text-sidebar-accent-foreground">{me.full_name}</div>
          <div className="text-xs opacity-70">{me.roles.map((r) => ROLE_LABEL[r]).join(", ")}</div>
          <button onClick={signOut} className="mt-3 flex items-center gap-2 text-xs opacity-80 hover:opacity-100">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex items-center gap-2 overflow-x-auto border-b bg-card px-3 py-2 md:hidden">
          {items.map((n) => (
            <Link key={n.to} to={n.to as any} className="whitespace-nowrap rounded px-2 py-1 text-xs" activeProps={{ className: "bg-secondary font-semibold" }}>
              {n.label}
            </Link>
          ))}
          <button onClick={signOut} className="ml-auto text-xs text-muted-foreground">Sign out</button>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
