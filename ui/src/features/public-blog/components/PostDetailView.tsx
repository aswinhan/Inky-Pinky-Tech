import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Eye,
  Heart,
  Layers,
  Lock,
  Share2,
  Sparkles,
} from "lucide-react";
import { $api } from "@/api/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryView } from "@/components/feedback/QueryView";
import { cn } from "@/lib/cn";
import {
  type AccessTier,
  formatPublishedDate,
  publicPostBySlugQueryOptions,
  publicRelatedPostsQueryOptions,
} from "../api/queries";
import { extractTocHeadings, parseMarkdownToAst } from "../lib/markdown-ast";
import { MarkdownArticleRenderer } from "./directives/MarkdownArticleRenderer";

export interface PostDetailViewProps {
  slug: string;
}

function PostLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading article"
      className="mx-auto flex max-w-[740px] flex-col gap-5 py-6"
    >
      <div className="h-8 w-40 animate-pulse rounded-pill bg-surface-chrome" />
      <div className="h-14 w-full animate-pulse rounded-card bg-surface-chrome" />
      <div className="h-64 w-full animate-pulse rounded-card-lg bg-surface-chrome" />
      <span className="sr-only">Loading article...</span>
    </div>
  );
}

/**
 * Page 2 & 6 — Interactive Post Detail.
 * Top 3px Amber scroll progress bar, Series breadcrumb pill, left sticky floating
 * Clap/Bookmark/Share/Focus-Mode rail (collapses to sticky bottom bar on 390px mobile),
 * center 740px editorial canvas rendering all safe directives, right sticky ToC + Series progress card,
 * and Prev/Next navigation.
 */
function getAccessTierMeta(tier?: AccessTier): {
  label: string;
  variant: "success" | "info" | "accent";
} {
  switch (tier) {
    case "SubscribersOnly":
      return { label: "Subscribers Only", variant: "info" };
    case "Premium":
      return { label: "Premium", variant: "accent" };
    default:
      return { label: "Public", variant: "success" };
  }
}

