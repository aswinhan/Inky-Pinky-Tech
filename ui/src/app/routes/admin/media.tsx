import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { MediaVaultView } from "@/features/admin-media/components/MediaVaultView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/media")({
  component: AdminMediaRoute,
});

function AdminMediaRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <MediaVaultView readOnly={readOnly} />;
}
