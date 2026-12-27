import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { InviteOnboardingView } from "@/features/auth-gateway/components/InviteOnboardingView";

const inviteSearchSchema = z
  .object({
    code: z.string().optional(),
    email: z.string().optional(),
  })
  .strip();

export const Route = createFileRoute("/auth/invite")({
  validateSearch: inviteSearchSchema,
  component: InviteRoute,
});

function InviteRoute() {
  const { code, email } = Route.useSearch();
  return <InviteOnboardingView inviteCode={code} emailHint={email} />;
}
