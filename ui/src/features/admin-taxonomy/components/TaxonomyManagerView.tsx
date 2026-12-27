import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  FolderTree,
  GitMerge,
  Link2,
  Tag as TagIcon,
} from "lucide-react";
import type { components } from "@/api/generated/v1";
import { $api } from "@/api/client";
import { QueryView } from "@/components/feedback/QueryView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

type TagDto = components["schemas"]["TagDto"];

export interface TaxonomyManagerViewProps {
  readOnly?: boolean;
}

export function TaxonomyManagerView({
  readOnly = false,
}: TaxonomyManagerViewProps) {
  const [selectedSeriesSlug, setSelectedSeriesSlug] = useState<string | null>(
    null,
  );
  const [orderedPartIds, setOrderedPartIds] = useState<string[]>([]);
  const [attachModalOpen, setAttachModalOpen] = useState(false);
  const [mergeTagTarget, setMergeTagTarget] = useState<TagDto | null>(null);
  const [mergeTargetName, setMergeTargetName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const seriesQuery = useQuery(
    $api.queryOptions("get", "/api/v1/publishing/series"),
  );
  const tagsQuery = useQuery(
    $api.queryOptions("get", "/api/v1/publishing/tags"),
  );
  const postsQuery = useQuery(
    $api.queryOptions("get", "/api/v1/publishing/posts", {
      params: { query: { limit: 50 } },
    }),
  );

  const allSeries = seriesQuery.data ?? [];
  const activeSeries =
    allSeries.find((s) => s.slug === selectedSeriesSlug) ?? allSeries[0] ?? null;

  const seriesPostsRaw = (postsQuery.data?.items ?? []).filter(
    (p) => activeSeries && p.seriesSlug === activeSeries.slug,
  );

  const orderedParts =
    orderedPartIds.length > 0
      ? orderedPartIds
          .map((id) => seriesPostsRaw.find((p) => p.id === id))
          .filter((item): item is (typeof seriesPostsRaw)[number] =>
            Boolean(item),
          )
      : seriesPostsRaw;

  const movePart = (index: number, direction: -1 | 1): void => {
    const ids = orderedParts.map((p) => p.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) {
      return;
    }
    const next = [...ids];
    const currentId = next[index];
    const swapId = next[target];
    if (!currentId || !swapId) {
      return;
    }
    next[index] = swapId;
    next[target] = currentId;
    setOrderedPartIds(next);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
          Series &amp; Tags Manager
        </h2>
        <p className="text-sm text-text-muted">
          Organize multi-part engineering tracks and maintain a clean tag taxonomy.
        </p>
      </div>

      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-status-success/40 bg-status-success-bg px-4 py-2 text-xs font-semibold text-status-success"
        >
          {notice}
        </div>
      ) : null}

      {/* Master-Detail Series Builder */}
      <QueryView
        isLoading={seriesQuery.isLoading}
        isError={seriesQuery.isError}
        error={seriesQuery.error}
        data={seriesQuery.data}
        isEmpty={(data) => data.length === 0}
        onRetry={() => {
          void seriesQuery.refetch();
        }}
        emptyState={{
          title: "No series configured",
          description: "Create a series track to group related tutorials into Part 1..N.",
        }}
      >
        {(seriesList) => (
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FolderTree className="h-4 w-4 text-text-muted" aria-hidden="true" />
                  <CardTitle>Series Tracks</CardTitle>
                </div>
                <CardDescription>Select a track to reorder parts</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {seriesList.map((series) => {
                  const isActive = activeSeries?.id === series.id;
                  return (
                    <button
                      key={series.id}
                      type="button"
                      onClick={() => {
                        setSelectedSeriesSlug(series.slug);
                        setOrderedPartIds([]);
                      }}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                        isActive
                          ? "border-action-primary bg-action-primary text-action-primary-fg"
                          : "border-border-subtle bg-surface-chrome/50 text-text-primary hover:bg-surface-muted",
                      )}
                    >
                      <span className="truncate text-sm font-bold">
                        {series.title}
                      </span>
                      <Badge
                        variant={isActive ? "navy" : "tonal"}
                        className="font-mono tabular-nums"
                      >
                        {series.postCount}
                      </Badge>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{activeSeries?.title ?? "Series Details"}</CardTitle>
                  <CardDescription>{activeSeries?.description}</CardDescription>
                </div>
                {readOnly ? null : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setAttachModalOpen(true);
                    }}
                  >
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Attach post
                  </Button>
                )}
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                {orderedParts.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border-strong p-5 text-center text-sm text-text-muted">
                    No posts attached to this series yet.
                  </p>
                ) : (
                  orderedParts.map((part, idx) => (
                    <div
                      key={part.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-chrome/40 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Badge variant="accent" className="font-mono tabular-nums">
                          Part {idx + 1}
                        </Badge>
                        <span className="truncate text-sm font-semibold text-text-primary">
                          {part.title}
                        </span>
                      </div>
                      {readOnly ? null : (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="tonal"
                            size="icon"
                            disabled={idx === 0}
                            aria-label={`Move ${part.title} up`}
                            onClick={() => {
                              movePart(idx, -1);
                            }}
                            className="h-8 w-8"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="tonal"
                            size="icon"
                            disabled={idx === orderedParts.length - 1}
                            aria-label={`Move ${part.title} down`}
                            onClick={() => {
                              movePart(idx, 1);
                            }}
                            className="h-8 w-8"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </QueryView>

      {/* Tags Directory with Rename/Merge Modal */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TagIcon className="h-4 w-4 text-text-muted" aria-hidden="true" />
            <CardTitle>Tags Directory</CardTitle>
          </div>
          <CardDescription>
            Standardize tags and merge duplicates without breaking URLs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <QueryView
            isLoading={tagsQuery.isLoading}
            isError={tagsQuery.isError}
            error={tagsQuery.error}
            data={tagsQuery.data}
            isEmpty={(data) => data.length === 0}
          >
            {(tags) => (
              <div className="flex flex-wrap gap-2.5">
                {tags.map((tag) => (
                  <div
                    key={tag.slug}
                    className="inline-flex items-center gap-2 rounded-pill border border-border-subtle bg-surface-chrome px-3.5 py-1.5"
                  >
                    <span className="text-sm font-semibold text-text-primary">
                      #{tag.name}
                    </span>
                    <Badge variant="tonal" className="font-mono tabular-nums">
                      {tag.postCount}
                    </Badge>
                    {readOnly ? null : (
                      <button
                        type="button"
                        aria-label={`Rename or merge tag ${tag.name}`}
                        onClick={() => {
                          setMergeTagTarget(tag);
                          setMergeTargetName(tag.name);
                        }}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-pill text-text-muted hover:bg-surface-card hover:text-text-primary"
                      >
                        <GitMerge className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </QueryView>
        </CardContent>
      </Card>

      {/* Attach Post Modal */}
      <Dialog open={attachModalOpen} onOpenChange={setAttachModalOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Attach post to {activeSeries?.title}</DialogTitle>
            <DialogDescription>
              Select an existing post to append as the next part in this series.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-2">
            {(postsQuery.data?.items ?? []).map((post) => (
              <div
                key={post.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-chrome/40 px-3.5 py-2.5"
              >
                <span className="truncate text-sm font-semibold text-text-primary">
                  {post.title}
                </span>
                <Button
                  variant="tonal"
                  size="sm"
                  onClick={() => {
                    setNotice(`Staged "${post.title}" for attachment.`);
                    setAttachModalOpen(false);
                  }}
                >
                  Attach
                </Button>
              </div>
            ))}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="tonal"
              onClick={() => {
                setAttachModalOpen(false);
              }}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename / Merge Tag Modal */}
      <Dialog
        open={mergeTagTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setMergeTagTarget(null);
          }
        }}
      >
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Rename or merge tag</DialogTitle>
            <DialogDescription>
              Update #{mergeTagTarget?.name} across all referencing posts.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="merge-tag-input"
                className="text-xs font-semibold text-text-muted"
              >
                Target Tag Name
              </label>
              <Input
                id="merge-tag-input"
                value={mergeTargetName}
                onChange={(event) => {
                  setMergeTargetName(event.target.value);
                }}
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="tonal"
              onClick={() => {
                setMergeTagTarget(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={mergeTargetName.trim().length === 0}
              onClick={() => {
                setNotice(
                  `Tag rename/merge queued: #${mergeTagTarget?.name ?? ""} → #${mergeTargetName.trim()}`,
                );
                setMergeTagTarget(null);
              }}
            >
              Apply change
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
