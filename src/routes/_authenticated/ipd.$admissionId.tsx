import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Empty } from "@/components/hms/ui";

export const Route = createFileRoute("/_authenticated/ipd/$admissionId")({
  head: () => ({ meta: [{ title: "Admission — CarePoint HMS" }] }),
  component: () => (
    <div>
      <PageHeader title="Admission" />
      <Empty>This screen is not built yet.</Empty>
    </div>
  ),
});
