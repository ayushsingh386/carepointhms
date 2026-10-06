import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, Field, PageHeader, Section, StatusBadge } from "@/components/hms/ui";
import { Modal, PatientPicker, useAction, useDoctors } from "@/components/hms/kit";
import { can, cn_bed, fmtDateTime, supabase, useMe, useSb } from "@/components/hms/ipd-helpers";

export const Route = createFileRoute("/_authenticated/ipd/")({
  head: () => ({ meta: [{ title: "IPD & Beds — CarePoint HMS" }] }),
  component: Ipd,
});

function Ipd() {
  const { data: me } = useMe();
  const { data: doctors } = useDoctors();
  const [req, setReq] = useState(false);
  const [alloc, setAlloc] = useState<any>(null);
  const { data, refetch } = useSb(["ipd"], async () => {
    const [wards, beds, adm] = await Promise.all([
      supabase.from("wards").select("*").order("name"),
      supabase.from("beds").select("*").order("room").order("bed_number"),
      supabase.from("admissions").select("*, patients(full_name, uhid), doctors(full_name), wards(name), beds(room, bed_number)").in("status", ["requested", "admitted"]).order("created_at"),
    ]);
    return { wards: wards.data ?? [], beds: beds.data ?? [], adm: (adm.data ?? []) as any[] };
  });
  const beds = data?.beds ?? [];
  const occupant = (bedId: string) => data?.adm.find((a) => a.bed_id === bedId && a.status === "admitted");

  return (
    <div>
      <PageHeader title="IPD & beds" subtitle={`${beds.filter((b) => b.status === "available").length} available · ${beds.filter((b) => b.status === "occupied").length} occupied · ${beds.length} total`}
        actions={can(me, "receptionist", "doctor") && <Button onClick={() => setReq(true)}>New admission request</Button>} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Admission requests">
          {data?.adm.filter((a) => a.status === "requested").length === 0 ? <Empty>No pending requests</Empty> : (
            <table className="data-table"><tbody>{data?.adm.filter((a) => a.status === "requested").map((a) => (
              <tr key={a.id}>
                <td>{a.patients?.full_name}<div className="text-xs text-muted-foreground">{a.reason} · {a.doctors?.full_name} · prefers {a.wards?.name ?? "any ward"}</div></td>
                <td className="text-right">{can(me, "receptionist", "doctor", "nurse") && <Button size="sm" onClick={() => setAlloc(a)}>Allocate bed</Button>}</td>
              </tr>
            ))}</tbody></table>
          )}
        </Section>
        <Section title="Current admissions">
          {data?.adm.filter((a) => a.status === "admitted").length === 0 ? <Empty>No admitted patients</Empty> : (
            <table className="data-table"><tbody>{data?.adm.filter((a) => a.status === "admitted").map((a) => (
              <tr key={a.id}>
                <td><Link to="/ipd/$admissionId" params={{ admissionId: a.id }} className="font-medium text-primary">{a.patients?.full_name}</Link>
                  <div className="text-xs text-muted-foreground">{a.wards?.name} {a.beds?.room}-{a.beds?.bed_number} · since {fmtDateTime(a.admitted_at)}</div></td>
                <td className="text-right"><StatusBadge status={a.status} /></td>
              </tr>
            ))}</tbody></table>
          )}
        </Section>
      </div>

      <div className="mt-6 space-y-4">
        {data?.wards.map((w) => (
          <Section key={w.id} title={w.name}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {beds.filter((b) => b.ward_id === w.id).map((b) => {
                const occ = occupant(b.id);
                const body = (
                  <div className={cn_bed(b.status)}>
                    <div className="font-mono text-xs">{b.room}-{b.bed_number}</div>
                    <div className="truncate text-sm font-medium">{occ ? occ.patients?.full_name : b.status === "maintenance" ? "Maintenance" : "Available"}</div>
                  </div>
                );
                return occ ? <Link key={b.id} to="/ipd/$admissionId" params={{ admissionId: occ.id }}>{body}</Link> : <div key={b.id}>{body}</div>;
              })}
            </div>
          </Section>
        ))}
      </div>

      <Modal open={req} onOpenChange={setReq} title="Admission request">
        <RequestForm doctors={doctors ?? []} wards={data?.wards ?? []} onDone={() => { setReq(false); refetch(); }} />
      </Modal>
      <Modal open={!!alloc} onOpenChange={() => setAlloc(null)} title={`Allocate bed — ${alloc?.patients?.full_name ?? ""}`}>
        {alloc && <Allocate adm={alloc} beds={beds} wards={data?.wards ?? []} onDone={() => { setAlloc(null); refetch(); }} />}
      </Modal>
    </div>
  );
}

function RequestForm({ doctors, wards, onDone }: { doctors: any[]; wards: any[]; onDone: () => void }) {
  const [patient, setPatient] = useState<any>(null);
  const [f, setF] = useState({ doctor_id: "", reason: "", diagnosis: "", ward_id: "" });
  const { run, busy } = useAction();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      if (!patient) return;
      run(async () => {
        const { error } = await supabase.from("admissions").insert({ patient_id: patient.id, doctor_id: f.doctor_id, reason: f.reason || null, diagnosis: f.diagnosis || null, ward_id: f.ward_id || null });
        if (error) throw error;
      }, "Admission requested").then((ok) => ok && onDone());
    }}>
      <Field label="Patient"><PatientPicker value={patient} onChange={setPatient} /></Field>
      <Field label="Doctor">
        <select required className="native-select" value={f.doctor_id} onChange={(e) => setF({ ...f, doctor_id: e.target.value })}>
          <option value="">Select</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
        </select>
      </Field>
      <Field label="Reason"><Input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
      <Field label="Diagnosis"><Input value={f.diagnosis} onChange={(e) => setF({ ...f, diagnosis: e.target.value })} /></Field>
      <Field label="Ward">
        <select className="native-select" value={f.ward_id} onChange={(e) => setF({ ...f, ward_id: e.target.value })}>
          <option value="">Any</option>{wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </Field>
      <div className="flex justify-end"><Button disabled={busy || !patient}>Submit request</Button></div>
    </form>
  );
}

function Allocate({ adm, beds, wards, onDone }: { adm: any; beds: any[]; wards: any[]; onDone: () => void }) {
  const avail = beds.filter((b) => b.status === "available" && (!adm.ward_id || b.ward_id === adm.ward_id));
  const [bed, setBed] = useState(avail[0]?.id ?? "");
  const { run, busy } = useAction();
  const wardName = (id: string) => wards.find((w) => w.id === id)?.name;
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { const { error } = await supabase.rpc("admit_patient", { _admission: adm.id, _bed: bed }); if (error) throw error; }, "Patient admitted").then((ok) => ok && onDone()); }}>
      {avail.length === 0 ? <Empty>No available beds{adm.ward_id ? " in the requested ward" : ""}</Empty> : (
        <Field label="Available bed">
          <select className="native-select" value={bed} onChange={(e) => setBed(e.target.value)}>
            {avail.map((b) => <option key={b.id} value={b.id}>{wardName(b.ward_id)} · {b.room}-{b.bed_number}</option>)}
          </select>
        </Field>
      )}
      <div className="flex justify-end"><Button disabled={busy || !bed}>Admit patient</Button></div>
    </form>
  );
}
