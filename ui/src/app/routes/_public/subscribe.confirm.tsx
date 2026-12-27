import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SubscribeConfirmView } from "@/features/public-blog/components/SubscribeConfirmView";

const confirmSearchSchema = z.object({
  token: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/_public/subscribe/confirm")({
  validateSearch: (search) => confirmSearchSchema.parse(search),
  component: SubscribeConfirmRoute,
});

function SubscribeConfirmRoute() {
  const { token } = Route.useSearch();
  return <SubscribeConfirmView token={token} />;
}
