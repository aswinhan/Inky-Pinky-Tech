import { render, screen, waitFor, within } from "@testing-library/react";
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
import { AudienceCrmView } from "@/features/admin-audience/components/AudienceCrmView";
import { RbacSettingsView } from "@/features/admin-rbac/components/RbacSettingsView";
import { OpsBackupsView } from "@/features/admin-ops/components/OpsBackupsView";
import { SiteSettingsView } from "@/features/admin-settings/components/SiteSettingsView";
import { AuditLogsView } from "@/features/admin-audit/components/AuditLogsView";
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

  const auditLogsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/admin/ops/audit-logs",
    component: () => ui,
  });

  const rbacRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/admin/settings/rbac",
    component: () => ui,
  });

  const routeTree = rootRoute.addChildren([
    indexRoute,
    auditLogsRoute,
    rbacRoute,
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });

  return render(<RouterProvider router={router} />);
}

describe("Audience CRM (/admin/audience)", () => {
  it("renders Contact Inquiries inbox, internal notes, and Newsletter Subscribers tab", async () => {
    server.use(
      http.get("/api/v1/audience/inquiries", () =>
        HttpResponse.json([
          {
            id: "inq-1",
            name: "Elena Rostova",
            email: "elena@example.com",
            subject: "Architecture Workshop Request",
            message: "Would love to schedule a Clean Slice workshop.",
            status: "New",
            leadScore: 85,
            company: "Contoso Cloud",
            jobTitle: "VP Engineering",
            originPostSlug: "clean-slice-guide",
            utmSource: "linkedin",
            utmMedium: "social",
            autoTags: ["enterprise"],
            createdAtUtc: "2026-12-22T09:00:00Z",
          },
        ]),
      ),
      http.get("/api/v1/audience/subscribers", () =>
        HttpResponse.json({
          items: [
            {
              id: "sub-1",
              email: "reader1@example.com",
              status: "Confirmed",
              tags: ["dotnet", "security"],
              autoTags: ["dotnet10"],
              leadScore: 82,
              company: "Meridian Labs",
              jobTitle: "Architect",
              originPostSlug: "rbac-guide",
              utmSource: "github",
              utmMedium: "readme",
              confirmedAtUtc: "2026-12-20T10:00:00Z",
              createdAtUtc: "2026-12-19T10:00:00Z",
            },
            {
              id: "sub-2",
              email: "pending@example.com",
              status: "Pending",
              tags: ["react"],
              autoTags: [],
              leadScore: 30,
              confirmedAtUtc: null,
              createdAtUtc: "2026-12-23T10:00:00Z",
            },
          ],
          nextCursor: null,
        }),
      ),
    );

    const user = userEvent.setup();
    const { container } = renderWithRouterAndQuery(
      <AudienceCrmView readOnly={false} />,
    );

    expect(
      (await screen.findAllByText("Architecture Workshop Request")).length,
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Score: 85 • Hot").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/UTM: linkedin\/social/i)).toBeInTheDocument();

    // Add an internal note
    await user.type(
      screen.getByLabelText("Internal note"),
      "Follow up after holidays.",
    );
    await user.click(screen.getByRole("button", { name: "Save note" }));
    expect(screen.getByText("Follow up after holidays.")).toBeInTheDocument();

    // Transition status to Replied
    await user.click(screen.getByRole("button", { name: "Replied" }));

    // Convert to subscriber
    await user.click(
      screen.getByRole("button", { name: "Convert to Subscriber" }),
    );
    expect(
      screen.getByRole("button", { name: "Added to Pending Opt-In" }),
    ).toBeDisabled();

    // Switch to Newsletter Subscribers tab
    await user.click(
      screen.getByRole("tab", { name: "Newsletter Subscribers" }),
    );
    expect(await screen.findByText("reader1@example.com")).toBeInTheDocument();
    expect(screen.getByText("pending@example.com")).toBeInTheDocument();

    // Filter to Pending only
    await user.click(screen.getByRole("button", { name: "Pending" }));
    expect(screen.queryByText("reader1@example.com")).toBeNull();
    expect(screen.getByText("pending@example.com")).toBeInTheDocument();

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });
});

describe("RBAC & Scoped API Keys (/admin/settings/rbac)", () => {
  it("opens one-time API key plaintext dialog with show-once warning and HMAC-SHA256 note, and revokes keys", async () => {
    server.use(
      http.get("/api/v1/rbac/api-keys", () =>
        HttpResponse.json([
          {
            id: "key-existing",
            name: "Legacy Feed Sync",
            prefix: "ipt_live_****",
            scopes: ["discovery:read"],
            isRevoked: false,
            lastUsedAtUtc: "2026-12-20T08:00:00Z",
            createdAtUtc: "2026-12-01T08:00:00Z",
          },
        ]),
      ),
    );

    const user = userEvent.setup();
    renderWithRouterAndQuery(<RbacSettingsView readOnly={false} />);

    expect(await screen.findByText("Legacy Feed Sync")).toBeInTheDocument();
    expect(screen.getByText("Edit Own Drafts")).toBeInTheDocument();
    expect(
      screen.getByText("Edit/Delete Any Post (Resource Auth)"),
    ).toBeInTheDocument();

    // Create new API key
    await user.click(screen.getByRole("button", { name: /Create API Key/i }));
    await user.type(screen.getByPlaceholderText(/GitHub Actions/i), "CI Bot");
    await user.click(screen.getByRole("button", { name: "Generate Key" }));

    // Verify show-once reveal dialog
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Save your API key now"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Show-once secret warning/i),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/HMAC-SHA256/i)).toBeInTheDocument();

    const results = await axe(dialog);
    expect(results.violations).toHaveLength(0);

    await user.click(
      screen.getByRole("button", { name: /I have stored this key/i }),
    );

    // Revoke existing key
    const revokeBtn = screen.getByRole("button", {
      name: "Revoke Legacy Feed Sync",
    });
    await user.click(revokeBtn);
    await waitFor(() => {
      expect(revokeBtn).toBeDisabled();
    });
  });
});

describe("Ops & Backups (/admin/ops/backups)", () => {
  it("enforces TenantAdmin 403 gating with copyable traceId", async () => {
    server.use(
      http.get("/api/v1/ops/health-summary", () =>
        HttpResponse.json(
          {
            title: "Forbidden",
            status: 403,
            detail: "TenantAdmin role required for DR & backup telemetry.",
            traceId: "00-ops-403-trace",
          },
          { status: 403, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    renderWithRouterAndQuery(<OpsBackupsView readOnly />);

    expect(
      await screen.findByText("TenantAdmin access required"),
    ).toBeInTheDocument();
    expect(screen.getByText("00-ops-403-trace")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Run Backup Now/i }),
    ).toBeDisabled();
  });

  it("renders 4 DR cards, triggers manual backup, and opens dead-letter replay modal", async () => {
    server.use(
      http.get("/api/v1/ops/health-summary", () =>
        HttpResponse.json({
          databaseStatus: "Healthy",
          redisStatus: "Healthy",
          outboxDeadLetterCount: 1,
          lastBackupAtUtc: "2026-12-24T02:00:00Z",
          lastRestoreDrillStatus: "Passed",
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithRouterAndQuery(<OpsBackupsView readOnly={false} />);

    expect(await screen.findByText("SQL: Healthy")).toBeInTheDocument();
    expect(screen.getByText("Redis: Healthy")).toBeInTheDocument();
    expect(screen.getByText("Drill: Passed")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Run Backup Now/i }));
    expect(
      await screen.findByText(/Manual backup.*queued to WORM vault/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Replay Dead-Letters/i }),
    );
    expect(
      await screen.findByText("Replay Dead-Letter Messages"),
    ).toBeInTheDocument();
  });
});

describe("Site Settings & Nav Builder (/admin/settings)", () => {
  it("renders 60-30-10 preview and reorders header navigation links", async () => {
    server.use(
      http.get("/api/v1/settings/site", () =>
        HttpResponse.json({
          siteTitle: "Inky Pinky Tech",
          tagline: "Clean Slice engineering journal.",
          canonicalBaseUrl: "https://inkypinky.tech",
          enableNewsletter: true,
          enableDiscoveryLlmsTxt: true,
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithRouterAndQuery(<SiteSettingsView readOnly={false} />);

    expect(await screen.findByText("Live 60-30-10 Preview")).toBeInTheDocument();
    expect(screen.getByText("60% Canvas")).toBeInTheDocument();
    expect(screen.getByText("30% Navy")).toBeInTheDocument();
    expect(screen.getByText("10% Amber")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Navigation Menus" }));
    expect(await screen.findByText("Header Navigation")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Move Series up" }));
  });
});

describe("Audit Logs Explorer (/admin/ops/audit-logs)", () => {
  it("renders copyable Trace ID and Deep Navy JSON diff with redacted secrets", async () => {
    server.use(
      http.get("/api/v1/ops/audit-logs", () =>
        HttpResponse.json({
          items: [
            {
              id: "aud-1",
              actorEmail: "admin@inkypinky.tech",
              action: "ApiKeyCreated",
              resourceType: "RBAC.ApiKey",
              resourceId: "key-99",
              status: "Success",
              traceId: "00-audit-trace-abc123",
              occurredAtUtc: "2026-12-24T12:00:00Z",
            },
          ],
          nextCursor: "cursor-next",
        }),
      ),
    );

    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);

    const { container } = renderWithRouterAndQuery(<AuditLogsView />);

    expect(await screen.findByText("00-audit-trace-abc123")).toBeInTheDocument();
    expect(
      screen.getAllByText(/"\[REDACTED\]"/).length,
    ).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("button", { name: "Copy Trace ID" }));
    expect(writeText).toHaveBeenCalledWith("00-audit-trace-abc123");

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });
});
