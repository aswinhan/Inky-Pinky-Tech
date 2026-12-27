import { useState, type SyntheticEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Compass, Search } from "lucide-react";
import { useAppShellStore } from "@/stores/app-shell.store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

/**
 * Page 14 — Playful interactive 404 route with embedded search.
 */
export function NotFoundView() {
  const [query, setQuery] = useState("");
  const setCommandPaletteOpen = useAppShellStore((s) => s.setCommandPaletteOpen);

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setCommandPaletteOpen(true);
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 py-12 text-center">
      <div className="inline-flex h-16 w-16 items-center justify-center rounded-pill bg-surface-code text-action-primary shadow-raised">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </div>
      <Badge variant="accent" className="font-mono tabular-nums">
        HTTP 404 · Slice Not Found
      </Badge>
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-text-primary lg:text-5xl">
        This route wandered off the dependency graph.
      </h1>
      <p className="max-w-md text-base text-text-muted">
        Maybe the slug moved, or maybe it&rsquo;s still brewing in draft. Search for
        an article or head back to the feed.
      </p>

      <Card className="w-full max-w-md">
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label htmlFor="not-found-search" className="sr-only">
              Search articles and quizzes
            </label>
            <Input
              id="not-found-search"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              placeholder="Search articles, series, quizzes..."
            />
            <Button type="submit" variant="primary" size="md">
              <Search className="h-4 w-4" aria-hidden="true" />
              Find
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-10 items-center gap-2 rounded-pill bg-action-primary px-5 text-sm font-bold text-action-primary-fg hover:bg-action-primary-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home Feed
        </Link>
        <Link
          to="/series"
          className="inline-flex h-10 items-center gap-2 rounded-pill border border-border-subtle bg-surface-chrome px-5 text-sm font-semibold text-text-primary hover:bg-surface-muted"
        >
          Explore Series
        </Link>
      </div>
    </div>
  );
}
