import { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import { HomeFeedView } from "@/features/public-blog/components/HomeFeedView";
import { PostDetailView } from "@/features/public-blog/components/PostDetailView";
import { ContactFormView } from "@/features/portfolio/components/ContactFormView";
import { contactFormSchema } from "@/features/portfolio/data/contact-schema";
import { CommandPaletteDialog } from "@/features/command-palette/components/CommandPaletteDialog";
import { useAppShellStore } from "@/stores/app-shell.store";

function renderWithRouter(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const rootRoute = createRootRoute({
    component: () => <>{ui}</>,
  });
  const postsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/posts/$slug",
    component: () => <div>Post route</div>,
  });
  const seriesRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/series",
    component: () => <div>Series route</div>,
  });
  const seriesSlugRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/series/$slug",
    component: () => <div>Series slug route</div>,
  });
  const contactRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/contact",
    component: () => <div>Contact route</div>,
  });
  const routeTree = rootRoute.addChildren([
    postsRoute,
    seriesRoute,
    seriesSlugRoute,
    contactRoute,
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });

  return {
    queryClient,
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}

describe("Home Feed — 5-State UI Contract", () => {
  it("renders loading skeleton while feed is fetching", async () => {
    server.use(
      http.get("/api/v1/publishing/tags", () => HttpResponse.json([])),
      http.get("/api/v1/discovery/feed", async () => {
        await new Promise((resolve) => setTimeout(resolve, 150));
        return HttpResponse.json({ items: [], nextCursor: null });
      }),
    );

    renderWithRouter(<HomeFeedView activeTag="all" onTagChange={vi.fn()} />);
    expect(await screen.findByRole("status", { name: "Loading articles" })).toBeInTheDocument();
  });

  it("renders populated feed with featured article and passes axe audit", async () => {
    server.use(
      http.get("/api/v1/publishing/tags", () =>
        HttpResponse.json([{ name: ".NET 10", slug: "dotnet", postCount: 3 }]),
      ),
      http.get("/api/v1/discovery/feed", () =>
        HttpResponse.json({
          items: [
            {
              id: "11111111-1111-1111-1111-111111111111",
              title: "Clean Slice Modular Monolith Guide",
              slug: "clean-slice-guide",
              excerpt: "Build strict module boundaries with EF Core 10 Named Query Filters.",
              status: "Published",
              readingTimeMinutes: 8,
              seriesSlug: "clean-slice-dotnet-10",
              tags: ["dotnet", "architecture"],
              publishedAtUtc: "2026-12-20T10:00:00Z",
              updatedAtUtc: "2026-12-20T10:00:00Z",
              hasInteractiveQuiz: true,
            },
            {
              id: "22222222-2222-2222-2222-222222222222",
              title: "Bulletproof React 19 Patterns",
              slug: "react-19-patterns",
              excerpt: "Base UI primitives and Tailwind v4 semantic tokens.",
              status: "Published",
              readingTimeMinutes: 6,
              tags: ["react"],
              publishedAtUtc: "2026-12-18T10:00:00Z",
              updatedAtUtc: "2026-12-18T10:00:00Z",
              hasInteractiveQuiz: false,
            },
          ],
          nextCursor: null,
        }),
      ),
    );

    const { container } = renderWithRouter(
      <HomeFeedView activeTag="all" onTagChange={vi.fn()} />,
    );

    expect(
      await screen.findByText("Clean Slice Modular Monolith Guide"),
    ).toBeInTheDocument();
    expect(screen.getByText("Bulletproof React 19 Patterns")).toBeInTheDocument();

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("renders empty state when no posts match active filter", async () => {
    const onTagChange = vi.fn();
    server.use(
      http.get("/api/v1/publishing/tags", () => HttpResponse.json([])),
      http.get("/api/v1/discovery/feed", () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );

    const user = userEvent.setup();
    renderWithRouter(<HomeFeedView activeTag="sql" onTagChange={onTagChange} />);
    expect(
      await screen.findByText("No articles match this topic yet"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show all topics" }));
    expect(onTagChange).toHaveBeenCalledWith("all");
  });

  it("renders RFC 9457 error state with traceId", async () => {
    server.use(
      http.get("/api/v1/publishing/tags", () => HttpResponse.json([])),
      http.get("/api/v1/discovery/feed", () =>
        HttpResponse.json(
          {
            title: "Feed temporarily unavailable",
            status: 503,
            detail: "Database maintenance in progress.",
            traceId: "trace-feed-503",
          },
          { status: 503 },
        ),
      ),
    );

    renderWithRouter(<HomeFeedView activeTag="all" onTagChange={vi.fn()} />);
    expect(await screen.findByText("Feed temporarily unavailable")).toBeInTheDocument();
    expect(screen.getByText("trace-feed-503")).toBeInTheDocument();
  });

  it("renders RBAC Forbidden state on HTTP 403", async () => {
    server.use(
      http.get("/api/v1/publishing/tags", () => HttpResponse.json([])),
      http.get("/api/v1/discovery/feed", () =>
        HttpResponse.json(
          {
            title: "Forbidden",
            status: 403,
            detail: "Preview access requires Author role.",
            traceId: "trace-feed-403",
          },
          { status: 403 },
        ),
      ),
    );

    renderWithRouter(<HomeFeedView activeTag="all" onTagChange={vi.fn()} />);
    expect(await screen.findByText("Access restricted")).toBeInTheDocument();
    expect(
      screen.getByText("Preview access requires Author role."),
    ).toBeInTheDocument();
  });
});

describe("Post Detail — Interactive Directives & XSS Sanitization", () => {
  it("renders quiz feedback, code stepper line switching, compare toggle, and strips <script> XSS", async () => {
    const markdownWithDirectives = [
      "## Safe Architecture",
      "",
      "Intro with malicious payload <script>window.__xss = true;</script><img src=x onerror=\"alert(1)\" />.",
      "",
      ':::quiz title="Quick Check"',
      "question: Which header protects Duende BFF endpoints?",
      "- [ ] X-Powered-By: 1",
      "- [x] X-CSRF: 1",
      "explanation: Duende BFF requires X-CSRF: 1 on API calls.",
      ":::",
      "",
      ':::steps title="Endpoint Slice" file="Endpoints.cs"',
      "```csharp",
      "app.MapGet(\"/feed\", handler)",
      "   .AllowAnonymous()",
      "   .RequireRateLimiting(\"public\");",
      "```",
      "- lines=1-1 | Map route | Registers the public GET endpoint.",
      "- lines=2-3 | Harden route | Allows anonymous reads with rate limiting.",
      ":::",
      "",
      ':::compare title="Filter Safety"',
      "### Anti-Pattern",
      "```csharp",
      "db.Posts.IgnoreQueryFilters();",
      "```",
      "Removes TenantIsolation globally.",
      "### Clean Slice Pro",
      "```csharp",
      "db.Posts.IgnoreQueryFilters([\"SoftDelete\"]);",
      "```",
      "Preserves TenantIsolation safely.",
      ":::",
      "",
      ':::tip title="Performance"',
      "Cache public feeds with HybridCache.",
      ":::",
      "",
      "```mermaid",
      "flowchart LR; A-->B",
      "```",
    ].join("\n");

    server.use(
      http.get("/api/v1/discovery/posts/clean-slice-guide", () =>
        HttpResponse.json({
          id: "11111111-1111-1111-1111-111111111111",
          title: "Clean Slice Guide",
          slug: "clean-slice-guide",
          excerpt: "Safe directives demo.",
          status: "Published",
          accessTier: "SubscribersOnly",
          readingTimeMinutes: 7,
          seriesSlug: "clean-slice-dotnet-10",
          tags: ["dotnet"],
          publishedAtUtc: "2026-12-20T10:00:00Z",
          updatedAtUtc: "2026-12-20T10:00:00Z",
          canonicalUrl: "https://inkypinky.tech/posts/clean-slice-guide",
          markdownBody: markdownWithDirectives,
          hasInteractiveQuiz: true,
        }),
      ),
      http.get("/api/v1/discovery/posts/clean-slice-guide/related", () =>
        HttpResponse.json([
          {
            id: "rel-1",
            title: "EF Core 10 Named Query Filters",
            slug: "ef-core-10-named-query-filters",
            excerpt: "Prevent cross-tenant leaks safely.",
            readingTimeMinutes: 7,
            accessTier: "Public",
            tags: ["dotnet", "security"],
            sharedTagCount: 2,
            score: 4.1,
          },
          {
            id: "rel-2",
            title: "HybridCache + Redis L2",
            slug: "hybrid-cache-redis-l2",
            excerpt: "Stampede-safe L1/L2 caching.",
            readingTimeMinutes: 6,
            accessTier: "Public",
            tags: ["dotnet"],
            sharedTagCount: 1,
            score: 2.8,
          },
          {
            id: "rel-3",
            title: "Pre-Parsing RBAC in .NET 10",
            slug: "pre-parsing-rbac-net10",
            excerpt: "Fail-closed 403 at the routing edge.",
            readingTimeMinutes: 8,
            accessTier: "Premium",
            tags: ["dotnet", "rbac"],
            sharedTagCount: 2,
            score: 3.9,
          },
        ]),
      ),
      http.post("/api/v1/analytics/events", () =>
        new HttpResponse(null, { status: 202 }),
      ),
    );

    const user = userEvent.setup();
    const { container } = renderWithRouter(
      <PostDetailView slug="clean-slice-guide" />,
    );

    // 1. Verify XSS neutralization
    expect(await screen.findByText("Clean Slice Guide")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();

    // 2. Quiz answer feedback + mastery counter
    await user.click(screen.getByRole("button", { name: /X-CSRF: 1/i }));
    expect(await screen.findByText("Spot on! Checkpoint complete.")).toBeInTheDocument();
    expect(screen.getByText("1/1 Mastered")).toBeInTheDocument();

    // 3. Code Stepper line range highlighting switches on step pill click
    expect(container.querySelector('[data-line="1"]')?.getAttribute("data-highlighted")).toBe("true");
    expect(container.querySelector('[data-line="2"]')?.getAttribute("data-highlighted")).toBe("false");

    await user.click(screen.getByRole("tab", { name: /2\.\s*Harden route/i }));
    expect(container.querySelector('[data-line="1"]')?.getAttribute("data-highlighted")).toBe("false");
    expect(container.querySelector('[data-line="2"]')?.getAttribute("data-highlighted")).toBe("true");
    expect(container.querySelector('[data-line="3"]')?.getAttribute("data-highlighted")).toBe("true");

    // 4. Compare toggle switches modes
    await user.click(screen.getByRole("tab", { name: /Anti-Pattern/i }));
    expect(screen.getByText("Removes TenantIsolation globally.")).toBeInTheDocument();

    // 5. AccessTier pill & Algorithmic Related Guides strip
    expect(screen.getByText("Subscribers Only")).toBeInTheDocument();
    expect(await screen.findByText("Picked For You — Related Guides")).toBeInTheDocument();
    expect(screen.getByText("EF Core 10 Named Query Filters")).toBeInTheDocument();
    expect(screen.getByText("HybridCache + Redis L2")).toBeInTheDocument();
    expect(screen.getByText("Pre-Parsing RBAC in .NET 10")).toBeInTheDocument();
  });
});

describe("Contact Form — Zod .strip() & RFC 9457 Field Error Binding", () => {
  it("strips unknown fields with Zod .strip()", () => {
    const parsed = contactFormSchema.parse({
      name: "Ada",
      email: "ada@example.com",
      subject: "Hello",
      message: "Checking strict schema stripping!",
      unexpectedAdminFlag: true,
    });
    expect("unexpectedAdminFlag" in parsed).toBe(false);
  });

  it("maps RFC 9457 ProblemDetails validation errors to React Hook Form fields", async () => {
    server.use(
      http.post("/api/v1/audience/inquiries", () =>
        HttpResponse.json(
          {
            title: "Validation failed",
            status: 400,
            errors: {
              Email: ["This email domain is blocked."],
            },
          },
          { status: 400 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderWithRouter(<ContactFormView />);

    await user.type(await screen.findByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@blocked.test");
    await user.type(screen.getByLabelText("Subject"), "Architecture Q");
    await user.type(
      screen.getByLabelText("Message"),
      "Testing server-side RFC 9457 field error binding.",
    );
    await user.click(screen.getByRole("button", { name: "Send inquiry" }));

    expect(
      await screen.findByText("This email domain is blocked."),
    ).toBeInTheDocument();
  });
});

describe("Command Palette — Keyboard Navigation", () => {
  it("supports ArrowDown, ArrowUp, and Escape with grouped results", async () => {
    useAppShellStore.setState({ commandPaletteOpen: true, theme: "light" });
    server.use(
      http.get("/api/v1/discovery/search", () =>
        HttpResponse.json([
          {
            id: "s-1",
            title: "HybridCache Deep Dive",
            slug: "hybrid-cache-deep-dive",
            kind: "Post",
            snippet: "L1 and L2 invalidation with Redis.",
          },
        ]),
      ),
    );

    const user = userEvent.setup();
    renderWithRouter(<CommandPaletteDialog />);

    const input = await screen.findByRole("combobox", {
      name: "Search articles, quizzes, and actions",
    });
    expect(screen.getByText("Interactive Quizzes")).toBeInTheDocument();
    expect(screen.getByText("Quick Actions")).toBeInTheDocument();

    const firstQuiz = screen.getByRole("option", {
      name: /EF Core 10 Named Query Filters/i,
    });
    expect(firstQuiz.getAttribute("aria-selected")).toBe("true");

    await user.click(input);
    await user.keyboard("{ArrowDown}");
    const secondQuiz = screen.getByRole("option", {
      name: /Duende BFF Anti-Forgery Quiz/i,
    });
    expect(secondQuiz.getAttribute("aria-selected")).toBe("true");

    await user.keyboard("{ArrowUp}");
    expect(firstQuiz.getAttribute("aria-selected")).toBe("true");

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(useAppShellStore.getState().commandPaletteOpen).toBe(false);
    });
  });
});
