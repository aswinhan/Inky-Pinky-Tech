import { Link } from "@tanstack/react-router";
import { ArrowRight, Code2, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PROJECT_CASE_STUDIES } from "../data/portfolio-content";

/**
 * Page 4 — Engineering Case Studies (`/projects`).
 */
export function ProjectsView() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <Badge variant="accent" className="w-fit">
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          Portfolio &amp; Case Studies
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary lg:text-4xl">
          Selected Architecture Case Studies
        </h1>
        <p className="max-w-2xl text-base text-text-muted">
          Production systems designed with strict invariants, measurable latency
          budgets, and clean operational boundaries.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {PROJECT_CASE_STUDIES.map((project) => (
          <Card
            key={project.id}
            className="flex h-full flex-col justify-between transition-shadow hover:shadow-raised"
          >
            <CardHeader>
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-text-muted">
                <Layers className="h-4 w-4 text-action-primary" aria-hidden="true" />
                <span>{project.tagline}</span>
              </div>
              <CardTitle className="text-xl">{project.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-sm leading-relaxed text-text-muted">
                {project.description}
              </p>
              <div className="rounded-xl border border-border-subtle bg-surface-canvas px-3.5 py-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Outcome
                </p>
                <p className="mt-0.5 text-sm font-medium text-text-primary">
                  {project.impact}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <Badge key={tech} variant="tonal" className="font-mono text-[11px]">
                    {tech}
                  </Badge>
                ))}
              </div>
            </CardContent>
            <CardFooter>
              <span className="text-xs font-semibold text-text-muted">
                {project.repoLabel}
              </span>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1 rounded-pill bg-action-primary px-3.5 py-1.5 text-xs font-bold text-action-primary-fg hover:bg-action-primary-hover"
              >
                Discuss
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
