import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/hms/ui";
import { age, fmtDate, fmtDateTime, label, money, supabase, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/patient-report/$id")({
  head: () => ({ meta: [{ title: "Patient report — CarePoint HMS" }] }),
  component: PatientReport,
});

function PatientReport() {
  const { id } = Route.useParams();
  const { data } = useSb(["patient-report", id], async () => {
    const all = async (p: any) => ((await p).data ?? []) as any[];
    const [{ data: patient }, cons, vit, rx, labs, adm, inv] = await Promise.all([
      supabase.from("patients").select("*").eq("id", id).single(),
      all(supabase.from("consultations").select("*, doctors(full_name)").eq("patient_id", id).order("created_at", { ascending: false })),
      all(supabase.from("vitals").select("*").eq("patient_id", id).order("created_at", { ascending: false }).limit(5)),
      all(supabase.from("prescriptions").select("*, doctors(full_name), prescription_items(*, medicines(name))").eq("patient_id", id).order("created_at", { ascending: false })),
      all(supabase.from("lab_orders").select("*, lab_tests(name)").eq("patient_id", id).order("created_at", { ascending: false })),
      all(supabase.from("admissions").select("*, wards(name), beds(room, bed_number), doctors(full_name)").eq("patient_id", id).neq("status", "cancelled").order("created_at", { ascending: false })),
      all(supabase.from("invoices").select("*").eq("patient_id", id).neq("status", "cancelled").order("created_at", { ascending: false })),
    ]);
    return { p: patient as any, cons, vit, rx, labs, adm, inv };
  });
  if (!data?.p) return <Loading />;
  const { p } = data;
  const billed = data.inv.reduce((s, i) => s + Number(i.total), 0);
  const paid = data.inv.reduce((s, i) => s + Number(i.amount_paid), 0);

  const H = ({ children }: { children: string }) => <h2 className="mb-2 mt-6 border-b pb-1 text-sm font-semibold uppercase tracking-wide text-primary">{children}</h2>;
  const None = () => <p className="text-sm text-muted-foreground">None recorded</p>;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex justify-between">
        <Link to="/patients/$id" params={{ id }} className="text-sm text-primary">← Back to profile</Link>
        <Button onClick={() => window.print()}>Print / Save as PDF</Button>
      </div>
      <div className="rounded-lg border bg-card p-8">
        <div className="flex items-start justify-between border-b pb-4">
          <div><div className="font-display text-xl font-extrabold text-primary">CarePoint Hospital</div><div className="text-sm text-muted-foreground">Patient Medical Report</div></div>
          <div className="text-right text-xs text-muted-foreground">Generated {fmtDateTime(new Date().toISOString())}</div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:grid-cols-3">
          <div><b>{p.full_name}</b></div><div>UHID: <span className="font-mono">{p.uhid}</span></div><div>{age(p.date_of_birth)} / {p.gender ?? "—"}</div>
          <div>DOB: {fmtDate(p.date_of_birth)}</div><div>Blood group: {p.blood_group ?? "—"}</div><div>Phone: {p.phone ?? "—"}</div>
          <div className="col-span-2 md:col-span-3">Address: {p.address ?? "—"}</div>
          <div className={p.allergies ? "col-span-2 font-semibold text-destructive md:col-span-3" : "col-span-2 md:col-span-3"}>Allergies: {p.allergies ?? "None known"}</div>
          <div className="col-span-2 md:col-span-3">Medical history: {p.medical_history ?? "—"}</div>
          <div className="col-span-2 md:col-span-3">Emergency contact: {p.emergency_contact_name ?? "—"} {p.emergency_contact_phone ?? ""}</div>
        </div>

        <H>Recent vitals</H>
        {data.vit.length === 0 ? <None /> : (
          <table className="data-table"><thead><tr><th>Date</th><th>BP</th><th>Pulse</th><th>Temp</th><th>SpO2</th><th>RR</th><th>Weight</th></tr></thead>
            <tbody>{data.vit.map((v) => <tr key={v.id}><td>{fmtDateTime(v.created_at)}</td><td>{v.blood_pressure ?? "—"}</td><td>{v.pulse ?? "—"}</td><td>{v.temperature ?? "—"}</td><td>{v.spo2 ?? "—"}</td><td>{v.respiratory_rate ?? "—"}</td><td>{v.weight ?? "—"}</td></tr>)}</tbody></table>
        )}

        <H>Consultations & diagnoses</H>
        {data.cons.length === 0 ? <None /> : data.cons.map((c) => (
          <div key={c.id} className="mb-3 text-sm">
            <div className="font-medium">{fmtDate(c.created_at)} — {c.diagnosis ?? "No diagnosis"} <span className="font-normal text-muted-foreground">({c.doctors?.full_name})</span></div>
            {c.chief_complaint && <div>Complaint: {c.chief_complaint}</div>}
            {c.treatment_plan && <div>Plan: {c.treatment_plan}</div>}
            {c.follow_up_date && <div>Follow-up: {fmtDate(c.follow_up_date)}</div>}
          </div>
        ))}

        <H>Prescriptions</H>
        {data.rx.length === 0 ? <None /> : data.rx.map((r) => (
          <div key={r.id} className="mb-3 text-sm">
            <div className="font-medium">{fmtDate(r.created_at)} · {r.rx_number} · {label(r.status)} <span className="font-normal text-muted-foreground">({r.doctors?.full_name})</span></div>
            <ul className="ml-4 list-disc">{r.prescription_items.map((i: any) => <li key={i.id}>{i.medicines?.name} — {i.dosage}, {i.frequency}, {i.duration}{i.instructions ? `, ${i.instructions}` : ""}</li>)}</ul>
          </div>
        ))}

        <H>Laboratory results</H>
        {data.labs.length === 0 ? <None /> : (
          <table className="data-table"><thead><tr><th>Date</th><th>Test</th><th>Result</th><th>Reference</th><th>Status</th></tr></thead>
            <tbody>{data.labs.map((l) => <tr key={l.id}><td>{fmtDate(l.completed_at ?? l.created_at)}</td><td>{l.lab_tests?.name}</td><td className="font-medium">{l.result ?? "—"}</td><td>{l.reference_range ?? "—"}</td><td>{label(l.status)}</td></tr>)}</tbody></table>
        )}

        <H>Admissions</H>
        {data.adm.length === 0 ? <None /> : (
          <table className="data-table"><thead><tr><th>Admitted</th><th>Discharged</th><th>Ward / Bed</th><th>Reason</th><th>Doctor</th></tr></thead>
            <tbody>{data.adm.map((a) => <tr key={a.id}><td>{fmtDate(a.admitted_at)}</td><td>{fmtDate(a.discharged_at)}</td><td>{a.wards?.name ?? "—"} {a.beds ? `${a.beds.room}-${a.beds.bed_number}` : ""}</td><td>{a.reason ?? "—"}</td><td>{a.doctors?.full_name}</td></tr>)}</tbody></table>
        )}

        <H>Billing summary</H>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div>Total billed: <b>{money(billed)}</b></div><div>Paid: <b>{money(paid)}</b></div><div>Balance: <b className={billed - paid > 0 ? "text-destructive" : ""}>{money(billed - paid)}</b></div>
        </div>
      </div>
    </div>
  );
}