export function PostDetailView({ slug }: PostDetailViewProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [claps, setClaps] = useState(12);
  const [bookmarked, setBookmarked] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const postQuery = useQuery(publicPostBySlugQueryOptions(slug));
  const relatedQuery = useQuery(publicRelatedPostsQueryOptions(slug, 3));
  const beaconMutation = $api.useMutation("post", "/api/v1/analytics/events");

  useEffect(() => {
    const handleScroll = (): void => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      const next = Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100)));
      setScrollProgress(next);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const handleShare = (): void => {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setSharedCopied(true);
      window.setTimeout(() => {
        setSharedCopied(false);
      }, 2000);
    });
  };

  const handleBookmark = (): void => {
    const next = !bookmarked;
    setBookmarked(next);
    if (next) {
      beaconMutation.mutate({
        body: {
          eventType: "Bookmark",
          path: `/posts/${slug}`,
          postSlug: slug,
        },
      });
    }
  };

  const handleQuizComplete = (): void => {
    beaconMutation.mutate({
      body: {
        eventType: "QuizComplete",
        path: `/posts/${slug}`,
        postSlug: slug,
      },
    });
  };

  const handleCodeCopy = (): void => {
    beaconMutation.mutate({
      body: {
        eventType: "CodeCopy",
        path: `/posts/${slug}`,
        postSlug: slug,
      },
    });
  };

  return (
    <>
      {/* Top 3px Amber scroll progress bar */}
      <div
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={scrollProgress}
        className="fixed left-0 right-0 top-0 z-50 h-[3px] bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-action-primary transition-[width] duration-100"
          style={{ width: `${String(scrollProgress)}%` }}
        />
      </div>

      <QueryView
        isLoading={postQuery.isLoading}
        isError={postQuery.isError}
        error={postQuery.error}
        data={postQuery.data}
        loadingSkeleton={<PostLoadingSkeleton />}
        onRetry={() => {
          void postQuery.refetch();
        }}
        emptyState={{
          title: "Article not found",
          description: "This guide may have been moved or unpublished.",
        }}
      >
        {(post) => {
          const tocHeadings = extractTocHeadings(parseMarkdownToAst(post.markdownBody));

          return (
            <div className="relative pb-20 lg:pb-0">
              {/* 3-Column Editorial Grid (collapses cleanly when Focus Mode is active or on mobile) */}
              <div
                className={cn(
                  "mx-auto grid gap-8",
                  focusMode
                    ? "max-w-[740px]"
                    : "lg:grid-cols-[56px_minmax(0,740px)_260px] lg:justify-center",
                )}
              >
                {/* Left Sticky Floating Action Rail (Desktop) */}
                {!focusMode ? (
                  <aside
                    aria-label="Article actions"
                    className="hidden lg:block"
                  >
                    <div className="sticky top-24 flex flex-col items-center gap-3 rounded-pill border border-border-subtle bg-surface-card p-2 shadow-card">
                      <button
                        type="button"
                        onClick={() => {
                          setClaps((prev) => prev + 1);
                        }}
                        aria-label={`Applaud article (${String(claps)} claps)`}
                        className="flex h-11 w-11 cursor-pointer flex-col items-center justify-center rounded-pill text-text-primary transition-colors hover:bg-action-primary hover:text-action-primary-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                      >
                        <Heart className="h-4 w-4" aria-hidden="true" />
                        <span className="font-mono text-[10px] font-bold tabular-nums">
                          {claps}
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={bookmarked}
                        onClick={handleBookmark}
                        aria-label={bookmarked ? "Remove bookmark" : "Bookmark article"}
                        className={cn(
                          "flex h-10 w-10 cursor-pointer items-center justify-center rounded-pill transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                          bookmarked
                            ? "bg-action-primary text-action-primary-fg"
                            : "text-text-muted hover:bg-surface-chrome hover:text-text-primary",
                        )}
                      >
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={handleShare}
                        aria-label="Copy article link"
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-pill text-text-muted transition-colors hover:bg-surface-chrome hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                      >
                        {sharedCopied ? (
                          <Check className="h-4 w-4 text-status-success" aria-hidden="true" />
                        ) : (
                          <Share2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        aria-pressed={focusMode}
                        onClick={() => {
                          setFocusMode((prev) => !prev);
                        }}
                        aria-label="Toggle focus reading mode"
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-pill text-text-muted transition-colors hover:bg-surface-chrome hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </aside>
                ) : null}

                {/* Center 740px Editorial Canvas */}
                <article className="mx-auto flex w-full max-w-[740px] flex-col gap-6">
                  {focusMode ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFocusMode(false);
                      }}
                      className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-pill border border-border-subtle bg-surface-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-chrome"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Exit Focus Mode
                    </button>
                  ) : null}

                  <header className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/"
                        className="inline-flex items-center gap-1 rounded-pill border border-border-subtle bg-surface-chrome px-3 py-1 text-xs font-semibold text-text-primary hover:bg-surface-muted"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Articles
                      </Link>
                      {post.seriesSlug ? (
                        <Link
                          to="/series/$slug"
                          params={{ slug: post.seriesSlug }}
                          className="inline-flex items-center gap-1.5 rounded-pill bg-action-primary px-3 py-1 text-xs font-semibold text-action-primary-fg hover:bg-action-primary-hover"
                        >
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          Series: {post.seriesSlug}
                        </Link>
                      ) : null}
                      {post.tags.map((tag) => (
                        <Badge key={tag} variant="tonal">
                          {tag}
                        </Badge>
                      ))}
                      {(() => {
                        const tier = getAccessTierMeta(post.accessTier);
                        return (
                          <Badge variant={tier.variant}>
                            {post.accessTier && post.accessTier !== "Public" ? (
                              <Lock className="h-3 w-3" aria-hidden="true" />
                            ) : null}
                            {tier.label}
                          </Badge>
                        );
                      })()}
                    </div>

                    <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                      {post.title}
                    </h1>

                    <p className="text-lg leading-relaxed text-text-muted">
                      {post.excerpt}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 border-y border-border-subtle py-3 font-mono text-xs text-text-muted tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {post.readingTimeMinutes} min read
                      </span>
                      <span>Published {formatPublishedDate(post.publishedAtUtc)}</span>
                      <span>Progress {scrollProgress}%</span>
                    </div>
                  </header>

                  {/* Safe AST Markdown Renderer + 6 Interactive Directives */}
                  <div className="flex flex-col gap-6">
                    <MarkdownArticleRenderer
                      markdown={post.markdownBody}
                      onQuizComplete={handleQuizComplete}
                      onCodeCopy={handleCodeCopy}
                    />
                  </div>

                  {/* Prev / Next Navigation */}
                  <nav
                    aria-label="Article navigation"
                    className="mt-6 grid gap-3 border-t border-border-subtle pt-6 sm:grid-cols-2"
                  >
                    <Link
                      to="/"
                      className="flex flex-col gap-1 rounded-card border border-border-subtle bg-surface-card p-4 transition-colors hover:border-border-strong hover:bg-surface-chrome"
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted">
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Back to Feed
                      </span>
                      <span className="font-display text-sm font-bold text-text-primary">
                        Explore all interactive articles
                      </span>
                    </Link>

                    <Link
                      to="/series"
                      className="flex flex-col items-end gap-1 rounded-card border border-border-subtle bg-surface-card p-4 text-right transition-colors hover:border-border-strong hover:bg-surface-chrome"
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted">
                        Next Step
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-sm font-bold text-text-primary">
                        Continue in Series Tracks
                      </span>
                    </Link>
                  </nav>

                  {/* Algorithmic Related Guides Strip */}
                  {relatedQuery.data && relatedQuery.data.length > 0 ? (
                    <section
                      aria-label="Picked For You — Related Guides"
                      className="mt-4 flex flex-col gap-4 border-t border-border-subtle pt-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-text-primary">
                          <Sparkles
                            className="h-5 w-5 text-action-primary"
                            aria-hidden="true"
                          />
                          Picked For You — Related Guides
                        </h2>
                        <span className="font-mono text-[11px] text-text-muted">
                          Weighted tags · log decay
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        {relatedQuery.data.slice(0, 3).map((related) => {
                          const tierMeta = getAccessTierMeta(related.accessTier);
                          return (
                            <Link
                              key={related.id}
                              to="/posts/$slug"
                              params={{ slug: related.slug }}
                              className="flex flex-col justify-between gap-3 rounded-card border border-border-subtle bg-surface-card p-4 shadow-card transition-colors hover:border-action-primary hover:bg-surface-chrome focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                            >
                              <div className="flex flex-col gap-2">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <Badge variant={tierMeta.variant}>
                                    {tierMeta.label}
                                  </Badge>
                                  <span className="font-mono text-[11px] tabular-nums text-text-muted">
                                    {related.readingTimeMinutes} min
                                  </span>
                                </div>
                                <h3 className="font-display text-sm font-bold leading-snug text-text-primary">
                                  {related.title}
                                </h3>
                                <p className="line-clamp-2 text-xs text-text-muted">
                                  {related.excerpt}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-1 pt-1">
                                {related.tags.slice(0, 2).map((tag) => (
                                  <Badge key={tag} variant="tonal">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  ) : null}
                </article>

                {/* Right Sticky ToC + Series Progress Card (Desktop) */}
                {!focusMode ? (
                  <aside aria-label="Table of contents" className="hidden lg:block">
                    <div className="sticky top-24 flex flex-col gap-4">
                      {tocHeadings.length > 0 ? (
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm uppercase tracking-wide text-text-muted">
                              On this page
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <nav aria-label="Section links" className="flex flex-col gap-1.5">
                              {tocHeadings.map((heading) => (
                                <a
                                  key={heading.id}
                                  href={`#${heading.id}`}
                                  className={cn(
                                    "rounded-lg px-2 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-surface-chrome hover:text-text-primary",
                                    heading.level === 3 && "pl-5",
                                  )}
                                >
                                  {heading.text}
                                </a>
                              ))}
                            </nav>
                          </CardContent>
                        </Card>
                      ) : null}

                      <Card className="bg-surface-code text-text-on-code">
                        <CardHeader className="pb-2">
                          <Badge variant="accent" className="w-fit">
                            Reading Progress
                          </Badge>
                          <CardTitle className="text-base text-text-on-code">
                            {post.seriesSlug ? `Track: ${post.seriesSlug}` : "Standalone Guide"}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                          <div className="h-2 w-full overflow-hidden rounded-pill bg-surface-footer">
                            <div
                              className="h-full rounded-pill bg-action-primary transition-[width] duration-150"
                              style={{ width: `${String(scrollProgress)}%` }}
                            />
                          </div>
                          <p className="font-mono text-xs text-text-on-footer-muted tabular-nums">
                            {scrollProgress}% completed
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </aside>
                ) : null}
              </div>

              {/* Sticky Bottom Mobile Action Bar (44px+ touch targets) */}
              <div
                aria-label="Mobile article actions"
                className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-border-subtle bg-surface-chrome/95 px-4 py-2 backdrop-blur-sm lg:hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    setClaps((prev) => prev + 1);
                  }}
                  aria-label={`Applaud article (${String(claps)} claps)`}
                  className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-pill px-3 text-xs font-bold text-text-primary hover:bg-surface-muted"
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{claps}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={bookmarked}
                  onClick={handleBookmark}
                  aria-label={bookmarked ? "Remove bookmark" : "Bookmark article"}
                  className={cn(
                    "inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-pill px-3 text-xs font-bold",
                    bookmarked
                      ? "bg-action-primary text-action-primary-fg"
                      : "text-text-primary hover:bg-surface-muted",
                  )}
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Copy article link"
                  className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-pill px-3 text-xs font-bold text-text-primary hover:bg-surface-muted"
                >
                  {sharedCopied ? (
                    <Check className="h-4 w-4 text-status-success" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  aria-pressed={focusMode}
                  onClick={() => {
                    setFocusMode((prev) => !prev);
                  }}
                  aria-label="Toggle focus reading mode"
                  className={cn(
                    "inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-pill px-3 text-xs font-bold",
                    focusMode
                      ? "bg-action-primary text-action-primary-fg"
                      : "text-text-primary hover:bg-surface-muted",
                  )}
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
