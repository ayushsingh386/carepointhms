import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty, PageHeader, Section, Stat, StatusBadge } from "@/components/hms/ui";
import { useDoctors } from "@/components/hms/kit";
import { fmtDateTime, supabase, today, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/opd/")({
  head: () => ({ meta: [{ title: "OPD — CarePoint HMS" }] }),
  component: Opd,
});

function Opd() {
  const { data: me } = useMe();
  const isAdmin = me?.roles.includes("admin");
  const { data: doctors } = useDoctors();
  const [pick, setPick] = useState("");
  const doctorId = isAdmin ? pick : me?.doctorId ?? "";
  const d = today();
  const { data } = useSb(["opd", doctorId, d], async () => {
    let a = supabase.from("appointments").select("*, patients(full_name, uhid, allergies)").eq("appointment_date", d).order("appointment_time");
    let l = supabase.from("lab_orders").select("*, lab_tests(name), patients(full_name)").order("created_at", { ascending: false }).limit(20);
    if (doctorId) { a = a.eq("doctor_id", doctorId); l = l.eq("doctor_id", doctorId); }
    const [{ data: appts }, { data: labs }] = await Promise.all([a, l]);
    return { appts: (appts ?? []) as any[], labs: (labs ?? []) as any[] };
  }, !!me);

  if (me && !isAdmin && !me.doctorId) return <Empty>Your account isn't linked to a doctor profile. Ask an admin to link it.</Empty>;
  const appts = data?.appts ?? [];
  const waiting = appts.filter((a) => ["checked_in", "waiting", "in_consultation"].includes(a.status));
  return (
    <div>
      <PageHeader title="OPD consultation" subtitle="Your patient queue for today"
        actions={isAdmin && (
          <select className="native-select w-56" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">All doctors</option>{doctors?.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}
          </select>
        )} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Today's appointments" value={appts.length} />
        <Stat label="Waiting" value={waiting.length} />
        <Stat label="Completed" value={appts.filter((a) => a.status === "completed").length} />
        <Stat label="Pending lab results" value={(data?.labs ?? []).filter((l) => l.status !== "completed").length} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Section title="Queue">
            {appts.length === 0 ? <Empty>No appointments today</Empty> : (
              <table className="data-table">
                <thead><tr><th>Time</th><th>Patient</th><th>Reason</th><th>Status</th><th></th></tr></thead>
                <tbody>{appts.map((a) => (
                  <tr key={a.id}>
                    <td className="font-mono">{a.appointment_time.slice(0, 5)}</td>
                    <td>{a.patients?.full_name}<div className="text-xs text-muted-foreground">{a.patients?.uhid}{a.patients?.allergies && <span className="text-destructive"> · Allergy: {a.patients.allergies}</span>}</div></td>
                    <td className="text-muted-foreground">{a.reason}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="text-right">{!["completed", "cancelled", "no_show"].includes(a.status) && (
                      <Button size="sm" asChild><Link to="/opd/$appointmentId" params={{ appointmentId: a.id }}>{a.status === "in_consultation" ? "Continue" : "Start"}</Link></Button>
                    )}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </Section>
        </div>
        <Section title="Recent lab orders">
          <ul className="space-y-2 text-sm">{(data?.labs ?? []).map((l) => (
            <li key={l.id} className="flex items-start justify-between gap-2">
              <div><div>{l.lab_tests?.name}</div><div className="text-xs text-muted-foreground">{l.patients?.full_name} · {fmtDateTime(l.created_at)}{l.result && <> · <b className="text-foreground">{l.result}</b></>}</div></div>
              <StatusBadge status={l.status} />
            </li>
          ))}</ul>
        </Section>
      </div>
    </div>
  );
}
