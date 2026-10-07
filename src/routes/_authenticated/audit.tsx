import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Empty, PageHeader, StatusBadge } from "@/components/hms/ui";
import { fmtDateTime, label, supabase, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/audit")({
  head: () => ({ meta: [{ title: "Audit logs — CarePoint HMS" }] }),
  component: Audit,
});

const ENTITIES = ["patients", "appointments", "consultations", "vitals", "prescriptions", "lab_orders", "medicines", "admissions", "nursing_notes", "discharges", "invoices", "payments", "doctors"];

function Audit() {
  const [entity, setEntity] = useState("");
  const { data } = useSb(["audit", entity], async () => {
    let qb = supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(300);
    if (entity) qb = qb.eq("entity", entity);
    const [{ data, error }, { data: profiles }] = await Promise.all([qb, supabase.from("profiles").select("id, full_name")]);
    if (error) throw error;
    const names = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.full_name]));
    return (data ?? []).map((r) => ({ ...r, who: r.user_id ? names[r.user_id] ?? "Unknown" : "System" }));
  });
  return (
    <div>
      <PageHeader title="Audit logs" subtitle="Read-only record of critical operations" />
      <select className="native-select mb-4 w-56" value={entity} onChange={(e) => setEntity(e.target.value)}>
        <option value="">All records</option>{ENTITIES.map((e) => <option key={e} value={e}>{label(e)}</option>)}
      </select>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="data-table">
          <thead><tr><th>Time</th><th>User</th><th>Role</th><th>Action</th><th>Record</th><th>Status</th><th>Record ID</th></tr></thead>
          <tbody>{(data ?? []).map((r) => (
            <tr key={r.id}><td className="whitespace-nowrap">{fmtDateTime(r.created_at)}</td><td>{r.who}</td><td>{label(r.user_role)}</td><td><StatusBadge status={r.action} /></td><td>{label(r.entity)}</td><td>{label(r.details)}</td><td className="font-mono text-xs text-muted-foreground">{r.entity_id?.slice(0, 8)}</td></tr>
          ))}</tbody>
        </table>
        {data && data.length === 0 && <Empty>No audit entries</Empty>}
      </div>
    </div>
  );
}
