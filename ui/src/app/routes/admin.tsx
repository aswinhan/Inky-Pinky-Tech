import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { AdminShellLayout } from "@/components/layout/AdminShellLayout";
import { Badge } from "@/components/ui/badge";
import {
  ADMIN_ACCESS_ROLES,
  canEditContent,
  hasAnyRole,
  sessionQueryOptions,
} from "@/lib/auth";

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.query(sessionQueryOptions());
    if (!session.isAuthenticated) {
      // TanStack Router control-flow redirect requires throwing Redirect object
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({
        to: "/auth/session-expired",
        search: { returnUrl: location.href },
      });
    }
    if (!hasAnyRole(session, ADMIN_ACCESS_ROLES)) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({
        to: "/auth/access-denied",
        search: {
          requiredRole: "TenantAdmin, ContentEditor, or Viewer",
        },
      });
    }
  },
  component: AdminLayoutRoute,
});

function AdminLayoutRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);

  return (
    <AdminShellLayout session={session} pageTitle="Inky Pinky Tech CMS">
      {readOnly ? (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-card border border-status-warning/50 bg-status-warning-bg px-4 py-2.5 text-sm text-text-primary"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Lock
              className="h-4 w-4 text-status-warning"
              aria-hidden="true"
            />
            Read-only mode: your <strong>Viewer</strong> role can inspect
            analytics and content, but mutations are disabled.
          </span>
          <Badge variant="warning">Viewer · Read-Only</Badge>
        </div>
      ) : null}
      <Outlet />
    </AdminShellLayout>
  );
}
