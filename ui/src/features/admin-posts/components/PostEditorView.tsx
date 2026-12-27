import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Columns2,
  Eye,
  GitBranch,
  History,
  Lightbulb,
  PenLine,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { components } from "@/api/generated/v1";
import { $api } from "@/api/client";
import { MarkdownArticleRenderer } from "@/components/markdown/MarkdownArticleRenderer";
import { QueryView } from "@/components/feedback/QueryView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import { ApiProblemError } from "@/lib/problem-details";

type EditorMode = "write" | "split" | "preview";
type PostDetailDto = components["schemas"]["PostDetailDto"];
type AccessTier = components["schemas"]["AccessTier"];
type EditorialQualityCheckDto = components["schemas"]["EditorialQualityCheckDto"];

const DIRECTIVE_SNIPPETS: readonly {
  id: string;
  label: string;
  snippet: string;
}[] = [
  {
    id: "quiz",
    label: "+ Quiz",
    snippet: `\n\n:::quiz title="Quick Check"\nquestion: Which header enforces Duende BFF anti-forgery?\n- [x] X-CSRF: 1\n- [ ] X-Auth-Token\nexplanation: Duende BFF validates the custom X-CSRF header on API requests.\n:::\n`,
  },
  {
    id: "steps",
    label: "+ Code Stepper",
    snippet: `\n\n:::steps title="Minimal API Guard" file="Endpoint.cs" lang="csharp"\n\`\`\`csharp\ngroup.MapPost("/posts", CreatePost)\n     .RequireAuthorization(Policies.CanEdit);\n\`\`\`\n- lines=1-1 | Register route | Maps POST /posts on the module route group.\n- lines=2-2 | Pre-parsing RBAC | Rejects unauthorized requests with 403 before reading body.\n:::\n`,
  },
  {
    id: "compare",
    label: "+ Bad vs Pro",
    snippet: `\n\n:::compare title="Safe Filter Query" lang="csharp"\n### Anti\nBypasses TenantIsolation completely.\n\`\`\`csharp\ndb.Posts.IgnoreQueryFilters().ToListAsync();\n\`\`\`\n### Pro\nPreserves the EF Core 10 TenantIsolation named filter.\n\`\`\`csharp\ndb.Posts.Where(p => p.Status == PostStatus.Published).ToListAsync();\n\`\`\`\n:::\n`,
  },
  {
    id: "tip",
    label: "+ Tip",
    snippet: `\n\n:::tip title="Editorial tip"\nKeep paragraphs concise and anchor examples with real code.\n:::\n`,
  },
  {
    id: "mermaid",
    label: "+ Mermaid",
    snippet: `\n\n\`\`\`mermaid\nflowchart LR\n  Browser --> BFF --> API --> SQL\n\`\`\`\n`,
  },
];

interface EditorFormState {
  title: string;
  slug: string;
  excerpt: string;
  markdownBody: string;
  seoTitle: string;
  seoDescription: string;
  categoryId: string;
  accessTier: AccessTier;
  rowVersion: string;
}

function toInitialForm(post?: PostDetailDto): EditorFormState {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    excerpt: post?.excerpt ?? "",
    markdownBody:
      post?.markdownBody ??
      "# New Interactive Guide\n\nStart writing with whitelisted learning directives.\n",
    seoTitle: post?.seoTitle ?? "",
    seoDescription: post?.seoDescription ?? "",
    categoryId: post?.categoryId ?? "",
    accessTier: post?.accessTier ?? "Public",
    rowVersion: post?.rowVersion ?? "",
  };
}

