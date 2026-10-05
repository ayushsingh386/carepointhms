import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, PageHeader } from "@/components/hms/ui";
import { Modal } from "@/components/hms/kit";
import { PatientForm } from "@/components/hms/patient-form";
import { age, can, fmtDate, supabase, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/patients/")({
  head: () => ({ meta: [{ title: "Patients — CarePoint HMS" }] }),
  component: Patients,
});

function Patients() {
  const { data: me } = useMe();
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const { data, refetch } = useSb(["patients", term], async () => {
    let qb = supabase.from("patients").select("*").order("created_at", { ascending: false }).limit(100);
    const t = term.trim().replace(/[,()]/g, "");
    if (t) qb = qb.or(`uhid.ilike.%${t}%,full_name.ilike.%${t}%,phone.ilike.%${t}%`);
    const { data, error } = await qb;
    if (error) throw error;
    return data;
  });
  return (
    <div>
      <PageHeader
        title="Patients"
        subtitle="Search by UHID, name or phone number"
        actions={can(me, "receptionist") && <Button onClick={() => setOpen(true)}><UserPlus className="mr-2 h-4 w-4" />Register patient</Button>}
      />
      <Input className="mb-4 max-w-md" placeholder="Search patients…" value={term} onChange={(e) => setTerm(e.target.value)} />
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="data-table">
          <thead><tr><th>UHID</th><th>Name</th><th>Age / Gender</th><th>Phone</th><th>Blood</th><th>Allergies</th><th>Registered</th></tr></thead>
          <tbody>
            {(data ?? []).map((p) => (
              <tr key={p.id}>
                <td className="font-mono text-xs">{p.uhid}</td>
                <td><Link to="/patients/$id" params={{ id: p.id }} className="font-medium text-primary hover:underline">{p.full_name}</Link></td>
                <td>{age(p.date_of_birth)} / {p.gender ?? "—"}</td>
                <td>{p.phone ?? "—"}</td>
                <td>{p.blood_group ?? "—"}</td>
                <td className={p.allergies ? "text-destructive" : "text-muted-foreground"}>{p.allergies ?? "None"}</td>
                <td>{fmtDate(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && data.length === 0 && <Empty>No patients match your search</Empty>}
      </div>
      <Modal open={open} onOpenChange={setOpen} title="Register patient" wide>
        <PatientForm onDone={() => { setOpen(false); refetch(); }} />
      </Modal>
    </div>
  );
}
