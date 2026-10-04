import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export { supabase };
export type AppRole = Database["public"]["Enums"]["app_role"];

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Admin",
  receptionist: "Receptionist",
  doctor: "Doctor",
  nurse: "Nurse",
  lab_technician: "Lab Technician",
  pharmacist: "Pharmacist",
  billing: "Billing Staff",
};

export function errMsg(e: unknown): string {
  const err = e as { message?: string; code?: string };
  if (err?.code === "23505" && err.message?.includes("appointments_no_double_booking"))
    return "This doctor is already booked at that date and time.";
  if (err?.code === "42501") return "You don't have permission to do this.";
  return err?.message ?? "Something went wrong";
}

/** Throws on supabase error, returns data. */
export async function q<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}

export function useSb<T>(key: QueryKey, fn: () => Promise<T>, enabled = true) {
  return useQuery({ queryKey: key, queryFn: fn, enabled });
}

export function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export const money = (n: number | null | undefined) =>
  "₹" + Number(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const fmtDateTime = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const age = (dob: string | null | undefined) => {
  if (!dob) return "—";
  const ms = Date.now() - new Date(dob).getTime();
  return Math.floor(ms / (365.25 * 86400000)) + "y";
};

export const label = (s: string | null | undefined) => (s ? s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—");

type Me = { id: string; email: string; full_name: string; is_active: boolean; roles: AppRole[]; doctorId: string | null };

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    staleTime: 60_000,
    queryFn: async (): Promise<Me | null> => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const [{ data: p }, { data: r }, { data: d }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", u.user.id),
        supabase.from("doctors").select("id").eq("user_id", u.user.id).maybeSingle(),
      ]);
      return {
        id: u.user.id,
        email: u.user.email ?? "",
        full_name: p?.full_name ?? u.user.email ?? "",
        is_active: p?.is_active ?? false,
        roles: (r ?? []).map((x) => x.role),
        doctorId: d?.id ?? null,
      };
    },
  });
}

export function can(me: Me | null | undefined, ...roles: AppRole[]) {
  if (!me) return false;
  return me.roles.includes("admin") || roles.some((r) => me.roles.includes(r));
}
