import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Empty, Field, PageHeader, StatusBadge } from "@/components/hms/ui";
import { Modal, useAction } from "@/components/hms/kit";
import { can, fmtDateTime, supabase, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/lab")({
  head: () => ({ meta: [{ title: "Laboratory — CarePoint HMS" }] }),
  component: Lab,
});

const TABS = [["pending", "Pending"], ["completed", "Completed"]] as const;

function Lab() {
  const { data: me } = useMe();
  const tech = can(me, "lab_technician");
  const [tab, setTab] = useState<"pending" | "completed">("pending");
  const [entry, setEntry] = useState<any>(null);
  const { run, busy } = useAction();
  const { data, refetch } = useSb(["lab", tab], async () => {
    let qb = supabase.from("lab_orders").select("*, lab_tests(name), patients(full_name, uhid), doctors(full_name)").order("created_at", { ascending: tab === "pending" }).limit(200);
    qb = tab === "pending" ? qb.neq("status", "completed") : qb.eq("status", "completed");
    const { data, error } = await qb;
    if (error) throw error;
    return data as any[];
  });
  const move = (id: string, status: any) => run(async () => { const { error } = await supabase.from("lab_orders").update({ status }).eq("id", id); if (error) throw error; }, "Updated").then(() => refetch());

  return (
    <div>
      <PageHeader title="Laboratory" subtitle="Orders → sample collection → processing → result" />
      <div className="mb-4 flex gap-2">
        {TABS.map(([k, l]) => <Button key={k} size="sm" variant={tab === k ? "default" : "outline"} onClick={() => setTab(k)}>{l}</Button>)}
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="data-table">
          <thead><tr><th>Order</th><th>Test</th><th>Patient</th><th>Doctor</th><th>Ordered</th><th>Status</th><th>Result</th><th></th></tr></thead>
          <tbody>{(data ?? []).map((l) => (
            <tr key={l.id}>
              <td className="font-mono text-xs">{l.order_number}</td>
              <td className="font-medium">{l.lab_tests?.name}</td>
              <td>{l.patients?.full_name}<div className="text-xs text-muted-foreground">{l.patients?.uhid}</div></td>
              <td>{l.doctors?.full_name}</td>
              <td>{fmtDateTime(l.created_at)}</td>
              <td><StatusBadge status={l.status} /></td>
              <td>{l.result ? <><b>{l.result}</b><div className="text-xs text-muted-foreground">Ref: {l.reference_range}</div>{l.remarks && <div className="text-xs">{l.remarks}</div>}</> : "—"}</td>
              <td className="whitespace-nowrap text-right">{tech && (
                <>
                  {l.status === "ordered" && <Button size="sm" variant="outline" disabled={busy} onClick={() => move(l.id, "sample_collected")}>Collect sample</Button>}
                  {l.status === "sample_collected" && <Button size="sm" variant="outline" disabled={busy} onClick={() => move(l.id, "processing")}>Start processing</Button>}
                  {l.status === "processing" && <Button size="sm" onClick={() => setEntry(l)}>Enter result</Button>}
                </>
              )}</td>
            </tr>
          ))}</tbody>
        </table>
        {data && data.length === 0 && <Empty>No orders</Empty>}
      </div>
      <Modal open={!!entry} onOpenChange={() => setEntry(null)} title={`Result — ${entry?.lab_tests?.name ?? ""}`}>
        {entry && <ResultForm order={entry} onDone={() => { setEntry(null); refetch(); }} />}
      </Modal>
    </div>
  );
}

function ResultForm({ order, onDone }: { order: any; onDone: () => void }) {
  const [f, setF] = useState({ result: "", reference_range: order.reference_range ?? "", remarks: "" });
  const { run, busy } = useAction();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      run(async () => {
        const { error } = await supabase.from("lab_orders").update({ ...f, remarks: f.remarks || null, status: "completed" }).eq("id", order.id);
        if (error) throw error;
      }, "Result submitted").then((ok) => ok && onDone());
    }}>
      <p className="text-sm text-muted-foreground">{order.patients?.full_name} · {order.order_number}. Results cannot be changed after submission.</p>
      <Field label="Result *"><Textarea required rows={3} value={f.result} onChange={(e) => setF({ ...f, result: e.target.value })} /></Field>
      <Field label="Reference range"><Input value={f.reference_range} onChange={(e) => setF({ ...f, reference_range: e.target.value })} /></Field>
      <Field label="Remarks"><Input value={f.remarks} onChange={(e) => setF({ ...f, remarks: e.target.value })} /></Field>
      <div className="flex justify-end"><Button disabled={busy}>Submit result</Button></div>
    </form>
  );
}
