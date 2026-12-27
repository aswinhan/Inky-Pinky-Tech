import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AudienceCrmView } from "@/features/admin-audience/components/AudienceCrmView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/audience")({
  component: AudienceRoute,
});

function AudienceRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <AudienceCrmView readOnly={readOnly} />;
}
