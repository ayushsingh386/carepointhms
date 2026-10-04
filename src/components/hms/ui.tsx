import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { label } from "@/lib/hms";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONE: Record<string, "success" | "warning" | "info" | "danger" | "muted" | "secondary"> = {
  scheduled: "info", checked_in: "secondary", waiting: "warning", in_consultation: "warning", completed: "success",
  cancelled: "muted", no_show: "danger",
  ordered: "info", sample_collected: "secondary", processing: "warning",
  available: "success", occupied: "danger", maintenance: "muted",
  unpaid: "danger", partially_paid: "warning", paid: "success",
  pending: "warning", dispensed: "success",
  requested: "warning", admitted: "info", discharged: "success",
  created: "success", updated: "info", deleted: "danger",
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  return <Badge variant={TONE[status ?? ""] ?? "secondary"}>{label(status)}</Badge>;
}

export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-lg border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {actions}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{children}</div>;
}

export function Field({ label: l, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="field-label">{l}</span>
      {children}
    </label>
  );
}

export function Stat({ label: l, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {l}
        <span className="text-primary">{icon}</span>
      </div>
      <div className="mt-2 font-display text-2xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function Loading() {
  return <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>;
}
