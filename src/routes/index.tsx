import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Activity, BedDouble, FlaskConical, Pill, Receipt, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CarePoint HMS — Hospital operations in one place" },
      { name: "description", content: "Register patients, run OPD, lab, pharmacy, billing, admissions and discharge from one connected system." },
      { property: "og:title", content: "CarePoint HMS — Hospital operations in one place" },
      { property: "og:description", content: "Register patients, run OPD, lab, pharmacy, billing, admissions and discharge from one connected system." },
    ],
  }),
  component: Index,
});

const STEPS = [
  { icon: Activity, t: "Registration & appointments" },
  { icon: Stethoscope, t: "OPD consultation & EMR" },
  { icon: FlaskConical, t: "Laboratory orders & results" },
  { icon: Pill, t: "Pharmacy dispensing & stock" },
  { icon: Receipt, t: "Billing & payments" },
  { icon: BedDouble, t: "Admission, beds & discharge" },
];

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 font-display text-lg font-extrabold text-primary">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">+</span> CarePoint HMS
        </div>
        <Button asChild>
          <Link to="/auth">Staff sign in</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-20 pt-16">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Hospital Management System</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight md:text-5xl">
          One connected record from the front desk to discharge.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Every consultation, prescription, lab result, invoice and bed movement is linked to the patient — so each team sees exactly what it needs.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/auth">Sign in to your workspace</Link>
        </Button>
        <div className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.t} className="stat-card flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-md bg-secondary text-primary">
                <s.icon className="h-5 w-5" />
              </span>
              <div>
                <div className="font-mono text-xs text-muted-foreground">Step {i + 1}</div>
                <div className="font-medium">{s.t}</div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
