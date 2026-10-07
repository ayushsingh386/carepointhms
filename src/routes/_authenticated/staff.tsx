import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, PageHeader, StatusBadge } from "@/components/hms/ui";
import { Modal, useAction, useDoctors } from "@/components/hms/kit";
import { ROLE_LABEL, fmtDate, supabase, useMe, useSb, type AppRole } from "@/lib/hms";
import { createStaff, setStaffActive } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/staff")({
  head: () => ({ meta: [{ title: "Staff & roles — CarePoint HMS" }] }),
  component: Staff,
});

function Staff() {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const toggleFn = useServerFn(setStaffActive);
  const { run, busy } = useAction();
  const { data, refetch } = useSb(["staff"], async () => {
    const [{ data: p }, { data: r }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    return (p ?? []).map((x) => ({ ...x, roles: (r ?? []).filter((y) => y.user_id === x.id).map((y) => y.role) }));
  });
  if (me && !me.roles.includes("admin")) return <p className="text-sm text-muted-foreground">Only administrators can manage staff.</p>;
  return (
    <div>
      <PageHeader title="Staff & roles" subtitle="Create accounts, assign roles and deactivate access" actions={<Button onClick={() => setOpen(true)}>Add staff member</Button>} />
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Added</th><th>Status</th><th></th></tr></thead>
          <tbody>{data?.map((s) => (
            <tr key={s.id}>
              <td className="font-medium">{s.full_name}</td><td>{s.email}</td><td>{s.roles.map((r: AppRole) => ROLE_LABEL[r]).join(", ")}</td><td>{fmtDate(s.created_at)}</td>
              <td><StatusBadge status={s.is_active ? "available" : "cancelled"} /></td>
              <td className="text-right">{s.id !== me?.id && (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => toggleFn({ data: { user_id: s.id, active: !s.is_active } }), s.is_active ? "Account deactivated" : "Account reactivated").then(() => refetch())}>
                  {s.is_active ? "Deactivate" : "Activate"}
                </Button>
              )}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <Modal open={open} onOpenChange={setOpen} title="Add staff member">
        <StaffForm onDone={() => { setOpen(false); refetch(); }} />
      </Modal>
    </div>
  );
}

function StaffForm({ onDone }: { onDone: () => void }) {
  const createFn = useServerFn(createStaff);
  const { data: doctors } = useDoctors();
  const [f, setF] = useState({ full_name: "", email: "", password: "", role: "receptionist" as AppRole, doctor_id: "" });
  const { run, busy } = useAction();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      run(() => createFn({ data: { full_name: f.full_name, email: f.email, password: f.password, role: f.role, doctor_id: f.role === "doctor" && f.doctor_id ? f.doctor_id : null } }), "Staff account created").then((ok) => { if (ok) onDone(); });
    }}>
      <Field label="Full name"><Input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
      <Field label="Email"><Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Temporary password (min 8)"><Input type="text" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      <Field label="Role">
        <select className="native-select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as AppRole })}>
          {(Object.keys(ROLE_LABEL) as AppRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </Field>
      {f.role === "doctor" && (
        <Field label="Link to doctor profile">
          <select className="native-select" value={f.doctor_id} onChange={(e) => setF({ ...f, doctor_id: e.target.value })}>
            <option value="">— none —</option>{doctors?.filter((d) => !d.user_id).map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
          </select>
        </Field>
      )}
      <div className="flex justify-end"><Button disabled={busy}>Create account</Button></div>
    </form>
  );
}