function computeLocalQualityChecks(form: EditorFormState): {
  checks: EditorialQualityCheckDto[];
  passedCount: number;
  totalCount: number;
  wordCount: number;
} {
  const words = form.markdownBody
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
  const wordCount = words.length;
  const metaLen = (form.seoDescription.trim() || form.excerpt.trim()).length;
  const openDirectives = (form.markdownBody.match(/^:::[a-z]+/gm) ?? []).length;
  const closeDirectives = (form.markdownBody.match(/^:::$/gm) ?? []).length;
  const directiveSyntaxOk = openDirectives === closeDirectives;
  const emptyAltMatches = form.markdownBody.match(/!\[\s*\]\([^)]+\)/g) ?? [];
  const hasTitleAndSlug =
    form.title.trim().length >= 3 && form.slug.trim().length >= 2;

  const checks: EditorialQualityCheckDto[] = [
    {
      key: "title_slug",
      label: "Title & URL slug present",
      passed: hasTitleAndSlug,
      severity: hasTitleAndSlug ? "Info" : "Error",
      detail: hasTitleAndSlug
        ? "Valid headline and canonical slug configured."
        : "Provide a title (3+ chars) and slug (2+ chars).",
    },
    {
      key: "meta_length",
      label: "Meta description length (50–160 chars)",
      passed: metaLen >= 50 && metaLen <= 160,
      severity: metaLen >= 50 && metaLen <= 160 ? "Info" : "Warning",
      detail: `Currently ${String(metaLen)} characters.`,
    },
    {
      key: "directive_syntax",
      label: "Learning directive syntax balanced",
      passed: directiveSyntaxOk,
      severity: directiveSyntaxOk ? "Info" : "Error",
      detail: directiveSyntaxOk
        ? `${String(openDirectives)} directive block(s) properly closed.`
        : `Unbalanced ::: blocks (${String(openDirectives)} opened, ${String(closeDirectives)} closed).`,
    },
    {
      key: "word_count",
      label: "Minimum word count (300+ words)",
      passed: wordCount >= 300,
      severity: wordCount >= 300 ? "Info" : "Warning",
      detail: `Currently ${String(wordCount)} words.`,
    },
    {
      key: "missing_alt",
      label: "No images missing alt text",
      passed: emptyAltMatches.length === 0,
      severity: emptyAltMatches.length === 0 ? "Info" : "Error",
      detail:
        emptyAltMatches.length === 0
          ? "All inline images include descriptive alt text."
          : `${String(emptyAltMatches.length)} image(s) missing alt text.`,
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  return { checks, passedCount, totalCount: checks.length, wordCount };
}

export interface PostEditorViewProps {
  postId?: string;
  readOnly?: boolean;
}

function PostEditorSurface({
  initialPost,
  postId,
  readOnly,
}: {
  initialPost?: PostDetailDto;
  postId?: string;
  readOnly: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<EditorMode>("split");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<EditorFormState>(() =>
    toInitialForm(initialPost),
  );
  const [conflictProblem, setConflictProblem] =
    useState<ApiProblemError | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const revisionsQuery = useQuery({
    ...$api.queryOptions("get", "/api/v1/publishing/posts/{id}/revisions", {
      params: { path: { id: postId ?? "" } },
    }),
    enabled: Boolean(postId) && drawerOpen,
  });

  const categoriesQuery = useQuery(
    $api.queryOptions("get", "/api/v1/publishing/categories"),
  );

  const qualityQuery = useQuery({
    ...$api.queryOptions("get", "/api/v1/publishing/posts/{id}/quality-check", {
      params: { path: { id: postId ?? "" } },
    }),
    enabled: Boolean(postId),
  });

  const localQuality = computeLocalQualityChecks(form);
  const qualityReport = qualityQuery.data ?? {
    postId: postId ?? "",
    passedCount: localQuality.passedCount,
    totalCount: localQuality.totalCount,
    isReadyToPublish: localQuality.passedCount === localQuality.totalCount,
    wordCount: localQuality.wordCount,
    checks: localQuality.checks,
  };

  const createMutation = $api.useMutation("post", "/api/v1/publishing/posts", {
    onSuccess: (created) => {
      setStatusBanner("Draft created.");
      void queryClient.invalidateQueries({
        queryKey: ["get", "/api/v1/publishing/posts"],
      });
      void navigate({
        to: "/admin/posts/$postId/edit",
        params: { postId: created.id },
      });
    },
  });

  const updateMutation = $api.useMutation(
    "put",
    "/api/v1/publishing/posts/{id}",
    {
      onSuccess: (updated) => {
        setConflictProblem(null);
        setStatusBanner("Saved successfully.");
        setForm((prev) => ({ ...prev, rowVersion: updated.rowVersion }));
        void queryClient.invalidateQueries({
          queryKey: ["get", "/api/v1/publishing/posts/{id}"],
        });
      },
      onError: (err: unknown) => {
        if (err instanceof ApiProblemError && err.isConflict) {
          setConflictProblem(err);
          setStatusBanner(null);
        }
      },
    },
  );

  const publishMutation = $api.useMutation(
    "post",
    "/api/v1/publishing/posts/{id}/publish",
    {
      onSuccess: (published) => {
        setConflictProblem(null);
        setStatusBanner("Post published!");
        setForm((prev) => ({ ...prev, rowVersion: published.rowVersion }));
      },
      onError: (err: unknown) => {
        if (err instanceof ApiProblemError && err.isConflict) {
          setConflictProblem(err);
          setStatusBanner(null);
        }
      },
    },
  );

  const handleSave = (): void => {
    setStatusBanner(null);
    if (!postId) {
      createMutation.mutate({
        body: {
          title: form.title,
          slug: form.slug,
          excerpt: form.excerpt,
          markdownBody: form.markdownBody,
          categoryId: form.categoryId || null,
          accessTier: form.accessTier,
        },
      });
      return;
    }

    updateMutation.mutate({
      params: { path: { id: postId } },
      body: {
        title: form.title,
        slug: form.slug,
        excerpt: form.excerpt,
        markdownBody: form.markdownBody,
        seoTitle: form.seoTitle || null,
        seoDescription: form.seoDescription || null,
        categoryId: form.categoryId || null,
        accessTier: form.accessTier,
        rowVersion: form.rowVersion,
      },
    });
  };

  const handlePublish = (): void => {
    if (!postId) {
      return;
    }
    publishMutation.mutate({
      params: { path: { id: postId } },
      body: {
        rowVersion: form.rowVersion,
      },
    });
  };

  const handleReloadLatest = (): void => {
    setConflictProblem(null);
    if (postId) {
      void queryClient.invalidateQueries({
        queryKey: ["get", "/api/v1/publishing/posts/{id}"],
      });
    }
  };

  const insertDirective = (snippet: string): void => {
    setForm((prev) => ({
      ...prev,
      markdownBody: `${prev.markdownBody}${snippet}`,
    }));
  };

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    publishMutation.isPending;

  return (
    <div className="flex flex-col gap-4">
      {/* Sticky Editor Action Bar */}
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface-chrome px-4 py-3 shadow-card">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/posts"
            className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-border-subtle bg-surface-card px-3.5 text-xs font-semibold text-text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Ledger
          </Link>

          <div
            role="group"
            aria-label="Editor view mode"
            className="inline-flex items-center gap-1 rounded-pill border border-border-subtle bg-surface-card p-1"
          >
            {(
              [
                { id: "write", label: "Write", icon: PenLine },
                { id: "split", label: "Split", icon: Columns2 },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={mode === opt.id}
                  onClick={() => {
                    setMode(opt.id);
                  }}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                    mode === opt.id
                      ? "bg-action-primary text-action-primary-fg"
                      : "text-text-muted hover:text-text-primary",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="tonal"
            size="sm"
            onClick={() => {
              setDrawerOpen(true);
            }}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Quality ({qualityReport.passedCount}/{qualityReport.totalCount}) &amp; SEO
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={readOnly || isSaving}
            onClick={handleSave}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {isSaving ? "Saving..." : "Save draft"}
          </Button>
          {postId ? (
            <Button
              variant="primary"
              size="sm"
              disabled={readOnly || isSaving}
              onClick={handlePublish}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Publish
            </Button>
          ) : null}
        </div>
      </div>

      {/* Explicit 409 Concurrency.Conflict Recovery Banner (Page 12B) */}
      {conflictProblem ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-status-danger bg-status-danger-bg px-5 py-4 text-text-primary"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="font-display text-sm font-bold text-status-danger">
                  409 Concurrency.Conflict
                </strong>
                {conflictProblem.traceId ? (
                  <code className="rounded bg-surface-card px-2 py-0.5 font-mono text-xs text-text-primary tabular-nums">
                    traceId: {conflictProblem.traceId}
                  </code>
                ) : null}
              </div>
              <p className="text-xs text-text-primary">
                {conflictProblem.problem.detail ??
                  "Another session updated this post. Reload the latest version to compare changes before saving again."}
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" onClick={handleReloadLatest}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Reload latest &amp; compare
          </Button>
        </div>
      ) : null}

      {statusBanner ? (
        <div
          role="status"
          className="rounded-xl border border-status-success/40 bg-status-success-bg px-4 py-2 text-xs font-semibold text-status-success"
        >
          {statusBanner}
        </div>
      ) : null}

      {/* Metadata Inputs */}
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-3">
          <div className="flex flex-col gap-1 md:col-span-2">
            <label
              htmlFor="editor-title"
              className="text-xs font-semibold text-text-muted"
            >
              Post Title
            </label>
            <Input
              id="editor-title"
              value={form.title}
              disabled={readOnly}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, title: event.target.value }));
              }}
              placeholder="e.g., Bulletproof Duende BFF Patterns in .NET 10"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label
              htmlFor="editor-slug"
              className="text-xs font-semibold text-text-muted"
            >
              URL Slug
            </label>
            <Input
              id="editor-slug"
              value={form.slug}
              disabled={readOnly}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, slug: event.target.value }));
              }}
              placeholder="duende-bff-patterns-dotnet-10"
              className="font-mono text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-3">
            <label
              htmlFor="editor-excerpt"
              className="text-xs font-semibold text-text-muted"
            >
              Excerpt
            </label>
            <Input
              id="editor-excerpt"
              value={form.excerpt}
              disabled={readOnly}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, excerpt: event.target.value }));
              }}
              placeholder="Short summary for cards, RSS, and llms.txt..."
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label
              htmlFor="editor-category"
              className="text-xs font-semibold text-text-muted"
            >
              Category
            </label>
            <select
              id="editor-category"
              value={form.categoryId}
              disabled={readOnly}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, categoryId: event.target.value }));
              }}
              className="h-10 rounded-xl border border-border-subtle bg-surface-card px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <option value="">Uncategorized</option>
              {(categoriesQuery.data ?? []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.parentCategoryId ? `↳ ${cat.name}` : cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label
              htmlFor="editor-access-tier"
              className="text-xs font-semibold text-text-muted"
            >
              Access Tier
            </label>
            <select
              id="editor-access-tier"
              value={form.accessTier}
              disabled={readOnly}
              onChange={(event) => {
                setForm((prev) => ({
                  ...prev,
                  accessTier: event.target.value as AccessTier,
                }));
              }}
              className="h-10 rounded-xl border border-border-subtle bg-surface-card px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <option value="Public">Public</option>
              <option value="SubscribersOnly">Subscribers Only</option>
              <option value="Premium">Premium</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Directive Insertion Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted">
          <Sparkles className="h-3.5 w-3.5 text-action-primary" aria-hidden="true" />
          Insert Directive:
        </span>
        {DIRECTIVE_SNIPPETS.map((item) => (
          <Button
            key={item.id}
            variant="tonal"
            size="sm"
            disabled={readOnly}
            onClick={() => {
              insertDirective(item.snippet);
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* Write / Split / Preview Panes */}
      <div
        className={cn(
          "grid gap-4",
          mode === "split" ? "lg:grid-cols-2" : "grid-cols-1",
        )}
      >
        {mode !== "preview" ? (
          <Card className="flex flex-col">
            <CardContent className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
                <label htmlFor="markdown-editor-textarea">Markdown Source</label>
                <span className="font-mono tabular-nums">
                  {form.markdownBody.length} chars
                </span>
              </div>
              <Textarea
                id="markdown-editor-textarea"
                value={form.markdownBody}
                disabled={readOnly}
                onChange={(event) => {
                  setForm((prev) => ({
                    ...prev,
                    markdownBody: event.target.value,
                  }));
                }}
                className="min-h-[28rem] flex-1 font-mono text-xs leading-relaxed sm:text-sm"
              />
            </CardContent>
          </Card>
        ) : null}

        {mode !== "write" ? (
          <Card className="flex flex-col">
            <CardContent className="flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Live Safe Directive Preview
                </span>
                <Badge variant="success">No raw HTML</Badge>
              </div>
              <MarkdownArticleRenderer markdown={form.markdownBody} />
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Collapsible Quality / SEO / Revision History Drawer */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent side="right" title="Editorial Quality, SEO & Revisions">
          <Tabs defaultValue="quality">
            <TabsList aria-label="Editor inspector tabs" className="w-full">
              <TabsTab value="quality">
                Quality ({qualityReport.passedCount}/{qualityReport.totalCount})
              </TabsTab>
              <TabsTab value="seo">SEO &amp; OG</TabsTab>
              <TabsTab value="revisions">Revisions</TabsTab>
            </TabsList>

            <TabsPanel value="quality" className="mt-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-chrome p-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="h-4 w-4 text-text-primary"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold text-text-primary">
                      Pre-Publish Quality Gate
                    </span>
                  </div>
                  <Badge
                    variant={qualityReport.isReadyToPublish ? "success" : "warning"}
                    className="font-mono tabular-nums"
                  >
                    {qualityReport.passedCount}/{qualityReport.totalCount} Passed
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span>Word count</span>
                  <span className="font-mono font-semibold text-text-primary tabular-nums">
                    {qualityReport.wordCount} words
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {qualityReport.checks.map((check) => (
                    <div
                      key={check.key}
                      className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-surface-card p-3"
                    >
                      {check.passed ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="mt-0.5 h-4 w-4 shrink-0 text-status-danger"
                          aria-hidden="true"
                        />
                      )}
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-xs font-semibold text-text-primary">
                          {check.label}
                        </span>
                        <span className="text-[11px] text-text-muted">
                          {check.detail}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsPanel>

            <TabsPanel value="seo" className="mt-4">
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-sm font-bold text-text-primary">
                  SEO &amp; Open Graph Metadata
                </h3>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="seo-title-input"
                    className="text-xs font-semibold text-text-muted"
                  >
                    SEO Title
                  </label>
                  <Input
                    id="seo-title-input"
                    value={form.seoTitle}
                    disabled={readOnly}
                    onChange={(event) => {
                      setForm((prev) => ({
                        ...prev,
                        seoTitle: event.target.value,
                      }));
                    }}
                    placeholder="Optional custom <title>"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="seo-desc-input"
                    className="text-xs font-semibold text-text-muted"
                  >
                    Meta Description
                  </label>
                  <Textarea
                    id="seo-desc-input"
                    value={form.seoDescription}
                    disabled={readOnly}
                    onChange={(event) => {
                      setForm((prev) => ({
                        ...prev,
                        seoDescription: event.target.value,
                      }));
                    }}
                    placeholder="150–160 characters for search previews"
                    className="min-h-20"
                  />
                </div>
              </div>
            </TabsPanel>

            <TabsPanel value="revisions" className="mt-4">
              <h3 className="mb-3 inline-flex items-center gap-1.5 font-display text-sm font-bold text-text-primary">
                <GitBranch className="h-4 w-4" aria-hidden="true" />
                Revision History
              </h3>
              {!postId ? (
                <p className="text-xs text-text-muted">
                  Save the draft first to start tracking immutable revisions.
                </p>
              ) : revisionsQuery.isLoading ? (
                <div className="h-16 animate-pulse rounded-xl bg-surface-card" />
              ) : revisionsQuery.data && revisionsQuery.data.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {revisionsQuery.data.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-border-subtle bg-surface-card p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="tonal" className="font-mono tabular-nums">
                          v{rev.versionNumber}
                        </Badge>
                        <span className="font-mono text-[11px] tabular-nums text-text-muted">
                          {new Date(rev.createdAtUtc).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-text-primary">
                        {rev.authorName}
                      </p>
                      <p className="text-text-muted">{rev.summary}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-text-muted">No revisions yet.</p>
              )}
            </TabsPanel>
          </Tabs>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

export function PostEditorView({
  postId,
  readOnly = false,
}: PostEditorViewProps) {
  const postQuery = useQuery({
    ...$api.queryOptions("get", "/api/v1/publishing/posts/{id}", {
      params: { path: { id: postId ?? "" } },
    }),
    enabled: Boolean(postId),
  });

  if (!postId) {
    return <PostEditorSurface readOnly={readOnly} />;
  }

  return (
    <QueryView
      isLoading={postQuery.isLoading}
      isError={postQuery.isError}
      error={postQuery.error}
      data={postQuery.data}
      onRetry={() => {
        void postQuery.refetch();
      }}
    >
      {(post) => (
        <PostEditorSurface
          key={post.rowVersion}
          initialPost={post}
          postId={postId}
          readOnly={readOnly}
        />
      )}
    </QueryView>
  );
}
