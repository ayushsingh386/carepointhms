import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Empty } from "@/components/hms/ui";

export const Route = createFileRoute("/_authenticated/discharge/$admissionId")({
  head: () => ({ meta: [{ title: "Discharge summary — CarePoint HMS" }] }),
  component: () => (
    <div>
      <PageHeader title="Discharge summary" />
      <Empty>This screen is not built yet.</Empty>
    </div>
  ),
});
