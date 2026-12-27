import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RbacSettingsView } from "@/features/admin-rbac/components/RbacSettingsView";
import { isTenantAdmin, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/settings/rbac")({
  component: RbacSettingsRoute,
});

function RbacSettingsRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !isTenantAdmin(session);
  return <RbacSettingsView readOnly={readOnly} />;
}
