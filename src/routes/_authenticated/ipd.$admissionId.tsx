import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Empty, Field, Loading, PageHeader, Section, StatusBadge } from "@/components/hms/ui";
import { useAction } from "@/components/hms/kit";
import { can, fmtDate, fmtDateTime, money, supabase, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/ipd/$admissionId")({
  head: () => ({ meta: [{ title: "Admission — CarePoint HMS" }] }),
  component: Admission,
});

function Admission() {
  const { admissionId } = Route.useParams();
  const { data: me } = useMe();
  const { run, busy } = useAction();
  const { data, refetch } = useSb(["admission", admissionId], async () => {
    const { data: a, error } = await supabase.from("admissions").select("*, patients(*), doctors(full_name), wards(name), beds(room, bed_number)").eq("id", admissionId).single();
    if (error) throw error;
    const [vit, notes, dis, rx, bal] = await Promise.all([
      supabase.from("vitals").select("*").eq("admission_id", admissionId).order("created_at", { ascending: false }),
      supabase.from("nursing_notes").select("*").eq("admission_id", admissionId).order("created_at", { ascending: false }),
      supabase.from("discharges").select("*").eq("admission_id", admissionId).maybeSingle(),
      supabase.from("prescriptions").select("id, rx_number, status").eq("patient_id", a.patient_id).eq("status", "pending").gte("created_at", a.created_at),
      supabase.rpc("patient_balance", { _patient: a.patient_id }),
    ]);
    return { a: a as any, vit: vit.data ?? [], notes: notes.data ?? [], dis: dis.data, pendingRx: rx.data ?? [], balance: Number(bal.data ?? 0) };
  });
  const [v, setV] = useState({ blood_pressure: "", pulse: "", temperature: "", spo2: "", respiratory_rate: "", weight: "" });
  const [note, setNote] = useState("");
  const [d, setD] = useState({ final_diagnosis: "", hospital_course: "", treatment_provided: "", medicines: "", follow_up_instructions: "", follow_up_date: "" });

  if (!data) return <Loading />;
  const { a } = data;
  const active = a.status === "admitted";
  const n = (s: string) => (s === "" ? null : Number(s));
  const billedOk = a.billing_authorized || (a.bed_billed_until && new Date(a.bed_billed_until).getTime() >= Date.now() - 86400000);
  const checks = [
    { ok: !!data.dis, label: "Doctor discharge summary completed" },
    { ok: a.billing_authorized || (billedOk && data.balance <= 0), label: a.billing_authorized ? "Billing authorized by billing staff" : `Billing cleared (balance ${money(data.balance)})` },
    { ok: data.pendingRx.length === 0, label: "Pharmacy clearance (no undispensed prescriptions)" },
  ];

  return (
    <div>
      <PageHeader title={a.patients.full_name}
        subtitle={`${a.patients.uhid} · ${a.wards?.name ?? "—"} ${a.beds ? `${a.beds.room}-${a.beds.bed_number}` : ""} · ${a.doctors?.full_name} · admitted ${fmtDateTime(a.admitted_at)}`}
        actions={<><StatusBadge status={a.status} /><Button variant="outline" size="sm" asChild><Link to="/patients/$id" params={{ id: a.patient_id }}>Patient profile</Link></Button></>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Vitals">
            {active && can(me, "nurse", "doctor") && (
              <form className="mb-4 grid grid-cols-3 gap-2 md:grid-cols-7" onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  const { error } = await supabase.from("vitals").insert({ patient_id: a.patient_id, admission_id: a.id, blood_pressure: v.blood_pressure || null, pulse: n(v.pulse), temperature: n(v.temperature), spo2: n(v.spo2), respiratory_rate: n(v.respiratory_rate), weight: n(v.weight) });
                  if (error) throw error;
                }, "Vitals recorded").then((ok) => { if (ok) { setV({ blood_pressure: "", pulse: "", temperature: "", spo2: "", respiratory_rate: "", weight: "" }); refetch(); } });
              }}>
                {([["blood_pressure", "BP"], ["pulse", "Pulse"], ["temperature", "Temp"], ["spo2", "SpO2"], ["respiratory_rate", "RR"], ["weight", "Wt"]] as const).map(([k, l]) => (
                  <Input key={k} placeholder={l} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
                ))}
                <Button disabled={busy}>Record</Button>
              </form>
            )}
            {data.vit.length === 0 ? <Empty>No vitals yet</Empty> : (
              <table className="data-table"><thead><tr><th>Time</th><th>BP</th><th>Pulse</th><th>Temp</th><th>SpO2</th><th>RR</th><th>Wt</th></tr></thead>
                <tbody>{data.vit.map((x: any) => <tr key={x.id}><td>{fmtDateTime(x.created_at)}</td><td>{x.blood_pressure ?? "—"}</td><td>{x.pulse ?? "—"}</td><td>{x.temperature ?? "—"}</td><td>{x.spo2 ?? "—"}</td><td>{x.respiratory_rate ?? "—"}</td><td>{x.weight ?? "—"}</td></tr>)}</tbody></table>
            )}
          </Section>
          <Section title="Nursing notes">
            {active && can(me, "nurse", "doctor") && (
              <form className="mb-4 flex gap-2" onSubmit={(e) => {
                e.preventDefault();
                run(async () => { const { error } = await supabase.from("nursing_notes").insert({ admission_id: a.id, patient_id: a.patient_id, note }); if (error) throw error; }, "Note added").then((ok) => { if (ok) { setNote(""); refetch(); } });
              }}>
                <Input required placeholder="Add a nursing note" value={note} onChange={(e) => setNote(e.target.value)} />
                <Button disabled={busy}>Add</Button>
              </form>
            )}
            {data.notes.length === 0 ? <Empty>No notes yet</Empty> : <ul className="space-y-2 text-sm">{data.notes.map((x: any) => <li key={x.id}><span className="font-mono text-xs text-muted-foreground">{fmtDateTime(x.created_at)}</span> — {x.note}</li>)}</ul>}
          </Section>
          <Section title="Discharge summary" actions={data.dis && <Link to="/discharge/$admissionId" params={{ admissionId: a.id }} className="text-xs text-primary">Print summary</Link>}>
            {data.dis ? (
              <dl className="grid gap-2 text-sm">
                <div><dt className="text-muted-foreground">Final diagnosis</dt><dd>{data.dis.final_diagnosis}</dd></div>
                <div><dt className="text-muted-foreground">Hospital course</dt><dd>{data.dis.hospital_course ?? "—"}</dd></div>
                <div><dt className="text-muted-foreground">Follow-up</dt><dd>{data.dis.follow_up_instructions ?? "—"} {data.dis.follow_up_date && `· ${fmtDate(data.dis.follow_up_date)}`}</dd></div>
              </dl>
            ) : active && can(me, "doctor") ? (
              <form className="grid gap-3" onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  const { error } = await supabase.from("discharges").insert({ admission_id: a.id, patient_id: a.patient_id, doctor_id: a.doctor_id, ...Object.fromEntries(Object.entries(d).map(([k, x]) => [k, x || null])) as any });
                  if (error) throw error;
                }, "Discharge summary saved").then(() => refetch());
              }}>
                <Field label="Final diagnosis *"><Input required value={d.final_diagnosis} onChange={(e) => setD({ ...d, final_diagnosis: e.target.value })} /></Field>
                <Field label="Hospital course"><Textarea rows={2} value={d.hospital_course} onChange={(e) => setD({ ...d, hospital_course: e.target.value })} /></Field>
                <Field label="Treatment provided"><Textarea rows={2} value={d.treatment_provided} onChange={(e) => setD({ ...d, treatment_provided: e.target.value })} /></Field>
                <Field label="Discharge medicines"><Textarea rows={2} value={d.medicines} onChange={(e) => setD({ ...d, medicines: e.target.value })} /></Field>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Follow-up instructions"><Input value={d.follow_up_instructions} onChange={(e) => setD({ ...d, follow_up_instructions: e.target.value })} /></Field>
                  <Field label="Follow-up date"><Input type="date" value={d.follow_up_date} onChange={(e) => setD({ ...d, follow_up_date: e.target.value })} /></Field>
                </div>
                <div className="flex justify-end"><Button disabled={busy}>Save summary</Button></div>
              </form>
            ) : <Empty>Awaiting doctor's discharge summary</Empty>}
          </Section>
        </div>
        <div className="space-y-6">
          <Section title="Admission details">
            <div className="space-y-1 text-sm">
              <div>Reason: {a.reason ?? "—"}</div><div>Diagnosis: {a.diagnosis ?? "—"}</div>
              <div className={a.patients.allergies ? "text-destructive" : ""}>Allergies: {a.patients.allergies ?? "None"}</div>
              {a.discharged_at && <div>Discharged: {fmtDateTime(a.discharged_at)}</div>}
            </div>
          </Section>
          {active && (
            <Section title="Discharge checklist">
              <ul className="space-y-2 text-sm">{checks.map((c) => <li key={c.label} className="flex gap-2"><span className={c.ok ? "text-success" : "text-destructive"}>{c.ok ? "✓" : "✗"}</span>{c.label}</li>)}</ul>
              <div className="mt-4 flex flex-col gap-2">
                {can(me, "billing") && !a.billing_authorized && (
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => run(async () => { const { error } = await supabase.rpc("authorize_discharge_billing", { _admission: a.id }); if (error) throw error; }, "Billing authorized").then(() => refetch())}>Authorize billing for discharge</Button>
                )}
                {can(me, "billing", "receptionist") && <Button variant="outline" size="sm" asChild><Link to="/billing">Go to billing</Link></Button>}
                {can(me, "doctor", "receptionist") && (
                  <Button disabled={busy} onClick={() => run(async () => { const { error } = await supabase.rpc("discharge_patient", { _admission: a.id }); if (error) throw error; }, "Patient discharged, bed released").then(() => refetch())}>Discharge patient</Button>
                )}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
