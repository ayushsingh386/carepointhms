import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, Field, Loading, Section, StatusBadge } from "@/components/hms/ui";
import { useAction } from "@/components/hms/kit";
import { can, fmtDateTime, label, money, supabase, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/billing/$invoiceId")({
  head: () => ({ meta: [{ title: "Invoice — CarePoint HMS" }] }),
  component: Invoice,
});

function Invoice() {
  const { invoiceId } = Route.useParams();
  const { data: me } = useMe();
  const { run, busy } = useAction();
  const { data, refetch } = useSb(["invoice", invoiceId], async () => {
    const [inv, items, pays, svcs] = await Promise.all([
      supabase.from("invoices").select("*, patients(*)").eq("id", invoiceId).single(),
      supabase.from("invoice_items").select("*").eq("invoice_id", invoiceId).order("created_at"),
      supabase.from("payments").select("*").eq("invoice_id", invoiceId).order("created_at"),
      supabase.from("services").select("*").order("name"),
    ]);
    if (inv.error) throw inv.error;
    return { inv: inv.data as any, items: items.data ?? [], pays: pays.data ?? [], svcs: svcs.data ?? [] };
  });
  const [item, setItem] = useState({ description: "", category: "other", quantity: "1", unit_price: "" });
  const [pay, setPay] = useState({ amount: "", method: "cash", reference: "" });
  const [adj, setAdj] = useState<{ discount: string; tax: string } | null>(null);

  if (!data) return <Loading />;
  const { inv } = data;
  const editable = inv.status === "unpaid" || inv.status === "partially_paid";
  const itemsEditable = inv.status === "unpaid" || inv.status === "partially_paid";
  const balance = Number(inv.total) - Number(inv.amount_paid);
  const billing = can(me, "billing");
  const staff = can(me, "billing", "receptionist");
  const a = adj ?? { discount: String(inv.discount), tax: String(inv.tax) };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex items-center justify-between">
        <Link to="/billing" className="text-sm text-primary">← All invoices</Link>
        <Button variant="outline" onClick={() => window.print()}>Print</Button>
      </div>
      <div className="rounded-lg border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
          <div><div className="font-display text-xl font-extrabold text-primary">CarePoint Hospital</div><div className="font-mono text-sm">{inv.invoice_number}</div><div className="text-xs text-muted-foreground">{fmtDateTime(inv.created_at)}</div></div>
          <div className="text-right text-sm"><Link to="/patients/$id" params={{ id: inv.patient_id }} className="font-semibold">{inv.patients.full_name}</Link><div>{inv.patients.uhid}</div><div>{inv.patients.phone}</div><div className="mt-1"><StatusBadge status={inv.status} /></div></div>
        </div>
        <table className="data-table mt-4">
          <thead><tr><th>Item</th><th>Category</th><th className="text-right">Qty</th><th className="text-right">Unit price</th><th className="text-right">Amount</th><th className="no-print"></th></tr></thead>
          <tbody>{data.items.map((i) => (
            <tr key={i.id}>
              <td>{i.description}</td><td>{label(i.category)}</td><td className="text-right">{Number(i.quantity)}</td><td className="text-right">{money(i.unit_price)}</td><td className="text-right">{money(Number(i.quantity) * Number(i.unit_price))}</td>
              <td className="no-print text-right">{itemsEditable && staff && Number(inv.amount_paid) === 0 && (
                <Button size="icon" variant="ghost" onClick={() => run(async () => { const { error } = await supabase.from("invoice_items").delete().eq("id", i.id); if (error) throw error; }).then(() => refetch())}><Trash2 className="h-4 w-4" /></Button>
              )}</td>
            </tr>
          ))}</tbody>
        </table>
        {data.items.length === 0 && <Empty>No items yet</Empty>}
        <div className="mt-4 ml-auto w-64 space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(inv.subtotal)}</span></div>
          <div className="flex justify-between"><span>Discount</span><span>− {money(inv.discount)}</span></div>
          <div className="flex justify-between"><span>Tax</span><span>{money(inv.tax)}</span></div>
          <div className="flex justify-between border-t pt-1 font-bold"><span>Total</span><span>{money(inv.total)}</span></div>
          <div className="flex justify-between"><span>Paid</span><span>{money(inv.amount_paid)}</span></div>
          <div className="flex justify-between font-semibold text-destructive"><span>Balance</span><span>{money(balance)}</span></div>
        </div>
        {data.pays.length > 0 && (
          <div className="mt-6"><div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Payments</div>
            <ul className="space-y-1 text-sm">{data.pays.map((p) => <li key={p.id}>{fmtDateTime(p.created_at)} — {money(p.amount)} via {label(p.method)} {p.reference && `(${p.reference})`}</li>)}</ul>
          </div>
        )}
      </div>

      {inv.status === "paid" && <p className="no-print mt-3 text-sm text-muted-foreground">This invoice is paid and locked against edits.</p>}
      {editable && (
        <div className="no-print mt-6 grid gap-6 md:grid-cols-2">
          {staff && (
            <Section title="Add item">
              <form className="space-y-3" onSubmit={(e) => {
                e.preventDefault();
                run(async () => { const { error } = await supabase.from("invoice_items").insert({ invoice_id: inv.id, description: item.description, category: item.category, quantity: Number(item.quantity), unit_price: Number(item.unit_price) }); if (error) throw error; }, "Item added")
                  .then((ok) => { if (ok) { setItem({ description: "", category: "other", quantity: "1", unit_price: "" }); refetch(); } });
              }}>
                <select className="native-select" value="" onChange={(e) => { const s = data.svcs.find((x) => x.id === e.target.value); if (s) setItem({ ...item, description: s.name, category: s.category, unit_price: String(s.price) }); }}>
                  <option value="">Pick a configured service…</option>{data.svcs.map((s) => <option key={s.id} value={s.id}>{s.name} — {money(s.price)}</option>)}
                </select>
                <Field label="Description"><Input required value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} /></Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Quantity"><Input type="number" min={1} step="any" required value={item.quantity} onChange={(e) => setItem({ ...item, quantity: e.target.value })} /></Field>
                  <Field label="Unit price ₹"><Input type="number" min={0} step="any" required value={item.unit_price} onChange={(e) => setItem({ ...item, unit_price: e.target.value })} /></Field>
                </div>
                <Button disabled={busy}>Add item</Button>
              </form>
            </Section>
          )}
          {billing && (
            <Section title="Record payment">
              <form className="space-y-3" onSubmit={(e) => {
                e.preventDefault();
                run(async () => { const { error } = await supabase.from("payments").insert({ invoice_id: inv.id, amount: Number(pay.amount), method: pay.method as any, reference: pay.reference || null }); if (error) throw error; }, "Payment recorded")
                  .then((ok) => { if (ok) { setPay({ amount: "", method: "cash", reference: "" }); refetch(); } });
              }}>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Amount ₹"><Input type="number" min={0.01} step="any" max={balance} required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
                  <Field label="Method">
                    <select className="native-select" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                      <option value="cash">Cash</option><option value="card">Card</option><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option>
                    </select>
                  </Field>
                </div>
                <Field label="Reference"><Input value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></Field>
                <div className="flex gap-2"><Button disabled={busy || balance <= 0}>Record payment</Button><Button type="button" variant="ghost" onClick={() => setPay({ ...pay, amount: String(balance) })}>Full balance</Button></div>
              </form>
              <div className="mt-6 border-t pt-4">
                <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Adjustments</div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Discount ₹"><Input type="number" min={0} value={a.discount} onChange={(e) => setAdj({ ...a, discount: e.target.value })} /></Field>
                  <Field label="Tax ₹"><Input type="number" min={0} value={a.tax} onChange={(e) => setAdj({ ...a, tax: e.target.value })} /></Field>
                </div>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="outline" disabled={busy || !adj} onClick={() => run(async () => { const { error } = await supabase.from("invoices").update({ discount: Number(a.discount), tax: Number(a.tax) }).eq("id", inv.id); if (error) throw error; }, "Invoice updated").then(() => { setAdj(null); refetch(); })}>Apply</Button>
                  {Number(inv.amount_paid) === 0 && <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => run(async () => { const { error } = await supabase.from("invoices").update({ status: "cancelled" }).eq("id", inv.id); if (error) throw error; }, "Invoice cancelled").then(() => refetch())}>Cancel invoice</Button>}
                </div>
              </div>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}
