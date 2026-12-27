import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { TaxonomyManagerView } from "@/features/admin-taxonomy/components/TaxonomyManagerView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/taxonomy")({
  component: AdminTaxonomyRoute,
});

function AdminTaxonomyRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <TaxonomyManagerView readOnly={readOnly} />;
}
