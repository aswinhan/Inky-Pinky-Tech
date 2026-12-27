import { createFileRoute } from "@tanstack/react-router";
import { UsesView } from "@/features/portfolio/components/UsesView";

export const Route = createFileRoute("/_public/uses")({
  component: UsesView,
});
