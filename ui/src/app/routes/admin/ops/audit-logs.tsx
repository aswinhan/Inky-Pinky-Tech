import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import {
  AuditLogsView,
  type AuditLogsFilters,
} from "@/features/admin-audit/components/AuditLogsView";

const auditSearchSchema = z
  .object({
    q: z.string().optional(),
    module: z.string().optional(),
    status: z.enum(["Success", "Denied", "Failure"]).optional(),
    cursor: z.string().optional(),
  })
  .strip();

export const Route = createFileRoute("/admin/ops/audit-logs")({
  validateSearch: (search) => auditSearchSchema.parse(search),
  component: AuditLogsRoute,
});

function AuditLogsRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const handleFiltersChange = (next: AuditLogsFilters): void => {
    void navigate({
      search: next,
      replace: true,
    });
  };

  return (
    <AuditLogsView filters={search} onFiltersChange={handleFiltersChange} />
  );
}
