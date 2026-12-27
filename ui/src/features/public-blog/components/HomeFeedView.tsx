import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryView } from "@/components/feedback/QueryView";
import { cn } from "@/lib/cn";
import {
  formatPublishedDate,
  publicFeedQueryOptions,
  publicTagsQueryOptions,
  type PostSummaryDto,
} from "../api/queries";
import type { QuizDirectiveData } from "../types";
import { QuizDirectiveCard } from "./directives/QuizDirectiveCard";
import { NewsletterSubscribeCard } from "./NewsletterSubscribeCard";

const DAILY_CODE_QUIZ: QuizDirectiveData = {
  title: "Daily Code Quiz",
  question:
    "In EF Core 10, how should you disable a single Named Query Filter without turning off TenantIsolation?",
  options: [
    {
      id: "a",
      label: ".IgnoreQueryFilters() with no arguments",
      isCorrect: false,
    },
    {
      id: "b",
      label: ".IgnoreQueryFilters([\"SoftDelete\"])",
      isCorrect: true,
    },
    {
      id: "c",
      label: "Switch to raw SQL with Dapper",
      isCorrect: false,
    },
  ],
  explanation:
    "Passing the filter name array preserves TenantIsolation while selectively opting out of SoftDelete.",
};

const DEFAULT_TOPIC_CHIPS = [
  { slug: "all", name: "All Topics" },
  { slug: "dotnet", name: ".NET 10" },
  { slug: "react", name: "React 19" },
  { slug: "architecture", name: "Architecture" },
  { slug: "security", name: "Security" },
  { slug: "sql", name: "SQL 2025" },
] as const;

export interface HomeFeedViewProps {
  activeTag: string;
  onTagChange: (tag: string) => void;
}

function FeedLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading articles"
      className="flex flex-col gap-6"
    >
      <div className="h-52 w-full animate-pulse rounded-card-lg bg-surface-chrome" />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-card bg-surface-chrome" />
        <div className="h-64 animate-pulse rounded-card bg-surface-chrome" />
        <div className="h-64 animate-pulse rounded-card bg-surface-chrome" />
      </div>
      <span className="sr-only">Loading articles...</span>
    </div>
  );
}

function ArticleCard({
  post,
  featured = false,
}: {
  post: PostSummaryDto;
  featured?: boolean;
}) {
  return (
    <Card
      className={cn(
        "flex h-full flex-col justify-between transition-all duration-150 hover:border-border-strong hover:shadow-raised",
        featured && "lg:grid lg:grid-cols-12 lg:items-stretch",
      )}
    >
      {featured ? (
        <div className="flex flex-col justify-between rounded-t-card bg-surface-code p-6 text-text-on-code lg:col-span-5 lg:rounded-l-card lg:rounded-tr-none lg:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Featured Guide</Badge>
            {post.hasInteractiveQuiz ? (
              <Badge variant="navy" className="border border-action-primary/50">
                Interactive Quiz
              </Badge>
            ) : null}
          </div>
          <div className="mt-8 flex flex-col gap-2">
            <p className="font-mono text-xs uppercase tracking-wide text-text-on-footer-muted">
              {post.seriesSlug ? `Series · ${post.seriesSlug}` : "Deep-Dive Article"}
            </p>
            <p className="font-display text-xl font-bold leading-snug text-text-on-code">
              {post.readingTimeMinutes} min hands-on walkthrough
            </p>
          </div>
        </div>
      ) : null}

      <div className={cn("flex flex-1 flex-col justify-between", featured && "lg:col-span-7")}>
        <CardHeader className={cn(featured && "p-6 lg:p-8")}>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            {post.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="tonal">
                {tag}
              </Badge>
            ))}
            {!featured && post.hasInteractiveQuiz ? (
              <Badge variant="accent">Quiz</Badge>
            ) : null}
          </div>
          <CardTitle className={cn(featured ? "text-2xl lg:text-3xl" : "text-xl")}>
            <Link
              to="/posts/$slug"
              params={{ slug: post.slug }}
              className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              {post.title}
            </Link>
          </CardTitle>
        </CardHeader>

        <CardContent className={cn(featured && "px-6 lg:px-8")}>
          <p className="line-clamp-3 text-sm leading-relaxed text-text-muted sm:text-base">
            {post.excerpt}
          </p>
        </CardContent>

        <CardFooter className={cn(featured && "px-6 py-4 lg:px-8")}>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-text-muted tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {post.readingTimeMinutes} min
            </span>
            <span>{formatPublishedDate(post.publishedAtUtc)}</span>
          </div>

          <Link
            to="/posts/$slug"
            params={{ slug: post.slug }}
            className="inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-bold text-text-primary transition-colors hover:bg-action-primary hover:text-action-primary-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            Read
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardFooter>
      </div>
    </Card>
  );
}

