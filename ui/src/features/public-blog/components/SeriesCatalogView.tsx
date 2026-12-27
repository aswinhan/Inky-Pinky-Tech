import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Circle, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryView } from "@/components/feedback/QueryView";
import { cn } from "@/lib/cn";
import { publicSeriesQueryOptions } from "../api/queries";

const SERIES_TOPICS = [
  { slug: "all", label: "All Tracks" },
  { slug: "dotnet", label: ".NET 10" },
  { slug: "react", label: "React 19" },
  { slug: "security", label: "Security" },
] as const;

const FLAGSHIP_ROADMAP = [
  { step: 1, title: "Clean Slice Module Boundaries", done: true },
  { step: 2, title: "EF Core 10 Named Query Filters", done: true },
  { step: 3, title: "Duende BFF & Anti-Forgery Security", done: false },
  { step: 4, title: "Safe Markdown AST & Directives", done: false },
  { step: 5, title: "Aspire + Respawn CI Gates", done: false },
] as const;

export interface SeriesCatalogViewProps {
  activeTag: string;
  onTagChange: (tag: string) => void;
}

/**
 * Page 3 — Guided Learning Tracks Catalog (`/series`).
 */
export function SeriesCatalogView({
  activeTag,
  onTagChange,
}: SeriesCatalogViewProps) {
  const seriesQuery = useQuery(publicSeriesQueryOptions());

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Badge variant="accent" className="w-fit">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Guided Learning Tracks
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary lg:text-4xl">
            Structured Series Roadmaps
          </h1>
          <p className="max-w-2xl text-base text-text-muted">
            Follow step-by-step multi-part tracks designed to take you from core
            architecture invariants to production deployment.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter series by topic"
          className="flex flex-wrap gap-2"
        >
          {SERIES_TOPICS.map((topic) => {
            const isSelected = activeTag === topic.slug;
            return (
              <button
                key={topic.slug}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onTagChange(topic.slug);
                }}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center rounded-pill px-4 text-xs font-semibold transition-colors",
                  isSelected
                    ? "bg-action-primary text-action-primary-fg shadow-card"
                    : "border border-border-subtle bg-surface-card text-text-primary hover:bg-surface-chrome",
                )}
              >
                {topic.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Deep Navy Flagship Track Hero with 5-part roadmap */}
      <section className="grid gap-6 rounded-card-lg bg-surface-code p-6 text-text-on-code shadow-raised lg:grid-cols-12 lg:p-8">
        <div className="flex flex-col justify-between gap-4 lg:col-span-6">
          <div className="flex flex-col gap-3">
            <Badge variant="accent" className="w-fit">
              Flagship 5-Part Track
            </Badge>
            <h2 className="font-display text-2xl font-extrabold leading-tight text-text-on-code lg:text-3xl">
              Production .NET 10 + React 19 Clean Slice Architecture
            </h2>
            <p className="text-sm leading-relaxed text-text-on-footer-muted sm:text-base">
              Build a zero-warning modular monolith with Duende BFF security,
              strict semantic Tailwind v4 tokens, and interactive learning widgets.
            </p>
          </div>
          <Link
            to="/series/$slug"
            params={{ slug: "clean-slice-dotnet-10" }}
            className="inline-flex h-11 w-fit items-center gap-2 rounded-pill bg-action-primary px-6 text-sm font-bold text-action-primary-fg hover:bg-action-primary-hover"
          >
            Open track roadmap
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ol className="flex flex-col gap-2.5 lg:col-span-6">
          {FLAGSHIP_ROADMAP.map((item) => (
            <li
              key={item.step}
              className="flex items-center gap-3 rounded-xl border border-text-on-footer-muted/20 bg-surface-footer/70 px-4 py-3"
            >
              {item.done ? (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-status-success"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="h-5 w-5 shrink-0 text-action-primary"
                  aria-hidden="true"
                />
              )}
              <span className="font-mono text-xs text-text-on-footer-muted tabular-nums">
                0{item.step}
              </span>
              <span className="text-sm font-semibold text-text-on-code">
                {item.title}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* 2-Column Series Catalog Grid */}
      <QueryView
        isLoading={seriesQuery.isLoading}
        isError={seriesQuery.isError}
        error={seriesQuery.error}
        data={seriesQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => {
          void seriesQuery.refetch();
        }}
        emptyState={{
          title: "No series tracks published yet",
          description:
            "Check back soon as new multi-part interactive roadmaps are released.",
        }}
      >
        {(items) => {
          const filtered =
            activeTag === "all"
              ? items
              : items.filter(
                  (item) =>
                    item.slug.toLowerCase().includes(activeTag.toLowerCase()) ||
                    item.description.toLowerCase().includes(activeTag.toLowerCase()),
                );

          if (filtered.length === 0) {
            return (
              <Card>
                <CardContent className="p-8 text-center">
                  <p className="text-sm text-text-muted">
                    No series match this filter. Try switching to All Tracks.
                  </p>
                </CardContent>
              </Card>
            );
          }

          return (
            <div className="grid gap-5 md:grid-cols-2">
              {filtered.map((series) => (
                <Card
                  key={series.id}
                  className="flex flex-col justify-between transition-shadow hover:shadow-raised"
                >
                  <CardHeader>
                    <Badge variant="tonal" className="w-fit font-mono tabular-nums">
                      {series.postCount} parts
                    </Badge>
                    <CardTitle className="text-xl">{series.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-text-muted">
                      {series.description}
                    </p>
                  </CardContent>
                  <CardFooter>
                    <span className="font-mono text-xs text-text-muted">
                      /{series.slug}
                    </span>
                    <Link
                      to="/series/$slug"
                      params={{ slug: series.slug }}
                      className="inline-flex items-center gap-1 rounded-pill bg-action-primary px-4 py-1.5 text-xs font-bold text-action-primary-fg hover:bg-action-primary-hover"
                    >
                      View Track
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          );
        }}
      </QueryView>
    </div>
  );
}
