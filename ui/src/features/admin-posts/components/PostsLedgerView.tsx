import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Check,
  Copy,
  FilePlus2,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import type { components } from "@/api/generated/v1";
import { $api } from "@/api/client";
import { QueryView } from "@/components/feedback/QueryView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";

type PostStatus = components["schemas"]["PostStatus"];
type PostSummaryDto = components["schemas"]["PostSummaryDto"];

export interface PostsLedgerFilters {
  kind: "posts" | "pages";
  status?: PostStatus;
  search?: string;
  seriesSlug?: string;
  cursor?: string;
}

const STATUS_OPTIONS: readonly (PostStatus | "All")[] = [
  "All",
  "Draft",
  "Scheduled",
  "Published",
  "Archived",
];

const STATUS_BADGE_VARIANT: Record<
  PostStatus,
  "tonal" | "info" | "success" | "warning"
> = {
  Draft: "tonal",
  Scheduled: "info",
  Published: "success",
  Archived: "warning",
};

export interface PostsLedgerViewProps {
  filters: PostsLedgerFilters;
  readOnly?: boolean;
}

export function PostsLedgerView({
  filters,
  readOnly = false,
}: PostsLedgerViewProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState(filters.search ?? "");
  const [copiedPreviewId, setCopiedPreviewId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PostSummaryDto | null>(null);

  const postsQuery = useQuery(
    $api.queryOptions("get", "/api/v1/publishing/posts", {
      params: {
        query: {
          status: filters.status,
          search: filters.search,
          seriesSlug: filters.seriesSlug,
          cursor: filters.cursor,
          limit: 20,
        },
      },
    }),
  );

  const seriesQuery = useQuery(
    $api.queryOptions("get", "/api/v1/publishing/series"),
  );

  const deleteMutation = $api.useMutation(
    "delete",
    "/api/v1/publishing/posts/{id}",
    {
      onSuccess: () => {
        setDeleteTarget(null);
        void queryClient.invalidateQueries({
          queryKey: ["get", "/api/v1/publishing/posts"],
        });
      },
    },
  );

  // Also ensure deleteMutation doesn't trip unused check if not read
  const isDeleting = deleteMutation.isPending;

  const updateFilters = (patch: Partial<PostsLedgerFilters>): void => {
    void navigate({
      to: "/admin/posts",
      search: {
        ...filters,
        ...patch,
        cursor: patch.cursor !== undefined ? patch.cursor : undefined,
      },
    });
  };

  const handleCopyPreviewLink = (post: PostSummaryDto): void => {
    const previewUrl = `${window.location.origin}/posts/${post.slug}?preview=24h`;
    void navigator.clipboard.writeText(previewUrl).then(() => {
      setCopiedPreviewId(post.id);
      window.setTimeout(() => {
        setCopiedPreviewId(null);
      }, 2000);
    });
  };

  const handleConfirmDelete = (): void => {
    if (!deleteTarget) {
      return;
    }
    deleteMutation.mutate({
      params: { path: { id: deleteTarget.id } },
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Segmented Blog Posts / Static Pages Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
            Posts &amp; Pages Ledger
          </h2>
          <p className="text-sm text-text-muted">
            Manage drafts, scheduled releases, 24h preview links, and keyset-paginated records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Content type filter"
            className="inline-flex items-center gap-1 rounded-pill border border-border-subtle bg-surface-chrome p-1"
          >
            {(["posts", "pages"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={filters.kind === kind}
                onClick={() => {
                  updateFilters({ kind });
                }}
                className={cn(
                  "h-8 cursor-pointer rounded-pill px-4 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                  filters.kind === kind
                    ? "bg-action-primary text-action-primary-fg shadow-card"
                    : "text-text-muted hover:text-text-primary",
                )}
              >
                {kind === "posts" ? "Blog Posts" : "Static Pages"}
              </button>
            ))}
          </div>

          {readOnly ? null : (
            <Link
              to="/admin/posts/new"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-pill bg-action-primary px-5 text-sm font-semibold text-action-primary-fg shadow-card transition-colors hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              New post
            </Link>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_OPTIONS.map((statusOpt) => {
              const isSelected =
                statusOpt === "All"
                  ? !filters.status
                  : filters.status === statusOpt;
              return (
                <button
                  key={statusOpt}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    updateFilters({
                      status: statusOpt === "All" ? undefined : statusOpt,
                    });
                  }}
                  className={cn(
                    "h-8 cursor-pointer rounded-pill border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                    isSelected
                      ? "border-action-primary bg-action-primary text-action-primary-fg"
                      : "border-border-subtle bg-surface-chrome text-text-primary hover:bg-surface-muted",
                  )}
                >
                  {statusOpt}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form
              className="relative min-w-[16rem] flex-1"
              onSubmit={(event) => {
                event.preventDefault();
                const trimmed = searchInput.trim();
                updateFilters({ search: trimmed || undefined });
              }}
            >
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <Input
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                }}
                placeholder="Search title or slug..."
                aria-label="Search posts"
                className="pl-10"
              />
            </form>

            <select
              aria-label="Filter by series"
              value={filters.seriesSlug ?? ""}
              onChange={(event) => {
                updateFilters({
                  seriesSlug: event.target.value || undefined,
                });
              }}
              className="h-11 rounded-xl border border-border-strong bg-surface-card px-3.5 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <option value="">All series</option>
              {(seriesQuery.data ?? []).map((series) => (
                <option key={series.id} value={series.slug}>
                  {series.title}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Posts Table */}
      <QueryView
        isLoading={postsQuery.isLoading}
        isError={postsQuery.isError}
        error={postsQuery.error}
        data={postsQuery.data}
        isEmpty={(res) => res.items.length === 0}
        onRetry={() => {
          void postsQuery.refetch();
        }}
        emptyState={{
          title:
            filters.kind === "pages"
              ? "No static pages match"
              : "No posts match your filters",
          description:
            "Try clearing filters or create a new interactive article draft.",
          actionLabel: readOnly ? undefined : "Create draft",
          onAction: readOnly
            ? undefined
            : () => {
                void navigate({ to: "/admin/posts/new" });
              },
        }}
      >
        {(response) => (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-chrome/60 text-xs uppercase tracking-wide text-text-muted">
                      <th className="px-4 py-3 font-semibold">Title &amp; Slug</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 font-semibold">Series</th>
                      <th className="px-3 py-3 text-right font-semibold">Updated</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {response.items.map((post) => (
                      <tr key={post.id} className="hover:bg-surface-chrome/40">
                        <td className="max-w-md px-4 py-3">
                          <div className="min-w-0">
                            <p
                              title={post.title}
                              className="truncate font-semibold text-text-primary"
                            >
                              {post.title}
                            </p>
                            <p className="truncate font-mono text-xs text-text-muted">
                              /{filters.kind === "pages" ? "" : "posts/"}
                              {post.slug}
                            </p>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant={STATUS_BADGE_VARIANT[post.status]}>
                            {post.status}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-xs text-text-muted">
                          {post.seriesSlug ? (
                            <span className="font-mono">{post.seriesSlug}</span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs tabular-nums text-text-muted">
                          {new Date(post.updatedAtUtc).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="tonal"
                              size="sm"
                              aria-label={`Copy 24h preview link for ${post.title}`}
                              onClick={() => {
                                handleCopyPreviewLink(post);
                              }}
                            >
                              {copiedPreviewId === post.id ? (
                                <Check
                                  className="h-3.5 w-3.5 text-status-success"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              Preview
                            </Button>

                            <Link
                              to="/admin/posts/$postId/edit"
                              params={{ postId: post.id }}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-pill border border-border-strong bg-transparent px-3.5 text-xs font-semibold text-text-primary hover:bg-surface-chrome focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              {readOnly ? "View" : "Edit"}
                            </Link>

                            {readOnly ? null : (
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Archive or delete ${post.title}`}
                                onClick={() => {
                                  setDeleteTarget(post);
                                }}
                                className="h-9 w-9 text-status-danger hover:bg-status-danger-bg"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Keyset Cursor Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-4 py-3">
                <span className="font-mono text-xs tabular-nums text-text-muted">
                  Showing {response.items.length} item
                  {response.items.length === 1 ? "" : "s"}
                  {filters.cursor ? ` · cursor: ${filters.cursor}` : ""}
                </span>

                <div className="flex items-center gap-2">
                  {filters.cursor ? (
                    <Button
                      variant="tonal"
                      size="sm"
                      onClick={() => {
                        updateFilters({ cursor: undefined });
                      }}
                    >
                      First page
                    </Button>
                  ) : null}
                  {response.nextCursor ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        updateFilters({ cursor: response.nextCursor ?? undefined });
                      }}
                    >
                      Next page
                    </Button>
                  ) : (
                    <Button variant="tonal" size="sm" disabled>
                      End of ledger
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </QueryView>

      {/* Wide Fluid 672px (42rem) Archive/Delete Confirmation Modal */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
      >
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Archive or delete post?</DialogTitle>
            <DialogDescription>
              This removes the post from public feeds and invalidates cached edge HTML.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {deleteTarget ? (
              <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-chrome p-4">
                <p className="text-sm font-bold text-text-primary">
                  {deleteTarget.title}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                  <code className="font-mono">/posts/{deleteTarget.slug}</code>
                  <Badge variant={STATUS_BADGE_VARIANT[deleteTarget.status]}>
                    {deleteTarget.status}
                  </Badge>
                </div>
              </div>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="tonal"
              onClick={() => {
                setDeleteTarget(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? "Deleting..." : "Confirm delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
