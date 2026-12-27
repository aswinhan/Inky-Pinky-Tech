import { createFileRoute } from "@tanstack/react-router";
import { ProjectsView } from "@/features/portfolio/components/ProjectsView";

export const Route = createFileRoute("/_public/projects")({
  component: ProjectsView,
});
