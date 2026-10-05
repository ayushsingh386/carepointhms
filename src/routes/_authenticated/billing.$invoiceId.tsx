import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Empty } from "@/components/hms/ui";

export const Route = createFileRoute("/_authenticated/billing/$invoiceId")({
  head: () => ({ meta: [{ title: "Invoice — CarePoint HMS" }] }),
  component: () => (
    <div>
      <PageHeader title="Invoice" />
      <Empty>This screen is not built yet.</Empty>
    </div>
  ),
});
