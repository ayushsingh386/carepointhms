import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, Field, PageHeader, StatusBadge } from "@/components/hms/ui";
import { Modal, PatientPicker, useAction, useDoctors } from "@/components/hms/kit";
import { can, supabase, today, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/appointments")({
  head: () => ({ meta: [{ title: "Appointments — CarePoint HMS" }] }),
  component: Appointments,
});

function Appointments() {
  const { data: me } = useMe();
  const [date, setDate] = useState(today());
  const [doctor, setDoctor] = useState("");
  const [open, setOpen] = useState(false);
  const [resched, setResched] = useState<any>(null);
  const { data: doctors } = useDoctors();
  const { run, busy } = useAction();
  const { data, refetch } = useSb(["appointments", date, doctor], async () => {
    let qb = supabase.from("appointments").select("*, patients(id, full_name, uhid, phone), doctors(full_name), departments(name)").eq("appointment_date", date).order("appointment_time");
    if (doctor) qb = qb.eq("doctor_id", doctor);
    const { data, error } = await qb;
    if (error) throw error;
    return data as any[];
  });
  const setStatus = (id: string, status: any) =>
    run(async () => { const { error } = await supabase.from("appointments").update({ status }).eq("id", id); if (error) throw error; }, "Appointment updated").then(() => refetch());

  return (
    <div>
      <PageHeader title="Appointments" subtitle="Book, check in and track OPD visits"
        actions={can(me, "receptionist", "doctor") && <Button onClick={() => setOpen(true)}><CalendarPlus className="mr-2 h-4 w-4" />New appointment</Button>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input type="date" className="w-44" value={date} onChange={(e) => setDate(e.target.value)} />
        <select className="native-select w-56" value={doctor} onChange={(e) => setDoctor(e.target.value)}>
          <option value="">All doctors</option>
          {doctors?.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="data-table">
          <thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Department</th><th>Reason</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {(data ?? []).map((a) => {
              const open = !["completed", "cancelled", "no_show"].includes(a.status);
              return (
                <tr key={a.id}>
                  <td className="font-mono">{a.appointment_time.slice(0, 5)}</td>
                  <td><Link to="/patients/$id" params={{ id: a.patients.id }} className="text-primary">{a.patients.full_name}</Link><div className="text-xs text-muted-foreground">{a.patients.uhid}</div></td>
                  <td>{a.doctors?.full_name}</td>
                  <td>{a.departments?.name ?? "—"}</td>
                  <td className="text-muted-foreground">{a.reason}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="whitespace-nowrap text-right">
                    {open && (
                      <div className="flex justify-end gap-1">
                        {a.status === "scheduled" && <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(a.id, "checked_in")}>Check in</Button>}
                        {a.status === "checked_in" && <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(a.id, "waiting")}>Waiting</Button>}
                        {can(me, "doctor") && ["checked_in", "waiting", "in_consultation"].includes(a.status) && (
                          <Button size="sm" asChild><Link to="/opd/$appointmentId" params={{ appointmentId: a.id }}>Consult</Link></Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => setResched(a)}>Reschedule</Button>
                        {a.status === "scheduled" && <Button size="sm" variant="ghost" onClick={() => setStatus(a.id, "no_show")}>No-show</Button>}
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setStatus(a.id, "cancelled")}>Cancel</Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {data && data.length === 0 && <Empty>No appointments on this date</Empty>}
      </div>
      <Modal open={open} onOpenChange={setOpen} title="New appointment">
        <NewAppointment doctors={doctors ?? []} date={date} onDone={() => { setOpen(false); refetch(); }} />
      </Modal>
      <Modal open={!!resched} onOpenChange={() => setResched(null)} title="Reschedule appointment">
        {resched && <Reschedule appt={resched} onDone={() => { setResched(null); refetch(); }} />}
      </Modal>
    </div>
  );
}

function NewAppointment({ doctors, date, onDone }: { doctors: any[]; date: string; onDone: () => void }) {
  const [patient, setPatient] = useState<any>(null);
  const [f, setF] = useState({ doctor_id: "", appointment_date: date, appointment_time: "10:00", reason: "", notes: "" });
  const { busy, run } = useAction();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    const doc = doctors.find((d) => d.id === f.doctor_id);
    run(async () => {
      const { error } = await supabase.from("appointments").insert({ ...f, patient_id: patient.id, department_id: doc?.department_id ?? null, reason: f.reason || null, notes: f.notes || null });
      if (error) throw error;
    }, "Appointment booked").then((ok) => ok && onDone());
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Patient"><PatientPicker value={patient} onChange={setPatient} /></Field>
      <Field label="Doctor">
        <select required className="native-select" value={f.doctor_id} onChange={(e) => setF({ ...f, doctor_id: e.target.value })}>
          <option value="">Select doctor</option>
          {doctors.filter((d) => d.is_active).map((d) => <option key={d.id} value={d.id}>{d.full_name} — {d.departments?.name}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date"><Input type="date" required value={f.appointment_date} onChange={(e) => setF({ ...f, appointment_date: e.target.value })} /></Field>
        <Field label="Time"><Input type="time" required step={900} value={f.appointment_time} onChange={(e) => setF({ ...f, appointment_time: e.target.value })} /></Field>
      </div>
      <Field label="Reason"><Input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
      <Field label="Notes"><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      <div className="flex justify-end"><Button disabled={busy || !patient}>Book appointment</Button></div>
    </form>
  );
}

function Reschedule({ appt, onDone }: { appt: any; onDone: () => void }) {
  const [d, setD] = useState(appt.appointment_date);
  const [t, setT] = useState(appt.appointment_time.slice(0, 5));
  const { busy, run } = useAction();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      run(async () => { const { error } = await supabase.from("appointments").update({ appointment_date: d, appointment_time: t, status: "scheduled" }).eq("id", appt.id); if (error) throw error; }, "Rescheduled").then((ok) => ok && onDone());
    }}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date"><Input type="date" value={d} onChange={(e) => setD(e.target.value)} /></Field>
        <Field label="Time"><Input type="time" value={t} onChange={(e) => setT(e.target.value)} /></Field>
      </div>
      <div className="flex justify-end"><Button disabled={busy}>Save</Button></div>
    </form>
  );
}
