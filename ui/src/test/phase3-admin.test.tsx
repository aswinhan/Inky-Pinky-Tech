import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { http, HttpResponse } from "msw";
import { AccessDeniedView } from "@/features/auth-gateway/components/AccessDeniedView";
import { InviteOnboardingView } from "@/features/auth-gateway/components/InviteOnboardingView";
import { SessionExpiredView } from "@/features/auth-gateway/components/SessionExpiredView";
import { PostEditorView } from "@/features/admin-posts/components/PostEditorView";
import { PostsLedgerView } from "@/features/admin-posts/components/PostsLedgerView";
import { MediaVaultView } from "@/features/admin-media/components/MediaVaultView";
import { SeoRedirectsView } from "@/features/admin-seo/components/SeoRedirectsView";
import { TaxonomyManagerView } from "@/features/admin-taxonomy/components/TaxonomyManagerView";
import { ADMIN_ACCESS_ROLES, canEditContent, hasAnyRole, RoleId } from "@/lib/auth";
import { server } from "@/test/server";

function renderWithRouterAndQuery(
  ui: React.ReactElement,
  initialEntry = "/",
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <Outlet />
      </QueryClientProvider>
    ),
  });

  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => ui,
  });

  const newPostRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/admin/posts/new",
    component: () => ui,
  });

  const postsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/admin/posts",
    component: () => ui,
  });

  const editPostRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/admin/posts/$postId/edit",
    component: () => ui,
  });

  const routeTree = rootRoute.addChildren([
    indexRoute,
    postsRoute,
    newPostRoute,
    editPostRoute,
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });

  return render(<RouterProvider router={router} />);
}

