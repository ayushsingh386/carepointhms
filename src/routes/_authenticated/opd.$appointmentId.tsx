import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Loading, PageHeader, Section, StatusBadge, Empty } from "@/components/hms/ui";
import { useAction } from "@/components/hms/kit";
import { age, fmtDate, supabase, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/opd/$appointmentId")({
  head: () => ({ meta: [{ title: "Consultation — CarePoint HMS" }] }),
  component: Consult,
});

type Item = { medicine_id: string; dosage: string; frequency: string; duration: string; instructions: string; quantity: string };
const blankItem = (): Item => ({ medicine_id: "", dosage: "1 tablet", frequency: "3 times/day", duration: "5 days", instructions: "After food", quantity: "15" });

function Consult() {
  const { appointmentId } = Route.useParams();
  const navigate = useNavigate();
  const { run, busy } = useAction();
  const { data } = useSb(["consult", appointmentId], async () => {
    const { data: a, error } = await supabase.from("appointments").select("*, patients(*), doctors(full_name)").eq("id", appointmentId).single();
    if (error) throw error;
    const pid = a.patient_id;
    const [cons, rx, labs, meds, tests, wards] = await Promise.all([
      supabase.from("consultations").select("*").eq("patient_id", pid).order("created_at", { ascending: false }).limit(5),
      supabase.from("prescriptions").select("*, prescription_items(*, medicines(name))").eq("patient_id", pid).order("created_at", { ascending: false }).limit(5),
      supabase.from("lab_orders").select("*, lab_tests(name)").eq("patient_id", pid).order("created_at", { ascending: false }).limit(10),
      supabase.from("medicines").select("id, name, stock_quantity, expiry_date").order("name"),
      supabase.from("lab_tests").select("*").order("name"),
      supabase.from("wards").select("*").order("name"),
    ]);
    return { a: a as any, cons: cons.data ?? [], rx: (rx.data ?? []) as any[], labs: (labs.data ?? []) as any[], meds: meds.data ?? [], tests: tests.data ?? [], wards: wards.data ?? [] };
  });

  const [c, setC] = useState({ chief_complaint: "", symptoms: "", examination: "", diagnosis: "", notes: "", treatment_plan: "", follow_up_date: "" });
  const [v, setV] = useState({ blood_pressure: "", pulse: "", temperature: "", spo2: "", respiratory_rate: "", weight: "" });
  const [items, setItems] = useState<Item[]>([]);
  const [tests, setTests] = useState<string[]>([]);
  const [admit, setAdmit] = useState(false);
  const [adm, setAdm] = useState({ reason: "", ward_id: "" });

  useEffect(() => {
    if (data && ["checked_in", "waiting", "scheduled"].includes(data.a.status)) {
      supabase.from("appointments").update({ status: "in_consultation" }).eq("id", appointmentId).then(() => {});
    }
  }, [data, appointmentId]);

  if (!data) return <Loading />;
  const { a } = data;
  const p = a.patients;
  const done = a.status === "completed";
  const n = (s: string) => (s === "" ? null : Number(s));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!c.diagnosis.trim()) return;
    run(async () => {
      const base = { patient_id: p.id, doctor_id: a.doctor_id };
      const { data: cons, error } = await supabase.from("consultations").insert({
        ...base, appointment_id: a.id, ...Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x || null])) as any,
      }).select("id").single();
      if (error) throw error;
      if (Object.values(v).some((x) => x)) {
        const r = await supabase.from("vitals").insert({ patient_id: p.id, consultation_id: cons.id, blood_pressure: v.blood_pressure || null, pulse: n(v.pulse), temperature: n(v.temperature), spo2: n(v.spo2), respiratory_rate: n(v.respiratory_rate), weight: n(v.weight) });
        if (r.error) throw r.error;
      }
      const valid = items.filter((i) => i.medicine_id);
      if (valid.length) {
        const { data: rx, error: e2 } = await supabase.from("prescriptions").insert({ ...base, consultation_id: cons.id }).select("id").single();
        if (e2) throw e2;
        const r = await supabase.from("prescription_items").insert(valid.map((i) => ({ ...i, quantity: Number(i.quantity) || 1, prescription_id: rx.id })));
        if (r.error) throw r.error;
      }
      if (tests.length) {
        const r = await supabase.from("lab_orders").insert(tests.map((t) => ({ ...base, consultation_id: cons.id, test_id: t, reference_range: data.tests.find((x) => x.id === t)?.reference_range ?? null })));
        if (r.error) throw r.error;
      }
      if (admit) {
        const r = await supabase.from("admissions").insert({ ...base, reason: adm.reason || c.chief_complaint || null, diagnosis: c.diagnosis, ward_id: adm.ward_id || null });
        if (r.error) throw r.error;
      }
      const r = await supabase.from("appointments").update({ status: "completed" }).eq("id", a.id);
      if (r.error) throw r.error;
    }, "Consultation saved").then((ok) => { if (ok) navigate({ to: "/opd" }); });
  };

  const setItem = (i: number, k: keyof Item, val: string) => setItems(items.map((it, j) => (j === i ? { ...it, [k]: val } : it)));

  return (
    <div>
      <PageHeader title={p.full_name} subtitle={`${p.uhid} · ${age(p.date_of_birth)} · ${p.gender ?? "—"} · ${a.reason ?? "OPD visit"} · ${a.doctors?.full_name}`} actions={<StatusBadge status={a.status} />} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <Section title="Patient summary">
            <div className="space-y-1 text-sm">
              <div>Blood group: <b>{p.blood_group ?? "—"}</b></div>
              <div className={p.allergies ? "font-semibold text-destructive" : ""}>Allergies: {p.allergies ?? "None known"}</div>
              {p.medical_history && <div>History: {p.medical_history}</div>}
            </div>
          </Section>
          <Section title="Previous diagnoses">
            {data.cons.length === 0 ? <Empty>First visit</Empty> : <ul className="space-y-1 text-sm">{data.cons.map((x: any) => <li key={x.id}>{fmtDate(x.created_at)} — {x.diagnosis ?? "—"}</li>)}</ul>}
          </Section>
          <Section title="Previous prescriptions">
            {data.rx.length === 0 ? <Empty>None</Empty> : data.rx.map((r) => (
              <div key={r.id} className="mb-2 text-sm"><div className="text-xs text-muted-foreground">{r.rx_number} · {fmtDate(r.created_at)}</div>{r.prescription_items.map((i: any) => <div key={i.id}>{i.medicines?.name} · {i.frequency}</div>)}</div>
            ))}
          </Section>
          <Section title="Lab results">
            {data.labs.length === 0 ? <Empty>None</Empty> : <ul className="space-y-1 text-sm">{data.labs.map((l) => <li key={l.id} className="flex justify-between gap-2"><span>{l.lab_tests?.name}{l.result && <>: <b>{l.result}</b></>}</span><StatusBadge status={l.status} /></li>)}</ul>}
          </Section>
        </div>

        <form onSubmit={submit} className="space-y-4 lg:col-span-2">
          {done && <div className="rounded-md bg-secondary p-3 text-sm">This consultation is completed. Records are preserved and can't be overwritten.</div>}
          <fieldset disabled={done || busy} className="space-y-4">
            <Section title="Vitals">
              <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
                {([["blood_pressure", "BP"], ["pulse", "Pulse"], ["temperature", "Temp °F"], ["spo2", "SpO2 %"], ["respiratory_rate", "Resp. rate"], ["weight", "Weight kg"]] as const).map(([k, l]) => (
                  <Field key={k} label={l}><Input value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>
                ))}
              </div>
            </Section>
            <Section title="Consultation">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Chief complaint"><Input value={c.chief_complaint} onChange={(e) => setC({ ...c, chief_complaint: e.target.value })} /></Field>
                <Field label="Diagnosis *"><Input required value={c.diagnosis} onChange={(e) => setC({ ...c, diagnosis: e.target.value })} /></Field>
                <Field label="Symptoms"><Textarea rows={2} value={c.symptoms} onChange={(e) => setC({ ...c, symptoms: e.target.value })} /></Field>
                <Field label="Clinical examination"><Textarea rows={2} value={c.examination} onChange={(e) => setC({ ...c, examination: e.target.value })} /></Field>
                <Field label="Treatment plan"><Textarea rows={2} value={c.treatment_plan} onChange={(e) => setC({ ...c, treatment_plan: e.target.value })} /></Field>
                <Field label="Notes"><Textarea rows={2} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} /></Field>
                <Field label="Follow-up date"><Input type="date" value={c.follow_up_date} onChange={(e) => setC({ ...c, follow_up_date: e.target.value })} /></Field>
              </div>
            </Section>
            <Section title="Prescription" actions={<Button type="button" size="sm" variant="outline" onClick={() => setItems([...items, blankItem()])}><Plus className="mr-1 h-3 w-3" />Add medicine</Button>}>
              {items.length === 0 ? <Empty>No medicines added</Empty> : items.map((it, i) => (
                <div key={i} className="mb-2 grid grid-cols-2 gap-2 md:grid-cols-7">
                  <select className="native-select md:col-span-2" required value={it.medicine_id} onChange={(e) => setItem(i, "medicine_id", e.target.value)}>
                    <option value="">Medicine…</option>
                    {data.meds.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.stock_quantity})</option>)}
                  </select>
                  <Input placeholder="Dosage" value={it.dosage} onChange={(e) => setItem(i, "dosage", e.target.value)} />
                  <Input placeholder="Frequency" value={it.frequency} onChange={(e) => setItem(i, "frequency", e.target.value)} />
                  <Input placeholder="Duration" value={it.duration} onChange={(e) => setItem(i, "duration", e.target.value)} />
                  <Input placeholder="Instructions" value={it.instructions} onChange={(e) => setItem(i, "instructions", e.target.value)} />
                  <div className="flex gap-1">
                    <Input type="number" min={1} title="Quantity" value={it.quantity} onChange={(e) => setItem(i, "quantity", e.target.value)} />
                    <Button type="button" size="icon" variant="ghost" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </Section>
            <Section title="Order lab tests">
              <div className="grid gap-2 sm:grid-cols-2">
                {data.tests.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={tests.includes(t.id)} onChange={(e) => setTests(e.target.checked ? [...tests, t.id] : tests.filter((x) => x !== t.id))} /> {t.name}
                  </label>
                ))}
              </div>
            </Section>
            <Section title="Admission">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={admit} onChange={(e) => setAdmit(e.target.checked)} /> Request admission</label>
              {admit && (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <Field label="Reason"><Input value={adm.reason} onChange={(e) => setAdm({ ...adm, reason: e.target.value })} /></Field>
                  <Field label="Preferred ward">
                    <select className="native-select" value={adm.ward_id} onChange={(e) => setAdm({ ...adm, ward_id: e.target.value })}>
                      <option value="">Any</option>{data.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </Field>
                </div>
              )}
            </Section>
            {!done && <div className="flex justify-end"><Button size="lg">Complete consultation</Button></div>}
          </fieldset>
        </form>
      </div>
    </div>
  );
}
