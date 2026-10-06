export { can, fmtDateTime, supabase, useMe, useSb } from "@/lib/hms";

export function cn_bed(status: string) {
  const base = "rounded-md border p-2 transition-colors";
  if (status === "occupied") return `${base} border-destructive/30 bg-destructive/10 hover:bg-destructive/15`;
  if (status === "maintenance") return `${base} bg-muted text-muted-foreground`;
  return `${base} border-success/30 bg-success/10`;
}