describe("Auth Gateway & RBAC Guard Helpers", () => {
  it("evaluates hasAnyRole and canEditContent for Viewer vs TenantAdmin", () => {
    const viewer = {
      isAuthenticated: true,
      roles: [RoleId.Viewer],
    };
    const admin = {
      isAuthenticated: true,
      roles: [RoleId.TenantAdmin],
    };
    const anon = {
      isAuthenticated: false,
      roles: [],
    };

    expect(hasAnyRole(viewer, ADMIN_ACCESS_ROLES)).toBe(true);
    expect(canEditContent(viewer)).toBe(false);
    expect(hasAnyRole(admin, ADMIN_ACCESS_ROLES)).toBe(true);
    expect(canEditContent(admin)).toBe(true);
    expect(hasAnyRole(anon, ADMIN_ACCESS_ROLES)).toBe(false);
  });

  it("renders AccessDeniedView with copyable traceId and passes axe", async () => {
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);

    const { container } = renderWithRouterAndQuery(
      <AccessDeniedView traceId="00-trace-403-xyz" requiredRole="TenantAdmin" />,
    );

    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    expect(screen.getByText("00-trace-403-xyz")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy trace ID" }));
    expect(writeText).toHaveBeenCalledWith("00-trace-403-xyz");

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("renders InviteOnboardingView delegating to /bff/login with no password input", async () => {
    renderWithRouterAndQuery(
      <InviteOnboardingView inviteCode="INV-2026" emailHint="author@inkypinky.tech" />,
    );

    const loginLink = await screen.findByRole("link", {
      name: /Continue with BFF Login/i,
    });
    expect(loginLink.getAttribute("href")).toContain("/bff/login?returnUrl=");
    expect(document.querySelector('input[type="password"]')).toBeNull();
  });

  it("renders SessionExpiredView pointing cleanly to /bff/login", async () => {
    renderWithRouterAndQuery(<SessionExpiredView returnUrl="/admin/posts" />);
    const link = await screen.findByRole("link", { name: /Sign in with OIDC/i });
    expect(link.getAttribute("href")).toContain("/bff/login?returnUrl=");
  });
});

describe("Posts Ledger — Keyset Pagination, RBAC Read-Only & Fluid Delete Modal", () => {
  const samplePosts = [
    {
      id: "01950000-0000-7000-8000-000000000001",
      title: "Building Clean Slices with .NET 10 and Duende BFF Security Hardening",
      slug: "clean-slices-dotnet-10",
      excerpt: "Deep dive into Clean Slice modularity.",
      status: "Published" as const,
      readingTimeMinutes: 8,
      seriesSlug: "dotnet-clean-slices",
      tags: ["dotnet"],
      updatedAtUtc: "2026-12-20T10:00:00Z",
    },
    {
      id: "01950000-0000-7000-8000-000000000002",
      title: "Zero-Cookie Privacy Analytics in SQL Server 2025",
      slug: "privacy-analytics-sql-2025",
      excerpt: "Daily rotating salted hashes.",
      status: "Draft" as const,
      readingTimeMinutes: 6,
      seriesSlug: null,
      tags: ["sql"],
      updatedAtUtc: "2026-12-21T10:00:00Z",
    },
  ];

  it("renders keyset cursor pagination and disables mutations for Viewer", async () => {
    server.use(
      http.get("/api/v1/publishing/series", () => HttpResponse.json([])),
      http.get("/api/v1/publishing/posts", () =>
        HttpResponse.json({
          items: samplePosts,
          nextCursor: "cursor-page-2",
        }),
      ),
    );

    renderWithRouterAndQuery(
      <PostsLedgerView filters={{ kind: "posts" }} readOnly />,
      "/admin/posts",
    );

    expect(
      await screen.findByText(
        "Building Clean Slices with .NET 10 and Duende BFF Security Hardening",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /New post/i })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Archive or delete/i }),
    ).toBeNull();
  });

  it("opens wide fluid 672px Delete confirmation modal for TenantAdmin and passes axe", async () => {
    server.use(
      http.get("/api/v1/publishing/series", () => HttpResponse.json([])),
      http.get("/api/v1/publishing/posts", () =>
        HttpResponse.json({
          items: samplePosts,
          nextCursor: null,
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithRouterAndQuery(
      <PostsLedgerView filters={{ kind: "posts" }} readOnly={false} />,
      "/admin/posts",
    );

    const deleteBtn = await screen.findByRole("button", {
      name: /Archive or delete Zero-Cookie Privacy Analytics/i,
    });
    await user.click(deleteBtn);

    const dialog = await screen.findByRole("dialog");
    expect(dialog.className).toContain("w-[min(42rem,calc(100vw-2rem))]");
    expect(screen.getByText("Archive or delete post?")).toBeInTheDocument();

    const results = await axe(dialog);
    expect(results.violations).toHaveLength(0);
  });
});

describe("Split Markdown Editor — 409 Concurrency.Conflict Recovery", () => {
  it("shows explicit 409 Concurrency.Conflict banner with traceId on stale save", async () => {
    const postId = "01950000-0000-7000-8000-000000000099";

    server.use(
      http.get(`/api/v1/publishing/posts/${postId}`, () =>
        HttpResponse.json({
          id: postId,
          title: "Concurrency Guide",
          slug: "concurrency-guide",
          excerpt: "Optimistic locking with RowVersion.",
          markdownBody: "# Concurrency Guide\n\nOriginal paragraph.",
          status: "Draft",
          readingTimeMinutes: 5,
          tags: ["dotnet"],
          updatedAtUtc: "2026-12-22T09:00:00Z",
          rowVersion: "v1-token",
        }),
      ),
      http.get("/api/v1/publishing/categories", () =>
        HttpResponse.json([
          {
            id: "cat-1",
            name: "Backend Engineering",
            slug: "backend-engineering",
            parentCategoryId: null,
            postCount: 4,
          },
        ]),
      ),
      http.get(`/api/v1/publishing/posts/${postId}/quality-check`, () =>
        HttpResponse.json({
          postId,
          passedCount: 4,
          totalCount: 5,
          isReadyToPublish: false,
          wordCount: 215,
          checks: [
            {
              key: "title_slug",
              label: "Title & URL slug present",
              passed: true,
              severity: "Info",
              detail: "Valid headline and canonical slug.",
            },
            {
              key: "word_count",
              label: "Minimum word count (300+ words)",
              passed: false,
              severity: "Warning",
              detail: "Currently 215 words.",
            },
          ],
        }),
      ),
      http.put(`/api/v1/publishing/posts/${postId}`, () =>
        HttpResponse.json(
          {
            title: "Concurrency conflict",
            status: 409,
            detail: "This post was modified in another tab.",
            traceId: "00-conflict-409-trace",
            errorCode: "Concurrency.Conflict",
          },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    const user = userEvent.setup();
    renderWithRouterAndQuery(
      <PostEditorView postId={postId} readOnly={false} />,
      `/admin/posts/${postId}/edit`,
    );

    const saveBtn = await screen.findByRole("button", { name: /Save draft/i });
    await user.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(screen.getByText("409 Concurrency.Conflict")).toBeInTheDocument();
    expect(screen.getByText(/00-conflict-409-trace/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Reload latest/i }),
    ).toBeInTheDocument();
  });

  it("inserts a safe Tip directive into the markdown editor and renders live preview", async () => {
    const user = userEvent.setup();
    renderWithRouterAndQuery(
      <PostEditorView readOnly={false} />,
      "/admin/posts/new",
    );

    const tipBtn = await screen.findByRole("button", { name: "+ Tip" });
    await user.click(tipBtn);

    expect(await screen.findByText("Editorial tip")).toBeInTheDocument();

    // Open right drawer and verify Pre-Publish Quality tab
    const qualityBtn = screen.getByRole("button", { name: /Quality \(/i });
    await user.click(qualityBtn);
    expect(await screen.findByText("Pre-Publish Quality Gate")).toBeInTheDocument();
  });
});

describe("Media Vault & SEO Redirects", () => {
  it("renders Media Vault badges and filters Missing Alt Text assets", async () => {
    server.use(
      http.get("/api/v1/media/assets", () =>
        HttpResponse.json({
          items: [
            {
              id: "01950000-0000-7000-8000-000000000101",
              fileName: "architecture-flow.svg",
              contentType: "image/svg+xml",
              sizeBytes: 18420,
              altText: null,
              url: "/media/architecture-flow.svg",
              isSanitizedSvg: true,
              createdAtUtc: "2026-12-22T10:00:00Z",
            },
            {
              id: "01950000-0000-7000-8000-000000000102",
              fileName: "hero-banner.webp",
              contentType: "image/webp",
              sizeBytes: 94210,
              altText: "Linen and Navy hero diagram",
              url: "/media/hero-banner.webp",
              isSanitizedSvg: false,
              exifStripped: true,
              variants: [
                { widthLabel: "300w", widthPx: 300, format: "webp", url: "/media/h-300w.webp", sizeBytes: 12000 },
                { widthLabel: "800w", widthPx: 800, format: "webp", url: "/media/h-800w.webp", sizeBytes: 42000 },
                { widthLabel: "1200w", widthPx: 1200, format: "webp", url: "/media/h-1200w.webp", sizeBytes: 94210 },
              ],
              createdAtUtc: "2026-12-22T10:05:00Z",
            },
          ],
          nextCursor: null,
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithRouterAndQuery(<MediaVaultView readOnly={false} />);

    expect((await screen.findAllByText("architecture-flow.svg")).length).toBeGreaterThan(0);
    expect(screen.getByText("hero-banner.webp")).toBeInTheDocument();

    // Select raster asset to inspect EXIF/GPS Stripped badge & WebP variants
    await user.click(screen.getByRole("button", { name: /hero-banner\.webp/i }));
    expect(await screen.findByText("EXIF/GPS Stripped")).toBeInTheDocument();
    expect(screen.getByText(/300w · webp/i)).toBeInTheDocument();
    expect(screen.getByText(/800w · webp/i)).toBeInTheDocument();
    expect(screen.getByText(/1200w · webp/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Missing Alt Text" }));
    expect(screen.getAllByText("architecture-flow.svg").length).toBeGreaterThan(0);
    expect(screen.queryByText("hero-banner.webp")).toBeNull();
  });

  it("renders SEO discovery probes and 301 redirect table", async () => {
    server.use(
      http.get("/api/v1/discovery/seo-health", () =>
        HttpResponse.json({
          sitemapStatus: "Healthy",
          rssStatus: "Healthy",
          llmsTxtStatus: "Healthy",
          techArticleSchemaStatus: "Valid",
          personSchemaStatus: "Valid",
          authorName: "Aswin Rajan",
          authorRole: "Principal Engineer",
          sameAsLinks: [],
        }),
      ),
      http.get("/api/v1/publishing/redirects", () =>
        HttpResponse.json([
          {
            id: "01950000-0000-7000-8000-000000000201",
            sourcePath: "/posts/old-bff",
            targetPath: "/posts/duende-bff-patterns-dotnet-10",
            statusCode: 301,
            hitCount: 142,
            createdAtUtc: "2026-12-20T10:00:00Z",
          },
        ]),
      ),
    );

    renderWithRouterAndQuery(<SeoRedirectsView readOnly={false} />);

    expect(await screen.findByText("/llms.txt")).toBeInTheDocument();
    expect(screen.getByText("/sitemap.xml")).toBeInTheDocument();
    expect(screen.getByText("Person E-E-A-T")).toBeInTheDocument();
    expect(await screen.findByText("/posts/old-bff")).toBeInTheDocument();
    expect(screen.getByText("142")).toBeInTheDocument();
  });

  it("renders Hierarchical Categories tab in TaxonomyManagerView", async () => {
    server.use(
      http.get("/api/v1/publishing/series", () => HttpResponse.json([])),
      http.get("/api/v1/publishing/tags", () => HttpResponse.json([])),
      http.get("/api/v1/publishing/posts", () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
      http.get("/api/v1/publishing/categories", () =>
        HttpResponse.json([
          {
            id: "cat-root",
            name: "Backend Engineering",
            slug: "backend-engineering",
            parentCategoryId: null,
            postCount: 4,
          },
          {
            id: "cat-child",
            name: "EF Core 10",
            slug: "ef-core-10",
            parentCategoryId: "cat-root",
            postCount: 2,
          },
        ]),
      ),
    );

    const user = userEvent.setup();
    renderWithRouterAndQuery(<TaxonomyManagerView readOnly={false} />);

    await user.click(await screen.findByRole("tab", { name: "Categories" }));
    expect(await screen.findByText("Hierarchical Category Tree")).toBeInTheDocument();
    expect(screen.getByText("EF Core 10")).toBeInTheDocument();
    expect(screen.getByText("/backend-engineering/ef-core-10")).toBeInTheDocument();
  });
});
