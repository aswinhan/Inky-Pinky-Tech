import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { SeoRedirectsView } from "@/features/admin-seo/components/SeoRedirectsView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/seo")({
  component: AdminSeoRoute,
});

function AdminSeoRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <SeoRedirectsView readOnly={readOnly} />;
}
