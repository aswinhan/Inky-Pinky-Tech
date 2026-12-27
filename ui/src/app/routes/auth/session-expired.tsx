import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SessionExpiredView } from "@/features/auth-gateway/components/SessionExpiredView";

const sessionExpiredSearchSchema = z
  .object({
    returnUrl: z.string().optional(),
  })
  .strip();

export const Route = createFileRoute("/auth/session-expired")({
  validateSearch: sessionExpiredSearchSchema,
  component: SessionExpiredRoute,
});

function SessionExpiredRoute() {
  const { returnUrl } = Route.useSearch();
  return <SessionExpiredView returnUrl={returnUrl} />;
}
