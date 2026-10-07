import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Field, PageHeader, Section, Stat } from "@/components/hms/ui";
import { fmtDate, label, money, supabase, today, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Reports — CarePoint HMS" }] }),
  component: Reports,
});

function Reports() {
  const t = today();
  const [from, setFrom] = useState(t.slice(0, 8) + "01");
  const [to, setTo] = useState(t);
  const fromTs = new Date(from + "T00:00:00").toISOString();
  const toTs = new Date(to + "T23:59:59").toISOString();
  const { data } = useSb(["reports", from, to], async () => {
    const [pats, appts, cons, adms, pays, meds, beds] = await Promise.all([
      supabase.from("patients").select("id", { count: "exact", head: true }).gte("created_at", fromTs).lte("created_at", toTs),
      supabase.from("appointments").select("status").gte("appointment_date", from).lte("appointment_date", to),
      supabase.from("consultations").select("patient_id").gte("created_at", fromTs).lte("created_at", toTs),
      supabase.from("admissions").select("patient_id, admitted_at").not("admitted_at", "is", null).gte("admitted_at", fromTs).lte("admitted_at", toTs),
      supabase.from("payments").select("amount, method, created_at").gte("created_at", fromTs).lte("created_at", toTs),
      supabase.from("medicines").select("*").order("name"),
      supabase.from("beds").select("status"),
    ]);
    return {
      newPatients: pats.count ?? 0,
      appts: appts.data ?? [],
      opd: new Set((cons.data ?? []).map((c) => c.patient_id)).size,
      ipd: new Set((adms.data ?? []).map((a) => a.patient_id)).size,
      pays: pays.data ?? [],
      meds: meds.data ?? [],
      beds: beds.data ?? [],
    };
  });
  const by = <T,>(arr: T[], k: (x: T) => string) => arr.reduce<Record<string, number>>((m, x) => ({ ...m, [k(x)]: (m[k(x)] ?? 0) + 1 }), {});
  const appt = by(data?.appts ?? [], (a) => a.status);
  const pays = data?.pays ?? [];
  const daily = pays.reduce<Record<string, number>>((m, p) => { const d = p.created_at.slice(0, 10); return { ...m, [d]: (m[d] ?? 0) + Number(p.amount) }; }, {});
  const monthly = pays.reduce<Record<string, number>>((m, p) => { const d = p.created_at.slice(0, 7); return { ...m, [d]: (m[d] ?? 0) + Number(p.amount) }; }, {});
  const methods = pays.reduce<Record<string, number>>((m, p) => ({ ...m, [p.method]: (m[p.method] ?? 0) + Number(p.amount) }), {});
  const meds = data?.meds ?? [];
  const bed = by(data?.beds ?? [], (b) => b.status);

  return (
    <div>
      <PageHeader title="Reports" subtitle="Live figures from hospital records" />
      <div className="mb-6 flex gap-3">
        <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Patient report">
          <div className="grid grid-cols-3 gap-3"><Stat label="New registrations" value={data?.newPatients ?? "—"} /><Stat label="OPD patients" value={data?.opd ?? "—"} /><Stat label="IPD patients" value={data?.ipd ?? "—"} /></div>
        </Section>
        <Section title="Appointment report">
          <div className="grid grid-cols-4 gap-3">{["scheduled", "completed", "cancelled", "no_show"].map((s) => <Stat key={s} label={label(s)} value={appt[s] ?? 0} />)}</div>
        </Section>
        <Section title="Revenue report">
          <div className="mb-3 text-2xl font-bold">{money(pays.reduce((s, p) => s + Number(p.amount), 0))}</div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div><div className="field-label">Daily</div>{Object.entries(daily).sort().map(([d, v]) => <div key={d} className="flex justify-between"><span>{fmtDate(d)}</span><span>{money(v)}</span></div>)}</div>
            <div><div className="field-label">Monthly</div>{Object.entries(monthly).sort().map(([d, v]) => <div key={d} className="flex justify-between"><span>{d}</span><span>{money(v)}</span></div>)}</div>
            <div><div className="field-label">By method</div>{Object.entries(methods).map(([d, v]) => <div key={d} className="flex justify-between"><span>{label(d)}</span><span>{money(v)}</span></div>)}</div>
          </div>
        </Section>
        <Section title="Bed report">
          <div className="grid grid-cols-3 gap-3"><Stat label="Total beds" value={data?.beds.length ?? "—"} /><Stat label="Occupied" value={bed["occupied"] ?? 0} /><Stat label="Available" value={bed["available"] ?? 0} /></div>
        </Section>
        <div className="lg:col-span-2">
          <Section title="Pharmacy report">
            <table className="data-table"><thead><tr><th>Medicine</th><th>Stock</th><th>Reorder level</th><th>Expiry</th><th>Flag</th></tr></thead>
              <tbody>{meds.map((m) => (
                <tr key={m.id}><td>{m.name}</td><td>{m.stock_quantity}</td><td>{m.reorder_level}</td><td>{fmtDate(m.expiry_date)}</td>
                  <td>{m.expiry_date <= t ? <span className="text-destructive">Expired</span> : m.stock_quantity <= m.reorder_level ? <span className="text-warning-foreground">Low stock</span> : "OK"}</td></tr>
              ))}</tbody></table>
          </Section>
        </div>
      </div>
    </div>
  );
}
