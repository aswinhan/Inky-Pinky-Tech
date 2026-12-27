import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { SiteSettingsView } from "@/features/admin-settings/components/SiteSettingsView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/settings/")({
  component: SiteSettingsRoute,
});

function SiteSettingsRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <SiteSettingsView readOnly={readOnly} />;
}
