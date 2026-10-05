import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, CalendarDays, Clock, FlaskConical, IndianRupee, LogOut, Pill, Stethoscope, Users, UserCheck } from "lucide-react";
import { PageHeader, Section, Stat, StatusBadge, Empty } from "@/components/hms/ui";
import { money, supabase, today, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — CarePoint HMS" }] }),
  component: Dashboard,
});

async function count(table: any, f?: (q: any) => any) {
  let qb = supabase.from(table).select("id", { count: "exact", head: true });
  if (f) qb = f(qb);
  const { count, error } = await qb;
  if (error) throw error;
  return count ?? 0;
}

function Dashboard() {
  const { data: me } = useMe();
  const d = today();
  const start = new Date(d + "T00:00:00").toISOString();
  const docFilter = me?.doctorId && !me.roles.includes("admin") ? me.doctorId : null;

  const { data: s } = useSb(["dash", d, docFilter], async () => {
    const appt = (f?: (q: any) => any) =>
      count("appointments", (q) => {
        let x = q.eq("appointment_date", d);
        if (docFilter) x = x.eq("doctor_id", docFilter);
        return f ? f(x) : x;
      });
    const [patients, appts, waiting, opd, admitted, discharges, beds, labs, meds, pays] = await Promise.all([
      count("patients"),
      appt(),
      appt((q) => q.in("status", ["checked_in", "waiting"])),
      count("consultations", (q) => (docFilter ? q.gte("created_at", start).eq("doctor_id", docFilter) : q.gte("created_at", start))),
      count("admissions", (q) => q.eq("status", "admitted")),
      count("admissions", (q) => q.eq("status", "discharged").gte("discharged_at", start)),
      count("beds", (q) => q.eq("status", "available")),
      count("lab_orders", (q) => q.neq("status", "completed")),
      supabase.from("medicines").select("id, name, stock_quantity, reorder_level, expiry_date"),
      supabase.from("payments").select("amount").gte("created_at", start),
    ]);
    const lowStock = (meds.data ?? []).filter((m) => m.stock_quantity <= m.reorder_level);
    const revenue = (pays.data ?? []).reduce((a, p) => a + Number(p.amount), 0);
    return { patients, appts, waiting, opd, admitted, discharges, beds, labs, lowStock, revenue };
  }, !!me);

  const { data: list } = useSb(["dash-appts", d, docFilter], async () => {
    let qb = supabase.from("appointments").select("id, appointment_time, status, reason, patients(full_name, uhid), doctors(full_name)").eq("appointment_date", d).order("appointment_time");
    if (docFilter) qb = qb.eq("doctor_id", docFilter);
    const { data } = await qb;
    return (data ?? []) as any[];
  }, !!me);

  return (
    <div>
      <PageHeader title={`Good day, ${me?.full_name?.split(" ")[0] ?? ""}`} subtitle={`Today's overview · ${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Total patients" value={s?.patients ?? "—"} icon={<Users className="h-4 w-4" />} />
        <Stat label="Today's appointments" value={s?.appts ?? "—"} icon={<CalendarDays className="h-4 w-4" />} />
        <Stat label="Waiting" value={s?.waiting ?? "—"} icon={<Clock className="h-4 w-4" />} />
        <Stat label="OPD consultations" value={s?.opd ?? "—"} icon={<Stethoscope className="h-4 w-4" />} />
        <Stat label="Current admissions" value={s?.admitted ?? "—"} icon={<UserCheck className="h-4 w-4" />} />
        <Stat label="Discharges today" value={s?.discharges ?? "—"} icon={<LogOut className="h-4 w-4" />} />
        <Stat label="Available beds" value={s?.beds ?? "—"} icon={<BedDouble className="h-4 w-4" />} />
        <Stat label="Pending lab orders" value={s?.labs ?? "—"} icon={<FlaskConical className="h-4 w-4" />} />
        <Stat label="Low-stock items" value={s?.lowStock.length ?? "—"} icon={<Pill className="h-4 w-4" />} />
        <Stat label="Today's revenue" value={s ? money(s.revenue) : "—"} icon={<IndianRupee className="h-4 w-4" />} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Section title={docFilter ? "My appointments today" : "Today's appointments"} actions={<Link to="/appointments" className="text-xs text-primary">View all</Link>}>
            {list && list.length === 0 ? (
              <Empty>No appointments today</Empty>
            ) : (
              <table className="data-table">
                <thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
                <tbody>
                  {(list ?? []).map((a) => (
                    <tr key={a.id}>
                      <td className="font-mono">{a.appointment_time.slice(0, 5)}</td>
                      <td>{a.patients?.full_name} <span className="text-xs text-muted-foreground">{a.patients?.uhid}</span></td>
                      <td>{a.doctors?.full_name}</td>
                      <td className="text-muted-foreground">{a.reason}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        </div>
        <Section title="Pharmacy low stock">
          {s?.lowStock.length === 0 ? <Empty>All stock above reorder level</Empty> : (
            <ul className="space-y-2 text-sm">
              {s?.lowStock.map((m) => (
                <li key={m.id} className="flex justify-between"><span>{m.name}</span><span className="font-mono text-destructive">{m.stock_quantity} left</span></li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
