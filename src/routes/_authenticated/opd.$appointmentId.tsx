import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Empty } from "@/components/hms/ui";

export const Route = createFileRoute("/_authenticated/opd/$appointmentId")({
  head: () => ({ meta: [{ title: "Consultation — CarePoint HMS" }] }),
  component: () => (
    <div>
      <PageHeader title="Consultation" />
      <Empty>This screen is not built yet.</Empty>
    </div>
  ),
});
