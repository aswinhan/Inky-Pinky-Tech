import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { OpsBackupsView } from "@/features/admin-ops/components/OpsBackupsView";
import { isTenantAdmin, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/ops/backups")({
  component: OpsBackupsRoute,
});

function OpsBackupsRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !isTenantAdmin(session);
  return <OpsBackupsView readOnly={readOnly} />;
}