/**
 * Page 1 — Home Feed.
 * Asymmetric hero + live interactive Daily Code Quiz Navy card + Navy 3-item value strip
 * + URL-synced Topic Filter Chips + Featured wide card + 3-col grid + Newsletter card.
 */
export function HomeFeedView({ activeTag, onTagChange }: HomeFeedViewProps) {
  const feedQuery = useQuery(publicFeedQueryOptions({ tag: activeTag, limit: 10 }));
  const tagsQuery = useQuery(publicTagsQueryOptions());

  const dynamicTags = tagsQuery.data?.map((tag) => ({
    slug: tag.slug,
    name: tag.name,
  }));
  const topicChips =
    dynamicTags && dynamicTags.length > 0
      ? [{ slug: "all", name: "All Topics" }, ...dynamicTags]
      : DEFAULT_TOPIC_CHIPS;

  return (
    <div className="flex flex-col gap-10 lg:gap-12">
      {/* Asymmetric Hero + Live Interactive Mini Quiz Card */}
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Badge variant="accent" className="w-fit">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Interactive Engineering Guides
          </Badge>
          <h1 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-text-primary sm:text-5xl lg:text-6xl">
            Read less boilerplate. Click through real architecture.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-text-muted sm:text-lg">
            Hands-on .NET 10 Clean Slice, React 19, and Duende BFF deep-dives with
            live code steppers, pattern comparisons, and instant mastery checkpoints.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                document
                  .getElementById("article-feed")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
              Browse articles
            </Button>
            <Link
              to="/series"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-pill border border-border-subtle bg-surface-chrome px-6 text-base font-semibold text-text-primary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <Layers className="h-4.5 w-4.5" aria-hidden="true" />
              Explore series
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <QuizDirectiveCard data={DAILY_CODE_QUIZ} variant="navy" />
        </div>
      </section>

      {/* Navy 3-Item Value Strip */}
      <section
        aria-label="Platform highlights"
        className="grid gap-4 rounded-card-lg bg-surface-code p-6 text-text-on-code shadow-raised md:grid-cols-3 lg:gap-6 lg:p-7"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg">
            <Terminal className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-text-on-code">
              Interactive Steppers
            </h2>
            <p className="mt-0.5 text-sm text-text-on-footer-muted">
              Click line-range pills inside real C# and TypeScript slices.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-text-on-code">
              Safe Markdown AST
            </h2>
            <p className="mt-0.5 text-sm text-text-on-footer-muted">
              Zero raw HTML execution — strictly whitelisted learning directives.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-text-on-code">
              Guided Series Tracks
            </h2>
            <p className="mt-0.5 text-sm text-text-on-footer-muted">
              Structured 5-part engineering roadmaps from schema to CI gate.
            </p>
          </div>
        </div>
      </section>

      {/* URL-Synced Topic Filter Chips + Article Feed (5-State QueryView) */}
      <section id="article-feed" className="flex flex-col gap-6 scroll-mt-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
            Latest Interactive Guides
          </h2>
          <div
            role="group"
            aria-label="Filter articles by topic"
            className="flex flex-wrap items-center gap-2"
          >
            {topicChips.map((chip) => {
              const isSelected = activeTag === chip.slug;
              return (
                <button
                  key={chip.slug}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    onTagChange(chip.slug);
                  }}
                  className={cn(
                    "inline-flex h-9 cursor-pointer items-center rounded-pill px-4 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                    isSelected
                      ? "bg-action-primary text-action-primary-fg shadow-card"
                      : "border border-border-subtle bg-surface-card text-text-primary hover:bg-surface-chrome",
                  )}
                >
                  {chip.name}
                </button>
              );
            })}
          </div>
        </div>

        <QueryView
          isLoading={feedQuery.isLoading}
          isError={feedQuery.isError}
          error={feedQuery.error}
          data={feedQuery.data}
          isEmpty={(data) => data.items.length === 0}
          loadingSkeleton={<FeedLoadingSkeleton />}
          onRetry={() => {
            void feedQuery.refetch();
          }}
          emptyState={{
            title: "No articles match this topic yet",
            description:
              "Try switching back to All Topics or explore a guided Series track.",
            actionLabel: "Show all topics",
            onAction: () => {
              onTagChange("all");
            },
          }}
        >
          {(data) => {
            const [featuredPost, ...restPosts] = data.items;
            return (
              <div className="flex flex-col gap-6">
                {featuredPost ? <ArticleCard post={featuredPost} featured /> : null}
                {restPosts.length > 0 ? (
                  <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {restPosts.map((post) => (
                      <ArticleCard key={post.id} post={post} />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          }}
        </QueryView>
      </section>

      {/* Double Opt-In Newsletter Card */}
      <NewsletterSubscribeCard />
    </div>
  );
}
