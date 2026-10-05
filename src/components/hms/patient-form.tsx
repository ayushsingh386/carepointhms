import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/hms/ui";
import { clean, useAction, useForm } from "@/components/hms/kit";
import { supabase } from "@/lib/hms";

export function PatientForm({ patient, onDone }: { patient?: any; onDone: (id: string) => void }) {
  const p = patient ?? {};
  const { f, bind } = useForm({
    full_name: p.full_name ?? "", date_of_birth: p.date_of_birth ?? "", gender: p.gender ?? "", phone: p.phone ?? "",
    email: p.email ?? "", address: p.address ?? "", blood_group: p.blood_group ?? "", allergies: p.allergies ?? "",
    medical_history: p.medical_history ?? "", emergency_contact_name: p.emergency_contact_name ?? "", emergency_contact_phone: p.emergency_contact_phone ?? "",
  });
  const { busy, run } = useAction();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let id = p.id as string;
    run(async () => {
      if (patient) {
        const { error } = await supabase.from("patients").update(clean(f)).eq("id", p.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("patients").insert(clean(f)).select("id, uhid").single();
        if (error) throw error;
        id = data.id;
      }
    }, patient ? "Patient updated" : "Patient registered").then((ok) => ok && onDone(id));
  };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label="Full name *" className="sm:col-span-2"><Input required {...bind("full_name")} /></Field>
      <Field label="Date of birth"><Input type="date" {...bind("date_of_birth")} /></Field>
      <Field label="Gender">
        <select className="native-select" {...bind("gender")}><option value="">—</option><option>Male</option><option>Female</option><option>Other</option></select>
      </Field>
      <Field label="Phone"><Input {...bind("phone")} /></Field>
      <Field label="Email"><Input type="email" {...bind("email")} /></Field>
      <Field label="Address" className="sm:col-span-2"><Input {...bind("address")} /></Field>
      <Field label="Blood group">
        <select className="native-select" {...bind("blood_group")}>
          <option value="">—</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => <option key={b}>{b}</option>)}
        </select>
      </Field>
      <Field label="Allergies"><Input placeholder="e.g. Penicillin" {...bind("allergies")} /></Field>
      <Field label="Medical history" className="sm:col-span-2"><Textarea rows={2} {...bind("medical_history")} /></Field>
      <Field label="Emergency contact name"><Input {...bind("emergency_contact_name")} /></Field>
      <Field label="Emergency contact phone"><Input {...bind("emergency_contact_phone")} /></Field>
      <div className="sm:col-span-2 flex justify-end"><Button disabled={busy}>{patient ? "Save changes" : "Register patient"}</Button></div>
    </form>
  );
}
