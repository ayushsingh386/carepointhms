import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, PageHeader, Section, StatusBadge } from "@/components/hms/ui";
import { Modal, useAction, useDoctors } from "@/components/hms/kit";
import { can, money, supabase, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/doctors")({
  head: () => ({ meta: [{ title: "Doctors — CarePoint HMS" }] }),
  component: Doctors,
});

function Doctors() {
  const { data: me } = useMe();
  const isAdmin = can(me);
  const { data: doctors, refetch } = useDoctors();
  const { data: depts, refetch: rd } = useSb(["departments"], async () => (await supabase.from("departments").select("*").order("name")).data ?? []);
  const [edit, setEdit] = useState<any>(null);
  const [dept, setDept] = useState("");
  const { run, busy } = useAction();

  return (
    <div>
      <PageHeader title="Doctors & departments" subtitle="Doctor directory, specialities and consultation fees"
        actions={isAdmin && <Button onClick={() => setEdit({})}>Add doctor</Button>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="overflow-x-auto rounded-lg border bg-card lg:col-span-2">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Department</th><th>Specialization</th><th>Phone</th><th>Fee</th><th>Login</th><th>Status</th><th></th></tr></thead>
            <tbody>{doctors?.map((d) => (
              <tr key={d.id}>
                <td className="font-medium">{d.full_name}</td><td>{d.departments?.name}</td><td>{d.specialization}</td><td>{d.phone}</td><td>{money(d.consultation_fee)}</td>
                <td className="text-xs">{d.user_id ? "Linked" : <span className="text-muted-foreground">Not linked</span>}</td>
                <td><StatusBadge status={d.is_active ? "available" : "cancelled"} /></td>
                <td>{isAdmin && <Button size="sm" variant="ghost" onClick={() => setEdit(d)}>Edit</Button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <Section title="Departments">
          <ul className="mb-3 space-y-1 text-sm">{depts?.map((d: any) => <li key={d.id}>{d.name}</li>)}</ul>
          {isAdmin && (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(async () => { const { error } = await supabase.from("departments").insert({ name: dept }); if (error) throw error; }, "Department added").then(() => { setDept(""); rd(); }); }}>
              <Input placeholder="New department" value={dept} onChange={(e) => setDept(e.target.value)} required />
              <Button disabled={busy}>Add</Button>
            </form>
          )}
        </Section>
      </div>
      <Modal open={!!edit} onOpenChange={() => setEdit(null)} title={edit?.id ? "Edit doctor" : "Add doctor"}>
        {edit && <DoctorForm doc={edit} depts={depts ?? []} onDone={() => { setEdit(null); refetch(); }} />}
      </Modal>
    </div>
  );
}

function DoctorForm({ doc, depts, onDone }: { doc: any; depts: any[]; onDone: () => void }) {
  const [f, setF] = useState({
    full_name: doc.full_name ?? "", department_id: doc.department_id ?? "", specialization: doc.specialization ?? "",
    phone: doc.phone ?? "", consultation_fee: String(doc.consultation_fee ?? 500), is_active: doc.is_active ?? true,
  });
  const { run, busy } = useAction();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      const row = { ...f, department_id: f.department_id || null, consultation_fee: Number(f.consultation_fee) };
      run(async () => {
        const { error } = doc.id ? await supabase.from("doctors").update(row).eq("id", doc.id) : await supabase.from("doctors").insert(row);
        if (error) throw error;
      }, "Doctor saved").then((ok) => ok && onDone());
    }}>
      <Field label="Full name"><Input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
      <Field label="Department">
        <select className="native-select" value={f.department_id} onChange={(e) => setF({ ...f, department_id: e.target.value })}>
          <option value="">—</option>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </Field>
      <Field label="Specialization"><Input value={f.specialization} onChange={(e) => setF({ ...f, specialization: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Phone"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Consultation fee (₹)"><Input type="number" min={0} value={f.consultation_fee} onChange={(e) => setF({ ...f, consultation_fee: e.target.value })} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> Active</label>
      <div className="flex justify-end"><Button disabled={busy}>Save</Button></div>
    </form>
  );
}
