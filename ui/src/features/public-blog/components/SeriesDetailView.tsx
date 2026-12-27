import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Clock, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryView } from "@/components/feedback/QueryView";
import { formatPublishedDate, publicFeedQueryOptions } from "../api/queries";

export interface SeriesDetailViewProps {
  slug: string;
}

/**
 * Guided Learning Track Detail (`/series/$slug`).
 */
export function SeriesDetailView({ slug }: SeriesDetailViewProps) {
  const postsQuery = useQuery(publicFeedQueryOptions({ series: slug, limit: 20 }));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3 rounded-card-lg bg-surface-code p-6 text-text-on-code shadow-raised lg:p-8">
        <Link
          to="/series"
          className="inline-flex w-fit items-center gap-1.5 rounded-pill border border-text-on-footer-muted/30 px-3 py-1 text-xs font-semibold text-text-on-code hover:bg-surface-footer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Series
        </Link>
        <Badge variant="accent" className="w-fit">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Series Track
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-on-code lg:text-4xl">
          {slug.replace(/-/g, " ")}
        </h1>
        <p className="max-w-2xl text-sm text-text-on-footer-muted sm:text-base">
          Complete each interactive guide in order to build end-to-end mastery.
        </p>
      </div>

      <QueryView
        isLoading={postsQuery.isLoading}
        isError={postsQuery.isError}
        error={postsQuery.error}
        data={postsQuery.data}
        isEmpty={(data) => data.items.length === 0}
        onRetry={() => {
          void postsQuery.refetch();
        }}
        emptyState={{
          title: "No lessons in this track yet",
          description: "Lessons assigned to this series slug will appear here.",
        }}
      >
        {(data) => (
          <ol className="flex flex-col gap-4">
            {data.items.map((post, idx) => (
              <li key={post.id}>
                <Card className="transition-shadow hover:shadow-raised">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent" className="font-mono tabular-nums">
                        Part {idx + 1}
                      </Badge>
                      {post.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="tonal">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <CardTitle className="text-xl">
                      <Link
                        to="/posts/$slug"
                        params={{ slug: post.slug }}
                        className="hover:underline"
                      >
                        {post.title}
                      </Link>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-text-muted">{post.excerpt}</p>
                  </CardContent>
                  <CardFooter>
                    <div className="flex items-center gap-3 font-mono text-xs text-text-muted tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {post.readingTimeMinutes} min
                      </span>
                      <span>{formatPublishedDate(post.publishedAtUtc)}</span>
                    </div>
                    <Link
                      to="/posts/$slug"
                      params={{ slug: post.slug }}
                      className="inline-flex items-center gap-1 rounded-pill bg-action-primary px-4 py-1.5 text-xs font-bold text-action-primary-fg hover:bg-action-primary-hover"
                    >
                      Start lesson
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </CardFooter>
                </Card>
              </li>
            ))}
          </ol>
        )}
      </QueryView>
    </div>
  );
}
