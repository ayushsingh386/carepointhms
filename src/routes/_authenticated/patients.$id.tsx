import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Empty, Loading, PageHeader, Section, StatusBadge } from "@/components/hms/ui";
import { Modal } from "@/components/hms/kit";
import { PatientForm } from "@/components/hms/patient-form";
import { age, can, fmtDate, fmtDateTime, money, supabase, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/patients/$id")({
  head: () => ({ meta: [{ title: "Patient profile — CarePoint HMS" }] }),
  component: PatientProfile,
});

function PatientProfile() {
  const { id } = Route.useParams();
  const { data: me } = useMe();
  const [edit, setEdit] = useState(false);
  const { data, refetch } = useSb(["patient", id], async () => {
    const one = async (p: any) => { const { data, error } = await p; if (error) throw error; return data ?? []; };
    const [patient, appts, cons, rx, labs, adm, inv, pays, dis, vit] = await Promise.all([
      supabase.from("patients").select("*").eq("id", id).single().then((r) => { if (r.error) throw r.error; return r.data; }),
      one(supabase.from("appointments").select("*, doctors(full_name)").eq("patient_id", id).order("appointment_date", { ascending: false })),
      one(supabase.from("consultations").select("*, doctors(full_name)").eq("patient_id", id).order("created_at", { ascending: false })),
      one(supabase.from("prescriptions").select("*, doctors(full_name), prescription_items(*, medicines(name))").eq("patient_id", id).order("created_at", { ascending: false })),
      one(supabase.from("lab_orders").select("*, lab_tests(name)").eq("patient_id", id).order("created_at", { ascending: false })),
      one(supabase.from("admissions").select("*, wards(name), beds(room, bed_number), doctors(full_name)").eq("patient_id", id).order("created_at", { ascending: false })),
      one(supabase.from("invoices").select("*").eq("patient_id", id).order("created_at", { ascending: false })),
      one(supabase.from("payments").select("*, invoices!inner(patient_id, invoice_number)").eq("invoices.patient_id", id).order("created_at", { ascending: false })),
      one(supabase.from("discharges").select("*").eq("patient_id", id)),
      one(supabase.from("vitals").select("*").eq("patient_id", id).order("created_at", { ascending: false })),
    ]);
    return { patient, appts, cons, rx, labs, adm, inv, pays, dis, vit } as Record<string, any>;
  });
  if (!data) return <Loading />;
  const p = data["patient"];

  const events: { at: string; title: string; detail?: string }[] = [
    { at: p.created_at, title: "Patient registered", detail: p.uhid },
    ...data["appts"].map((a: any) => ({ at: a.created_at, title: "Appointment booked", detail: `${a.doctors?.full_name} · ${fmtDate(a.appointment_date)} ${a.appointment_time.slice(0, 5)} · ${a.status}` })),
    ...data["cons"].map((c: any) => ({ at: c.created_at, title: "Doctor consultation", detail: `${c.doctors?.full_name}${c.diagnosis ? " · Diagnosis: " + c.diagnosis : ""}` })),
    ...data["vit"].map((v: any) => ({ at: v.created_at, title: "Vitals recorded", detail: `BP ${v.blood_pressure ?? "—"} · Pulse ${v.pulse ?? "—"} · SpO2 ${v.spo2 ?? "—"}` })),
    ...data["rx"].map((r: any) => ({ at: r.created_at, title: "Prescription created", detail: `${r.rx_number} · ${r.prescription_items.length} item(s)` })),
    ...data["rx"].filter((r: any) => r.dispensed_at).map((r: any) => ({ at: r.dispensed_at, title: "Medicine dispensed", detail: r.rx_number })),
    ...data["labs"].map((l: any) => ({ at: l.created_at, title: `${l.lab_tests?.name} ordered`, detail: l.order_number })),
    ...data["labs"].filter((l: any) => l.completed_at).map((l: any) => ({ at: l.completed_at, title: "Lab result completed", detail: `${l.lab_tests?.name}: ${l.result}` })),
    ...data["adm"].filter((a: any) => a.admitted_at).map((a: any) => ({ at: a.admitted_at, title: "Admitted", detail: `${a.wards?.name} ${a.beds?.room}-${a.beds?.bed_number}` })),
    ...data["adm"].filter((a: any) => a.discharged_at).map((a: any) => ({ at: a.discharged_at, title: "Discharged" })),
    ...data["inv"].map((i: any) => ({ at: i.created_at, title: "Invoice generated", detail: `${i.invoice_number} · ${money(i.total)}` })),
    ...data["pays"].map((x: any) => ({ at: x.created_at, title: "Payment recorded", detail: `${money(x.amount)} via ${x.method}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div>
      <PageHeader
        title={p.full_name}
        subtitle={`${p.uhid} · ${age(p.date_of_birth)} · ${p.gender ?? "—"} · ${p.phone ?? "no phone"}`}
        actions={<>
          <Button asChild><Link to="/patient-report/$id" params={{ id }}>Create patient report</Link></Button>
          {can(me, "receptionist") && <Button variant="outline" onClick={() => setEdit(true)}>Edit details</Button>}
        </>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Section title="Demographics">
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Blood group</dt><dd>{p.blood_group ?? "—"}</dd>
              <dt className="text-muted-foreground">Allergies</dt><dd className={p.allergies ? "font-medium text-destructive" : ""}>{p.allergies ?? "None known"}</dd>
              <dt className="text-muted-foreground">Email</dt><dd>{p.email ?? "—"}</dd>
              <dt className="text-muted-foreground">Address</dt><dd>{p.address ?? "—"}</dd>
              <dt className="text-muted-foreground">Emergency</dt><dd>{p.emergency_contact_name ?? "—"} {p.emergency_contact_phone}</dd>
              <dt className="text-muted-foreground">History</dt><dd>{p.medical_history ?? "—"}</dd>
              <dt className="text-muted-foreground">Registered</dt><dd>{fmtDate(p.created_at)}</dd>
            </dl>
          </Section>
          <Section title="Timeline">
            <ol className="relative ml-2 border-l pl-4">
              {events.map((e, i) => (
                <li key={i} className="mb-4">
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-card bg-primary" />
                  <div className="font-mono text-xs text-muted-foreground">{fmtDateTime(e.at)}</div>
                  <div className="text-sm font-medium">{e.title}</div>
                  {e.detail && <div className="text-xs text-muted-foreground">{e.detail}</div>}
                </li>
              ))}
            </ol>
          </Section>
        </div>
        <div className="lg:col-span-2">
          <Tabs defaultValue="cons">
            <TabsList className="flex-wrap">
              <TabsTrigger value="cons">Consultations</TabsTrigger>
              <TabsTrigger value="rx">Prescriptions</TabsTrigger>
              <TabsTrigger value="lab">Lab reports</TabsTrigger>
              <TabsTrigger value="appt">Appointments</TabsTrigger>
              <TabsTrigger value="adm">Admissions</TabsTrigger>
              <TabsTrigger value="bill">Bills</TabsTrigger>
            </TabsList>
            <TabsContent value="cons" className="space-y-3">
              {data["cons"].length === 0 && <Empty>No consultations</Empty>}
              {data["cons"].map((c: any) => (
                <div key={c.id} className="rounded-lg border bg-card p-4 text-sm">
                  <div className="flex justify-between"><b>{c.diagnosis ?? "No diagnosis"}</b><span className="text-xs text-muted-foreground">{fmtDateTime(c.created_at)} · {c.doctors?.full_name}</span></div>
                  <div className="mt-2 grid gap-1 text-muted-foreground">
                    {c.chief_complaint && <div><span className="text-foreground">Complaint:</span> {c.chief_complaint}</div>}
                    {c.symptoms && <div><span className="text-foreground">Symptoms:</span> {c.symptoms}</div>}
                    {c.examination && <div><span className="text-foreground">Examination:</span> {c.examination}</div>}
                    {c.treatment_plan && <div><span className="text-foreground">Plan:</span> {c.treatment_plan}</div>}
                    {c.follow_up_date && <div><span className="text-foreground">Follow-up:</span> {fmtDate(c.follow_up_date)}</div>}
                  </div>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="rx" className="space-y-3">
              {data["rx"].length === 0 && <Empty>No prescriptions</Empty>}
              {data["rx"].map((r: any) => (
                <div key={r.id} className="rounded-lg border bg-card p-4 text-sm">
                  <div className="flex justify-between"><span className="font-mono">{r.rx_number}</span><StatusBadge status={r.status} /></div>
                  <ul className="mt-2 space-y-1">
                    {r.prescription_items.map((it: any) => (
                      <li key={it.id}>{it.medicines?.name} — {it.dosage}, {it.frequency}, {it.duration} <span className="text-muted-foreground">({it.instructions}) ×{it.quantity}</span></li>
                    ))}
                  </ul>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="lab">
              <table className="data-table rounded-lg border bg-card">
                <thead><tr><th>Test</th><th>Status</th><th>Result</th><th>Reference</th><th>Date</th></tr></thead>
                <tbody>{data["labs"].map((l: any) => (
                  <tr key={l.id}><td>{l.lab_tests?.name}</td><td><StatusBadge status={l.status} /></td><td>{l.result ?? "—"}</td><td className="text-muted-foreground">{l.reference_range}</td><td>{fmtDateTime(l.completed_at ?? l.created_at)}</td></tr>
                ))}</tbody>
              </table>
            </TabsContent>
            <TabsContent value="appt">
              <table className="data-table rounded-lg border bg-card">
                <thead><tr><th>Date</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
                <tbody>{data["appts"].map((a: any) => (
                  <tr key={a.id}><td>{fmtDate(a.appointment_date)} {a.appointment_time.slice(0, 5)}</td><td>{a.doctors?.full_name}</td><td>{a.reason}</td><td><StatusBadge status={a.status} /></td></tr>
                ))}</tbody>
              </table>
            </TabsContent>
            <TabsContent value="adm">
              <table className="data-table rounded-lg border bg-card">
                <thead><tr><th>Admitted</th><th>Ward / Bed</th><th>Reason</th><th>Status</th><th></th></tr></thead>
                <tbody>{data["adm"].map((a: any) => (
                  <tr key={a.id}>
                    <td>{fmtDateTime(a.admitted_at ?? a.created_at)}</td><td>{a.wards?.name ?? "—"} {a.beds ? `${a.beds.room}-${a.beds.bed_number}` : ""}</td><td>{a.reason}</td><td><StatusBadge status={a.status} /></td>
                    <td className="space-x-2 text-right">
                      <Link to="/ipd/$admissionId" params={{ admissionId: a.id }} className="text-xs text-primary">Open</Link>
                      {data["dis"].some((d: any) => d.admission_id === a.id) && <Link to="/discharge/$admissionId" params={{ admissionId: a.id }} className="text-xs text-primary">Summary</Link>}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </TabsContent>
            <TabsContent value="bill">
              <table className="data-table rounded-lg border bg-card">
                <thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th><th>Status</th></tr></thead>
                <tbody>{data["inv"].map((i: any) => (
                  <tr key={i.id}><td><Link to="/billing/$invoiceId" params={{ invoiceId: i.id }} className="font-mono text-primary">{i.invoice_number}</Link></td><td>{fmtDate(i.created_at)}</td><td>{money(i.total)}</td><td>{money(i.amount_paid)}</td><td><StatusBadge status={i.status} /></td></tr>
                ))}</tbody>
              </table>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <Modal open={edit} onOpenChange={setEdit} title="Edit patient" wide>
        <PatientForm patient={p} onDone={() => { setEdit(false); refetch(); }} />
      </Modal>
    </div>
  );
}
