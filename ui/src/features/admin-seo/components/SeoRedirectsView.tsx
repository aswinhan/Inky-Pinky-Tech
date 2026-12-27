import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Plus,
  Share2,
} from "lucide-react";
import { $api } from "@/api/client";
import { QueryView } from "@/components/feedback/QueryView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const DISCOVERY_PROBES = [
  { path: "/sitemap.xml", label: "Sitemap XML", status: "Healthy" },
  { path: "/rss.xml", label: "RSS 2.0 Feed", status: "Healthy" },
  { path: "/llms.txt", label: "AI Discovery llms.txt", status: "Healthy" },
  { path: "JSON-LD", label: "TechArticle Schema", status: "Valid" },
] as const;

export interface SeoRedirectsViewProps {
  readOnly?: boolean;
}

export function SeoRedirectsView({ readOnly = false }: SeoRedirectsViewProps) {
  const queryClient = useQueryClient();
  const [previewTitle, setPreviewTitle] = useState(
    "Bulletproof Duende BFF Patterns in .NET 10",
  );
  const [previewDesc, setPreviewDesc] = useState(
    "Zero tokens in localStorage, strict pre-parsing 403 RBAC, and HTML-encoded SEO injection.",
  );
  const [previewUrl, setPreviewUrl] = useState(
    "inkypinky.tech/posts/duende-bff-patterns-dotnet-10",
  );
  const [sourcePath, setSourcePath] = useState("");
  const [targetPath, setTargetPath] = useState("");

  const redirectsQuery = useQuery(
    $api.queryOptions("get", "/api/v1/publishing/redirects"),
  );
  const seoHealthQuery = useQuery(
    $api.queryOptions("get", "/api/v1/discovery/seo-health"),
  );

  const seoHealth = seoHealthQuery.data;
  const probes = [
    {
      path: "/sitemap.xml",
      label: "Sitemap XML",
      status: seoHealth?.sitemapStatus ?? DISCOVERY_PROBES[0].status,
    },
    {
      path: "/rss.xml",
      label: "RSS 2.0 Feed",
      status: seoHealth?.rssStatus ?? DISCOVERY_PROBES[1].status,
    },
    {
      path: "/llms.txt",
      label: "AI Discovery llms.txt",
      status: seoHealth?.llmsTxtStatus ?? DISCOVERY_PROBES[2].status,
    },
    {
      path: "JSON-LD",
      label: "TechArticle Schema",
      status: seoHealth?.techArticleSchemaStatus ?? DISCOVERY_PROBES[3].status,
    },
    {
      path: "Person E-E-A-T",
      label: seoHealth?.authorName
        ? `Author: ${seoHealth.authorName}`
        : "Author E-E-A-T Schema",
      status: seoHealth?.personSchemaStatus ?? "Valid",
    },
  ];

  const createRedirectMutation = $api.useMutation(
    "post",
    "/api/v1/publishing/redirects",
    {
      onSuccess: () => {
        setSourcePath("");
        setTargetPath("");
        void queryClient.invalidateQueries({
          queryKey: ["get", "/api/v1/publishing/redirects"],
        });
      },
    },
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
          SEO, llms.txt &amp; 301 Redirects
        </h2>
        <p className="text-sm text-text-muted">
          Monitor machine-readable discovery endpoints, preview Open Graph cards, and manage permanent slug redirects.
        </p>
      </div>

      {/* Discovery Health Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {probes.map((probe) => (
          <Card key={probe.path}>
            <CardContent className="flex items-center justify-between gap-2 p-4">
              <div className="flex min-w-0 flex-col">
                <code className="truncate font-mono text-xs font-bold text-text-primary">
                  {probe.path}
                </code>
                <span className="truncate text-xs text-text-muted">
                  {probe.label}
                </span>
              </div>
              <Badge
                variant={
                  probe.status === "Healthy" || probe.status === "Valid"
                    ? "success"
                    : "warning"
                }
              >
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                {probe.status}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Live LinkedIn / X OG Card Previewer */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-text-muted" aria-hidden="true" />
            <CardTitle>Live Open Graph Card Previewer</CardTitle>
          </div>
          <CardDescription>
            Preview how links render when shared on LinkedIn or X
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="og-title"
                className="text-xs font-semibold text-text-muted"
              >
                OG Title
              </label>
              <Input
                id="og-title"
                value={previewTitle}
                onChange={(event) => {
                  setPreviewTitle(event.target.value);
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="og-desc"
                className="text-xs font-semibold text-text-muted"
              >
                OG Description
              </label>
              <Input
                id="og-desc"
                value={previewDesc}
                onChange={(event) => {
                  setPreviewDesc(event.target.value);
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="og-url"
                className="text-xs font-semibold text-text-muted"
              >
                Canonical URL
              </label>
              <Input
                id="og-url"
                value={previewUrl}
                onChange={(event) => {
                  setPreviewUrl(event.target.value);
                }}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="overflow-x-clip rounded-card border border-border-strong bg-surface-card shadow-raised">
              <div className="flex h-36 items-center justify-center bg-surface-code px-6 text-center text-text-on-code">
                <span className="font-display text-lg font-extrabold tracking-tight">
                  {previewTitle || "Untitled Article"}
                </span>
              </div>
              <div className="flex flex-col gap-1 border-t border-border-subtle p-4">
                <span className="truncate font-mono text-[11px] uppercase tracking-wide text-text-muted">
                  {previewUrl}
                </span>
                <p className="truncate text-sm font-bold text-text-primary">
                  {previewTitle}
                </p>
                <p className="line-clamp-2 text-xs text-text-muted">
                  {previewDesc}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 301 Redirects CRUD Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-text-muted" aria-hidden="true" />
            <CardTitle>301 Permanent Redirects</CardTitle>
          </div>
          <CardDescription>
            Prevent 404 link rot whenever a post slug is renamed
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {readOnly ? null : (
            <form
              className="grid gap-2.5 sm:grid-cols-[1fr_auto_1fr_auto]"
              onSubmit={(event) => {
                event.preventDefault();
                if (!sourcePath.trim() || !targetPath.trim()) {
                  return;
                }
                createRedirectMutation.mutate({
                  body: {
                    sourcePath: sourcePath.trim(),
                    targetPath: targetPath.trim(),
                  },
                });
              }}
            >
              <Input
                value={sourcePath}
                onChange={(event) => {
                  setSourcePath(event.target.value);
                }}
                placeholder="/posts/old-slug"
                aria-label="Source path"
                className="font-mono text-xs"
              />
              <span className="hidden items-center justify-center text-text-muted sm:flex">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
              <Input
                value={targetPath}
                onChange={(event) => {
                  setTargetPath(event.target.value);
                }}
                placeholder="/posts/new-slug"
                aria-label="Target path"
                className="font-mono text-xs"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={createRedirectMutation.isPending}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add 301
              </Button>
            </form>
          )}

          <QueryView
            isLoading={redirectsQuery.isLoading}
            isError={redirectsQuery.isError}
            error={redirectsQuery.error}
            data={redirectsQuery.data}
            isEmpty={(data) => data.length === 0}
            onRetry={() => {
              void redirectsQuery.refetch();
            }}
            emptyState={{
              title: "No redirects configured",
              description: "Add a 301 redirect above to preserve inbound SEO equity.",
            }}
          >
            {(redirects) => (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-xs uppercase tracking-wide text-text-muted">
                      <th className="py-2.5 pr-4 font-semibold">Source</th>
                      <th className="px-3 py-2.5 font-semibold">Target</th>
                      <th className="px-3 py-2.5 font-semibold">Code</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">Hits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {redirects.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 font-mono text-xs text-text-primary">
                          {r.sourcePath}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-text-muted">
                          {r.targetPath}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="info" className="font-mono tabular-nums">
                            {r.statusCode}
                          </Badge>
                        </td>
                        <td className="py-3 pl-3 text-right font-mono text-xs tabular-nums text-text-primary">
                          {r.hitCount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryView>
        </CardContent>
      </Card>
    </div>
  );
}
