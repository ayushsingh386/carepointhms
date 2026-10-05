import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { errMsg, supabase, useSb, age } from "@/lib/hms";

export function useForm<T extends Record<string, string>>(init: T) {
  const [f, setF] = useState<T>(init);
  const bind = (k: keyof T) => ({
    value: f[k],
    onChange: (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value })),
  });
  return { f, setF, bind, reset: () => setF(init) };
}

/** Converts "" to null so optional columns stay empty. */
export function clean<T extends Record<string, unknown>>(o: T): any {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) out[k] = v === "" ? null : v;
  return out;
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast.success(ok);
      return true;
    } catch (e) {
      toast.error(errMsg(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

export function Modal({ open, onOpenChange, title, children, wide }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={wide ? "max-h-[90vh] max-w-3xl overflow-y-auto" : "max-h-[90vh] max-w-lg overflow-y-auto"}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function PatientPicker({ value, onChange }: { value: any | null; onChange: (p: any | null) => void }) {
  const [term, setTerm] = useState("");
  const { data } = useSb(["patient-search", term], async () => {
    let qb = supabase.from("patients").select("id, uhid, full_name, phone, date_of_birth, gender").order("created_at", { ascending: false }).limit(8);
    const t = term.trim().replace(/[,()]/g, "");
    if (t) qb = qb.or(`uhid.ilike.%${t}%,full_name.ilike.%${t}%,phone.ilike.%${t}%`);
    const { data } = await qb;
    return data ?? [];
  }, !value);
  if (value)
    return (
      <div className="flex items-center justify-between rounded-md border bg-secondary px-3 py-2 text-sm">
        <span>
          <b>{value.full_name}</b> <span className="text-muted-foreground">· {value.uhid}</span>
        </span>
        <button type="button" className="text-xs text-primary underline" onClick={() => onChange(null)}>
          Change
        </button>
      </div>
    );
  return (
    <div>
      <Input placeholder="Search by UHID, name or phone" value={term} onChange={(e) => setTerm(e.target.value)} />
      <div className="mt-1 max-h-48 overflow-y-auto rounded-md border">
        {(data ?? []).map((p: any) => (
          <button type="button" key={p.id} onClick={() => onChange(p)} className="flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-accent">
            <span>{p.full_name}</span>
            <span className="text-muted-foreground">
              {p.uhid} · {p.phone ?? "—"} · {age(p.date_of_birth)}
            </span>
          </button>
        ))}
        {data && data.length === 0 && <div className="px-3 py-2 text-sm text-muted-foreground">No patients found</div>}
      </div>
    </div>
  );
}

export function useDoctors() {
  return useSb(["doctors"], async () => {
    const { data, error } = await supabase.from("doctors").select("*, departments(name)").order("full_name");
    if (error) throw error;
    return data as any[];
  });
}
