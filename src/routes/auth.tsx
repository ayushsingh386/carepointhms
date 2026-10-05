import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/hms/ui";
import { supabase } from "@/integrations/supabase/client";
import { bootstrapAdmin, getBootstrapStatus } from "@/lib/admin.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Staff sign in — CarePoint HMS" },
      { name: "description", content: "Sign in to the CarePoint hospital management system." },
      { property: "og:title", content: "Staff sign in — CarePoint HMS" },
      { property: "og:description", content: "Sign in to the CarePoint hospital management system." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const statusFn = useServerFn(getBootstrapStatus);
  const setupFn = useServerFn(bootstrapAdmin);
  const { data: status, refetch } = useQuery({ queryKey: ["bootstrap"], queryFn: () => statusFn() });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      toast.error(error.message.includes("banned") ? "This account has been deactivated." : error.message);
      return;
    }
    navigate({ to: "/dashboard", replace: true });
  };

  const setup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await setupFn({ data: { email, password, full_name: name } });
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      toast.success("Administrator account created");
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      toast.error((err as Error).message);
      refetch();
    } finally {
      setBusy(false);
    }
  };

  const needsSetup = status?.needsSetup;
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-2 font-display text-lg font-extrabold text-primary">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">+</span> CarePoint HMS
        </div>
        <h1 className="text-xl font-bold">{needsSetup ? "Set up the first administrator" : "Staff sign in"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {needsSetup ? "No admin exists yet. This account will manage all staff." : "Accounts are created by your hospital administrator."}
        </p>
        <form onSubmit={needsSetup ? setup : signIn} className="mt-6 space-y-4">
          {needsSetup && (
            <Field label="Full name">
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          )}
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password">
            <Input type="password" required minLength={needsSetup ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" disabled={busy || status === undefined}>
            {busy ? "Please wait…" : needsSetup ? "Create admin & sign in" : "Sign in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
