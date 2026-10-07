import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Empty, Loading } from "@/components/hms/ui";
import { age, fmtDate, fmtDateTime, supabase, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/discharge/$admissionId")({
  head: () => ({ meta: [{ title: "Discharge summary — CarePoint HMS" }] }),
  component: DischargeSummary,
});

function DischargeSummary() {
  const { admissionId } = Route.useParams();
  const { data } = useSb(["discharge", admissionId], async () => {
    const [{ data: a }, { data: d }] = await Promise.all([
      supabase.from("admissions").select("*, patients(*), doctors(full_name, specialization), wards(name), beds(room, bed_number)").eq("id", admissionId).single(),
      supabase.from("discharges").select("*").eq("admission_id", admissionId).maybeSingle(),
    ]);
    return { a: a as any, d };
  });
  if (!data) return <Loading />;
  const { a, d } = data;
  if (!d || !a) return <Empty>No discharge summary recorded for this admission.</Empty>;
  const p = a.patients;
  const row = (l: string, v: any) => (
    <div className="border-b py-2"><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-1 whitespace-pre-wrap text-sm">{v || "—"}</div></div>
  );
  return (
    <div className="mx-auto max-w-3xl rounded-lg border bg-card p-8">
      <div className="no-print mb-4 flex justify-end"><Button onClick={() => window.print()}>Print</Button></div>
      <div className="flex items-start justify-between border-b pb-4">
        <div><div className="font-display text-xl font-extrabold text-primary">CarePoint Hospital</div><div className="text-sm text-muted-foreground">Discharge Summary</div></div>
        <div className="text-right text-sm"><div>Admitted: {fmtDateTime(a.admitted_at)}</div><div>Discharged: {a.discharged_at ? fmtDateTime(a.discharged_at) : "Pending"}</div></div>
      </div>
      <div className="grid grid-cols-2 gap-2 border-b py-4 text-sm">
        <div><b>{p.full_name}</b> · {p.uhid}</div><div>{age(p.date_of_birth)} / {p.gender ?? "—"} · Blood {p.blood_group ?? "—"}</div>
        <div>Ward: {a.wards?.name} {a.beds?.room}-{a.beds?.bed_number}</div><div>Consultant: {a.doctors?.full_name}</div>
        <div className="col-span-2">Allergies: {p.allergies ?? "None known"}</div>
      </div>
      {row("Reason for admission", a.reason)}
      {row("Final diagnosis", d.final_diagnosis)}
      {row("Hospital course", d.hospital_course)}
      {row("Treatment provided", d.treatment_provided)}
      {row("Discharge medicines", d.medicines)}
      {row("Follow-up instructions", d.follow_up_instructions)}
      {row("Follow-up date", d.follow_up_date ? fmtDate(d.follow_up_date) : null)}
      <div className="mt-12 flex justify-end text-sm"><div className="border-t pt-1">{a.doctors?.full_name}</div></div>
    </div>
  );
}
