import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AccessDeniedView } from "@/features/auth-gateway/components/AccessDeniedView";

const accessDeniedSearchSchema = z
  .object({
    traceId: z.string().optional(),
    requiredRole: z.string().optional(),
  })
  .strip();

export const Route = createFileRoute("/auth/access-denied")({
  validateSearch: accessDeniedSearchSchema,
  component: AccessDeniedRoute,
});

function AccessDeniedRoute() {
  const { traceId, requiredRole } = Route.useSearch();
  return <AccessDeniedView traceId={traceId} requiredRole={requiredRole} />;
}
