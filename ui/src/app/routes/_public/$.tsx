import { createFileRoute } from "@tanstack/react-router";
import { NotFoundView } from "@/features/public-blog/components/NotFoundView";

export const Route = createFileRoute("/_public/$")({
  component: NotFoundView,
});
