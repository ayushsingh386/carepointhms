import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty, Field, PageHeader, Stat, StatusBadge } from "@/components/hms/ui";
import { Modal, PatientPicker, useAction } from "@/components/hms/kit";
import { can, fmtDate, money, supabase, useMe, useSb } from "@/lib/hms";

export const Route = createFileRoute("/_authenticated/billing/")({
  head: () => ({ meta: [{ title: "Billing — CarePoint HMS" }] }),
  component: Billing,
});

function Billing() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const { data } = useSb(["invoices", status], async () => {
    let qb = supabase.from("invoices").select("*, patients(full_name, uhid)").order("created_at", { ascending: false }).limit(200);
    if (status) qb = qb.eq("status", status as any);
    const { data, error } = await qb;
    if (error) throw error;
    return data as any[];
  });
  const outstanding = (data ?? []).filter((i) => i.status !== "cancelled").reduce((s, i) => s + Number(i.total) - Number(i.amount_paid), 0);

  return (
    <div>
      <PageHeader title="Billing" subtitle="Invoices, payments and outstanding balances"
        actions={can(me, "billing", "receptionist") && <Button onClick={() => setOpen(true)}>New invoice</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Invoices shown" value={data?.length ?? "—"} />
        <Stat label="Outstanding" value={money(outstanding)} />
      </div>
      <select className="native-select mb-4 w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All statuses</option><option value="unpaid">Unpaid</option><option value="partially_paid">Partially paid</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option>
      </select>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="data-table">
          <thead><tr><th>Invoice</th><th>Patient</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
          <tbody>{(data ?? []).map((i) => (
            <tr key={i.id}>
              <td><Link to="/billing/$invoiceId" params={{ invoiceId: i.id }} className="font-mono text-primary">{i.invoice_number}</Link></td>
              <td>{i.patients?.full_name}<div className="text-xs text-muted-foreground">{i.patients?.uhid}</div></td>
              <td>{fmtDate(i.created_at)}</td><td>{money(i.total)}</td><td>{money(i.amount_paid)}</td>
              <td className={Number(i.total) - Number(i.amount_paid) > 0 && i.status !== "cancelled" ? "font-medium text-destructive" : ""}>{money(Number(i.total) - Number(i.amount_paid))}</td>
              <td><StatusBadge status={i.status} /></td>
            </tr>
          ))}</tbody>
        </table>
        {data && data.length === 0 && <Empty>No invoices</Empty>}
      </div>
      <Modal open={open} onOpenChange={setOpen} title="New invoice">
        <NewInvoice onDone={(id) => { setOpen(false); navigate({ to: "/billing/$invoiceId", params: { invoiceId: id } }); }} />
      </Modal>
    </div>
  );
}

function NewInvoice({ onDone }: { onDone: (id: string) => void }) {
  const [patient, setPatient] = useState<any>(null);
  const { run, busy } = useAction();
  const go = (auto: boolean) => {
    let id = "";
    run(async () => {
      if (auto) {
        const { data, error } = await supabase.rpc("generate_patient_invoice", { _patient: patient.id });
        if (error) throw error;
        id = data as string;
      } else {
        const { data, error } = await supabase.from("invoices").insert({ patient_id: patient.id }).select("id").single();
        if (error) throw error;
        id = data.id;
      }
    }, "Invoice created").then((ok) => { if (ok) onDone(id); });
  };
  return (
    <div className="space-y-4">
      <Field label="Patient"><PatientPicker value={patient} onChange={setPatient} /></Field>
      <p className="text-sm text-muted-foreground">Auto-generate pulls every unbilled consultation, lab test, dispensed medicine and bed charge for this patient.</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={!patient || busy} onClick={() => go(false)}>Blank invoice</Button>
        <Button disabled={!patient || busy} onClick={() => go(true)}>Generate from services</Button>
      </div>
    </div>
  );
}
