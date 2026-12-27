import { createFileRoute } from "@tanstack/react-router";
import { AboutView } from "@/features/portfolio/components/AboutView";

export const Route = createFileRoute("/_public/about")({
  component: AboutView,
});
