import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Empty, Field, PageHeader, Section, StatusBadge } from "@/components/hms/ui";
import { Modal, useAction } from "@/components/hms/kit";
import { can, fmtDate, fmtDateTime, money, supabase, today, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/pharmacy")({
  head: () => ({ meta: [{ title: "Pharmacy — CarePoint HMS" }] }),
  component: Pharmacy,
});

function Pharmacy() {
  const { data: me } = useMe();
  const ph = can(me, "pharmacist");
  const [tab, setTab] = useState<"rx" | "stock" | "done">("rx");
  const [med, setMed] = useState<any>(null);
  const [restock, setRestock] = useState<any>(null);
  const { run, busy } = useAction();
  const { data: rx, refetch: r1 } = useSb(["rx", tab], async () => {
    const { data, error } = await supabase.from("prescriptions")
      .select("*, patients(full_name, uhid, allergies), doctors(full_name), prescription_items(*, medicines(name, stock_quantity, expiry_date))")
      .eq("status", tab === "done" ? "dispensed" : "pending").order("created_at", { ascending: tab !== "done" }).limit(100);
    if (error) throw error;
    return data as any[];
  }, tab !== "stock");
  const { data: meds, refetch: r2 } = useSb(["medicines"], async () => (await supabase.from("medicines").select("*").order("name")).data ?? []);
  const t = today();

  const dispense = (id: string) => run(async () => { const { error } = await supabase.rpc("dispense_prescription", { _rx: id }); if (error) throw error; }, "Medicines dispensed").then(() => { r1(); r2(); });

  return (
    <div>
      <PageHeader title="Pharmacy" subtitle="Dispense prescriptions and manage stock"
        actions={ph && tab === "stock" && <Button onClick={() => setMed({})}>Add medicine</Button>} />
      <div className="mb-4 flex gap-2">
        <Button size="sm" variant={tab === "rx" ? "default" : "outline"} onClick={() => setTab("rx")}>Pending prescriptions</Button>
        <Button size="sm" variant={tab === "done" ? "default" : "outline"} onClick={() => setTab("done")}>Dispensed</Button>
        <Button size="sm" variant={tab === "stock" ? "default" : "outline"} onClick={() => setTab("stock")}>Stock</Button>
      </div>

      {tab !== "stock" && (
        <div className="space-y-3">
          {rx && rx.length === 0 && <Empty>No prescriptions here</Empty>}
          {rx?.map((r) => {
            const problems = r.prescription_items.filter((i: any) => i.medicines.expiry_date <= t || i.medicines.stock_quantity < i.quantity);
            return (
              <Section key={r.id} title={`${r.rx_number} · ${r.patients?.full_name} (${r.patients?.uhid})`}
                actions={r.status === "pending" ? (ph && <Button size="sm" disabled={busy || problems.length > 0} onClick={() => dispense(r.id)}>Dispense</Button>) : <StatusBadge status={r.status} />}>
                <div className="mb-2 text-xs text-muted-foreground">{r.doctors?.full_name} · {fmtDateTime(r.created_at)}{r.patients?.allergies && <span className="text-destructive"> · Allergy: {r.patients.allergies}</span>}</div>
                <table className="data-table">
                  <thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th><th>Qty</th><th>Stock</th></tr></thead>
                  <tbody>{r.prescription_items.map((i: any) => {
                    const expired = i.medicines.expiry_date <= t;
                    const short = i.medicines.stock_quantity < i.quantity;
                    return (
                      <tr key={i.id}>
                        <td className="font-medium">{i.medicines.name}</td><td>{i.dosage}</td><td>{i.frequency}</td><td>{i.duration}</td><td>{i.instructions}</td><td>{i.quantity}</td>
                        <td>{r.status === "pending" ? (expired ? <Badge variant="danger">Expired</Badge> : short ? <Badge variant="danger">Only {i.medicines.stock_quantity}</Badge> : <Badge variant="success">{i.medicines.stock_quantity}</Badge>) : "—"}</td>
                      </tr>
                    );
                  })}</tbody>
                </table>
              </Section>
            );
          })}
        </div>
      )}

      {tab === "stock" && (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="data-table">
            <thead><tr><th>Medicine</th><th>Generic</th><th>Manufacturer</th><th>Batch</th><th>Expiry</th><th>Stock</th><th>Reorder</th><th>Price</th><th></th></tr></thead>
            <tbody>{meds?.map((m) => (
              <tr key={m.id}>
                <td className="font-medium">{m.name}</td><td>{m.generic_name}</td><td>{m.manufacturer}</td><td className="font-mono text-xs">{m.batch_number}</td>
                <td>{fmtDate(m.expiry_date)} {m.expiry_date <= t && <Badge variant="danger">Expired</Badge>}</td>
                <td>{m.stock_quantity} {m.stock_quantity <= m.reorder_level && <Badge variant="warning">Low</Badge>}</td>
                <td>{m.reorder_level}</td><td>{money(m.selling_price)}</td>
                <td className="whitespace-nowrap text-right">{ph && <><Button size="sm" variant="outline" onClick={() => setRestock(m)}>Restock</Button> <Button size="sm" variant="ghost" onClick={() => setMed(m)}>Edit</Button></>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <Modal open={!!med} onOpenChange={() => setMed(null)} title={med?.id ? "Edit medicine" : "Add medicine"}>
        {med && <MedForm med={med} onDone={() => { setMed(null); r2(); }} />}
      </Modal>
      <Modal open={!!restock} onOpenChange={() => setRestock(null)} title={`Restock ${restock?.name ?? ""}`}>
        {restock && <Restock med={restock} onDone={() => { setRestock(null); r2(); }} />}
      </Modal>
    </div>
  );
}

function MedForm({ med, onDone }: { med: any; onDone: () => void }) {
  const [f, setF] = useState({
    name: med.name ?? "", generic_name: med.generic_name ?? "", manufacturer: med.manufacturer ?? "", batch_number: med.batch_number ?? "",
    expiry_date: med.expiry_date ?? "", stock_quantity: String(med.stock_quantity ?? 0), selling_price: String(med.selling_price ?? 0), reorder_level: String(med.reorder_level ?? 10),
  });
  const { run, busy } = useAction();
  const fields: [keyof typeof f, string, string][] = [["name", "Name *", "text"], ["generic_name", "Generic name", "text"], ["manufacturer", "Manufacturer", "text"], ["batch_number", "Batch number", "text"], ["expiry_date", "Expiry date *", "date"], ["selling_price", "Selling price ₹", "number"], ["reorder_level", "Reorder level", "number"]];
  return (
    <form className="grid grid-cols-2 gap-3" onSubmit={(e) => {
      e.preventDefault();
      const row: any = { ...f, selling_price: Number(f.selling_price), reorder_level: Number(f.reorder_level) };
      if (med.id) delete row.stock_quantity; else row.stock_quantity = Number(f.stock_quantity);
      run(async () => {
        const { error } = med.id ? await supabase.from("medicines").update(row).eq("id", med.id) : await supabase.from("medicines").insert(row);
        if (error) throw error;
      }, "Medicine saved").then((ok) => ok && onDone());
    }}>
      {fields.map(([k, l, type]) => <Field key={k} label={l}><Input type={type} required={l.includes("*")} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
      {!med.id && <Field label="Opening stock"><Input type="number" min={0} value={f.stock_quantity} onChange={(e) => setF({ ...f, stock_quantity: e.target.value })} /></Field>}
      <div className="col-span-2 flex justify-end"><Button disabled={busy}>Save</Button></div>
    </form>
  );
}

function Restock({ med, onDone }: { med: any; onDone: () => void }) {
  const [q, setQ] = useState("50");
  const { run, busy } = useAction();
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { const { error } = await supabase.rpc("restock_medicine", { _med: med.id, _qty: Number(q) }); if (error) throw error; }, "Stock updated").then((ok) => ok && onDone()); }}>
      <p className="text-sm text-muted-foreground">Current stock: {med.stock_quantity}</p>
      <Field label="Quantity received"><Input type="number" min={1} value={q} onChange={(e) => setQ(e.target.value)} /></Field>
      <div className="flex justify-end"><Button disabled={busy}>Add stock</Button></div>
    </form>
  );
}
