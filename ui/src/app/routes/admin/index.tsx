import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AdminDashboardView } from "@/features/admin-dashboard/components/AdminDashboardView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

const dashboardSearchSchema = z
  .object({
    range: z.enum(["7D", "30D", "90D"]).catch("7D"),
  })
  .strip();

export const Route = createFileRoute("/admin/")({
  validateSearch: dashboardSearchSchema,
  component: AdminDashboardRoute,
});

function AdminDashboardRoute() {
  const { range } = Route.useSearch();
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <AdminDashboardView range={range} readOnly={readOnly} />;
}
