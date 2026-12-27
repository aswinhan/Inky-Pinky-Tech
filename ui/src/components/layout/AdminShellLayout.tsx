import { type ComponentType, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  DatabaseBackup,
  FileText,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { isTenantAdmin, type SessionUser } from "@/lib/auth";
import { useAppShellStore } from "@/stores/app-shell.store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { cn } from "@/lib/cn";

export interface AdminNavItem {
  label: string;
  to: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  tenantAdminOnly?: boolean;
  exact?: boolean;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { label: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Posts & Pages", to: "/admin/posts", icon: FileText },
  { label: "Series & Tags", to: "/admin/taxonomy", icon: FolderTree },
  { label: "Media Vault", to: "/admin/media", icon: ImageIcon },
  { label: "Audience CRM", to: "/admin/audience", icon: Users },
  { label: "SEO & Redirects", to: "/admin/seo", icon: Globe },
  { label: "Site Settings", to: "/admin/settings", icon: Settings, exact: true },
  { label: "RBAC & Keys", to: "/admin/settings/rbac", icon: ShieldCheck },
  {
    label: "Ops & Backups",
    to: "/admin/ops/backups",
    icon: DatabaseBackup,
    tenantAdminOnly: true,
  },
  {
    label: "Audit Logs",
    to: "/admin/ops/audit-logs",
    icon: ShieldAlert,
    tenantAdminOnly: true,
  },
];

export interface AdminShellLayoutProps {
  children: ReactNode;
  session?: SessionUser;
  pageTitle?: string;
}

function AdminNavLinks({
  items,
  collapsed,
  onNavigate,
}: {
  items: readonly AdminNavItem[];
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            activeOptions={{ exact: item.exact === true }}
            activeProps={{
              className:
                "bg-action-primary text-action-primary-fg font-bold shadow-card",
            }}
            inactiveProps={{
              className:
                "text-text-primary hover:bg-surface-muted",
            }}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-pill px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
              collapsed && "justify-center px-0",
            )}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            {collapsed ? <span className="sr-only">{item.label}</span> : <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShellLayout({
  children,
  session,
  pageTitle = "Dashboard",
}: AdminShellLayoutProps) {
  const sidebarCollapsed = useAppShellStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppShellStore((s) => s.toggleSidebar);
  const mobileNavOpen = useAppShellStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useAppShellStore((s) => s.setMobileNavOpen);
  const theme = useAppShellStore((s) => s.theme);
  const toggleTheme = useAppShellStore((s) => s.toggleTheme);
  const setCommandPaletteOpen = useAppShellStore((s) => s.setCommandPaletteOpen);

  const canAccessOps = isTenantAdmin(session);
  const visibleNavItems = ADMIN_NAV_ITEMS.filter(
    (item) => !item.tenantAdminOnly || canAccessOps,
  );

  return (
    /* Sticky-safe wrapper: overflow-x-clip (NEVER overflow-hidden) */
    <div className="flex min-h-dvh w-full overflow-x-clip bg-surface-canvas text-text-primary">
      {/* Synced Sticky Left Navigation Rail (#EAE3D5 Light / #111C33 Dark) */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border-subtle bg-surface-chrome transition-[width] duration-200 lg:flex",
          sidebarCollapsed ? "w-20" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border-subtle px-4",
            sidebarCollapsed ? "justify-center px-2" : "justify-between",
          )}
        >
          <Link
            to="/admin"
            className="inline-flex items-center gap-2.5 font-display text-base font-extrabold tracking-tight text-text-primary"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg shadow-card">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            {sidebarCollapsed ? null : <span className="truncate">IPT Admin</span>}
          </Link>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <AdminNavLinks items={visibleNavItems} collapsed={sidebarCollapsed} />
        </div>

        <div className="shrink-0 border-t border-border-subtle p-3">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "flex h-10 w-full cursor-pointer items-center gap-2 rounded-pill px-3 text-sm font-semibold text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
              sidebarCollapsed && "justify-center px-0",
            )}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4.5 w-4.5" aria-hidden="true" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <Drawer open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DrawerContent side="left" title="IPT Admin">
          <AdminNavLinks
            items={visibleNavItems}
            collapsed={false}
            onNavigate={() => {
              setMobileNavOpen(false);
            }}
          />
          <div className="my-3 border-t border-border-subtle" />
          <Link
            to="/"
            onClick={() => {
              setMobileNavOpen(false);
            }}
            className="flex h-10 items-center rounded-pill px-3 text-sm font-semibold text-text-muted hover:bg-surface-muted hover:text-text-primary"
          >
            View Public Blog
          </Link>
        </DrawerContent>
      </Drawer>

      {/* Right Column: Synced Sticky Top App Bar + Fluid Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-surface-chrome px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => {
                setMobileNavOpen(true);
              }}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-pill border border-border-subtle bg-surface-card text-text-primary hover:bg-surface-muted lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="truncate font-display text-lg font-bold text-text-primary">
              {pageTitle}
            </h1>
            {canAccessOps ? (
              <Badge variant="accent" className="hidden sm:inline-flex">
                TenantAdmin
              </Badge>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCommandPaletteOpen(true);
              }}
              aria-label="Open command palette search"
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-pill border border-border-subtle bg-surface-card px-3 text-sm text-text-muted hover:border-border-strong hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <kbd className="hidden rounded-md border border-border-subtle bg-surface-chrome px-1.5 py-0.5 font-mono text-[11px] font-semibold text-text-muted sm:inline-block">
                Ctrl+K
              </kbd>
            </button>

            <Button
              variant="tonal"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <Moon className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </Button>

            <Link
              to="/"
              className="hidden h-10 items-center rounded-pill border border-border-subtle bg-surface-card px-4 text-sm font-semibold text-text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:inline-flex"
            >
              View Site
            </Link>
          </div>
        </header>

        <main className="@container min-w-0 flex-1 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
