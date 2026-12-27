import { createFileRoute } from "@tanstack/react-router";
import { SubscribePreferencesView } from "@/features/public-blog/components/SubscribePreferencesView";

export const Route = createFileRoute("/_public/subscribe/preferences")({
  component: SubscribePreferencesView,
});
