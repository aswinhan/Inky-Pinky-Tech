import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { http, HttpResponse } from "msw";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  dialogPopupVariants,
} from "@/components/ui/dialog";
import { SafeHtml } from "@/components/feedback/SafeHtml";
import { QueryView } from "@/components/feedback/QueryView";
import {
  ApiProblemError,
  applyValidationErrorsToForm,
} from "@/lib/problem-details";
import { fetchBffSession, isTenantAdmin, RoleId } from "@/lib/auth";
import { useAppShellStore } from "@/stores/app-shell.store";
import { server } from "@/test/server";

describe("Design System Primitives", () => {
  it("renders Amber primary button with Deep Navy foreground token (never white)", async () => {
    const { container } = render(<Button variant="primary">Publish post</Button>);
    const btn = screen.getByRole("button", { name: "Publish post" });
    expect(btn.className).toContain("bg-action-primary");
    expect(btn.className).toContain("text-action-primary-fg");
    expect(btn.className).toContain("rounded-pill");
    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("renders accent badge with Navy-on-Amber semantic classes", () => {
    render(<Badge variant="accent">Interactive</Badge>);
    const badge = screen.getByText("Interactive");
    expect(badge.className).toContain("bg-action-primary");
    expect(badge.className).toContain("text-action-primary-fg");
  });

  it("uses explicit fluid width for default md Dialog (never bare max-w-2xl)", () => {
    const classes = dialogPopupVariants();
    expect(classes).toContain("w-[min(42rem,calc(100vw-2rem))]");
    expect(classes).not.toContain("max-w-2xl");
  });

  it("renders accessible Base UI Dialog with fluid width", async () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete post</DialogTitle>
            <DialogDescription>This action moves the post to the recycle bin.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Delete post")).toBeInTheDocument();
  });
});

describe("SafeHtml XSS Sanitizer", () => {
  it("strips script tags and inline event handlers", () => {
    const dirty =
      '<p>Hello <strong>world</strong></p><script>alert(1)</script><img src="x" onerror="alert(2)" />';
    const { container } = render(<SafeHtml html={dirty} />);
    expect(container.querySelector("script")).toBeNull();
    const img = container.querySelector("img");
    expect(img?.getAttribute("onerror")).toBeNull();
    expect(screen.getByText("world")).toBeInTheDocument();
  });
});

describe("QueryView 5-State Completeness Contract", () => {
  it("renders loading skeleton", () => {
    render(
      <QueryView isLoading isError={false} error={null} data={undefined}>
        {(items: string[]) => <div>{items.length}</div>}
      </QueryView>,
    );
    expect(screen.getByRole("status", { name: "Loading content" })).toBeInTheDocument();
  });

  it("renders RFC 9457 ProblemDetails error with copyable traceId and retry", async () => {
    const onRetry = vi.fn();
    const err = new ApiProblemError({
      title: "Conflict detected",
      status: 409,
      detail: "This post was updated in another tab.",
      traceId: "00-abc123def456-01",
      errorCode: "POST_CONCURRENCY_CONFLICT",
    });

    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    render(
      <QueryView isLoading={false} isError error={err} data={undefined} onRetry={onRetry}>
        {(items: string[]) => <div>{items.length}</div>}
      </QueryView>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Conflict detected")).toBeInTheDocument();
    expect(screen.getByText("00-abc123def456-01")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy trace ID" }));
    expect(writeText).toHaveBeenCalledWith("00-abc123def456-01");

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders RBAC Forbidden state for HTTP 403 ProblemDetails", () => {
    const err = new ApiProblemError({
      title: "Forbidden",
      status: 403,
      detail: "TenantAdmin role required.",
      traceId: "trace-403",
    });
    render(
      <QueryView isLoading={false} isError error={err} data={undefined}>
        {(items: string[]) => <div>{items.length}</div>}
      </QueryView>,
    );
    expect(screen.getByText("Access restricted")).toBeInTheDocument();
    expect(screen.getByText("TenantAdmin role required.")).toBeInTheDocument();
  });

  it("renders Empty state with single CTA", async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(
      <QueryView
        isLoading={false}
        isError={false}
        error={null}
        data={[] as string[]}
        emptyState={{
          title: "No posts yet",
          description: "Write your first interactive guide.",
          actionLabel: "Create post",
          onAction,
        }}
      >
        {(items) => <div>{items.length}</div>}
      </QueryView>,
    );
    expect(screen.getByText("No posts yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create post" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("renders Populated state when data is present", () => {
    render(
      <QueryView isLoading={false} isError={false} error={null} data={["alpha", "beta"]}>
        {(items) => (
          <ul>
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </QueryView>,
    );
    expect(screen.getByText("alpha")).toBeInTheDocument();
    expect(screen.getByText("beta")).toBeInTheDocument();
  });
});

describe("ProblemDetails Form Validation Adapter", () => {
  it("maps PascalCase server field errors to camelCase React Hook Form fields", () => {
    const setError = vi.fn();
    const err = new ApiProblemError({
      title: "Validation failed",
      status: 400,
      errors: {
        Slug: ["Slug must be lowercase kebab-case."],
        Title: ["Title is required."],
      },
    });

    const applied = applyValidationErrorsToForm(err, setError);
    expect(applied).toBe(2);
    expect(setError).toHaveBeenCalledWith("slug", {
      type: "server",
      message: "Slug must be lowercase kebab-case.",
    });
    expect(setError).toHaveBeenCalledWith("title", {
      type: "server",
      message: "Title is required.",
    });
  });
});

describe("BFF Session & AppShell Store", () => {
  it("parses TenantAdmin claims via MSW v2 handler", async () => {
    server.use(
      http.get("/bff/user", () =>
        HttpResponse.json([
          { type: "sub", value: "user-1" },
          { type: "name", value: "Aswin" },
          { type: "role", value: RoleId.TenantAdmin },
        ]),
      ),
    );

    const session = await fetchBffSession();
    expect(session.isAuthenticated).toBe(true);
    expect(session.name).toBe("Aswin");
    expect(isTenantAdmin(session)).toBe(true);
  });

  it("toggles sidebar collapse and theme in Zustand UI chrome store", () => {
    useAppShellStore.setState({ sidebarCollapsed: false, theme: "light" });
    useAppShellStore.getState().toggleSidebar();
    useAppShellStore.getState().toggleTheme();

    expect(useAppShellStore.getState().sidebarCollapsed).toBe(true);
    expect(useAppShellStore.getState().theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
