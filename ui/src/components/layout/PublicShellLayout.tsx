import { type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAppShellStore } from "@/stores/app-shell.store";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { cn } from "@/lib/cn";

export interface PublicShellLayoutProps {
  children: ReactNode;
  onOpenSubscribe?: () => void;
}

const PUBLIC_NAV_ITEMS = [
  { label: "Articles", to: "/" },
  { label: "Series", to: "/series" },
  { label: "Projects", to: "/projects" },
  { label: "About", to: "/about" },
] as const;

export function PublicShellLayout({
  children,
  onOpenSubscribe,
}: PublicShellLayoutProps) {
  const theme = useAppShellStore((s) => s.theme);
  const toggleTheme = useAppShellStore((s) => s.toggleTheme);
  const setCommandPaletteOpen = useAppShellStore((s) => s.setCommandPaletteOpen);
  const mobileNavOpen = useAppShellStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useAppShellStore((s) => s.setMobileNavOpen);

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip bg-surface-canvas text-text-primary">
      {/* Synced Sticky Top App Bar (#EAE3D5 Light / #111C33 Dark) */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-chrome/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => {
                setMobileNavOpen(true);
              }}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-pill border border-border-subtle bg-surface-card text-text-primary hover:bg-surface-muted md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-pill pr-2 font-display text-lg font-extrabold tracking-tight text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg shadow-card">
                <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="whitespace-nowrap">Inky Pinky Tech</span>
            </Link>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {PUBLIC_NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                activeProps={{
                  className: "bg-surface-card text-text-primary shadow-card",
                }}
                inactiveProps={{
                  className:
                    "text-text-muted hover:bg-surface-muted hover:text-text-primary",
                }}
                className={cn(
                  "rounded-pill px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCommandPaletteOpen(true);
              }}
              aria-label="Open command palette search"
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-pill border border-border-subtle bg-surface-card px-3 text-sm text-text-muted transition-colors hover:border-border-strong hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring lg:px-4"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Search...</span>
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

            {onOpenSubscribe ? (
              <Button
                variant="primary"
                size="md"
                onClick={onOpenSubscribe}
                className="hidden sm:inline-flex"
              >
                Subscribe
              </Button>
            ) : (
              <Link
                to="/contact"
                className="hidden h-10 items-center justify-center rounded-pill bg-action-primary px-5 text-sm font-semibold text-action-primary-fg shadow-card transition-colors hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:inline-flex"
              >
                Subscribe
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <Drawer open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DrawerContent side="left" title="Inky Pinky Tech">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {PUBLIC_NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  setMobileNavOpen(false);
                }}
                activeOptions={{ exact: item.to === "/" }}
                activeProps={{
                  className: "bg-action-primary text-action-primary-fg font-bold",
                }}
                inactiveProps={{
                  className: "text-text-primary hover:bg-surface-muted",
                }}
                className="flex h-11 items-center rounded-pill px-4 text-sm font-semibold transition-colors"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-border-subtle" />
            <Link
              to="/admin"
              onClick={() => {
                setMobileNavOpen(false);
              }}
              className="flex h-11 items-center rounded-pill px-4 text-sm font-semibold text-text-muted hover:bg-surface-muted hover:text-text-primary"
            >
              Admin CMS
            </Link>
          </nav>
        </DrawerContent>
      </Drawer>

      {/* Main Content */}
      <main className="@container mx-auto w-full max-w-7xl flex-1 px-4 py-8 lg:px-6 lg:py-10">
        {children}
      </main>

      {/* Deep Navy Footer */}
      <footer className="border-t border-border-subtle bg-surface-footer text-text-on-footer">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3 lg:px-6">
          <div className="flex flex-col gap-3">
            <div className="inline-flex items-center gap-2 font-display text-lg font-extrabold">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              Inky Pinky Tech
            </div>
            <p className="max-w-xs text-sm text-text-on-footer-muted">
              Interactive engineering guides, system architecture deep-dives, and
              hands-on developer experiments.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 text-sm">
            <h2 className="font-display text-sm font-bold tracking-wide text-text-on-footer">
              Explore
            </h2>
            <Link to="/" className="text-text-on-footer-muted hover:text-text-on-footer">
              Articles
            </Link>
            <Link
              to="/series"
              className="text-text-on-footer-muted hover:text-text-on-footer"
            >
              Series Tracks
            </Link>
            <Link
              to="/projects"
              className="text-text-on-footer-muted hover:text-text-on-footer"
            >
              Projects
            </Link>
            <Link
              to="/contact"
              className="text-text-on-footer-muted hover:text-text-on-footer"
            >
              Contact
            </Link>
          </div>

          <div className="flex flex-col gap-2.5 text-sm">
            <h2 className="font-display text-sm font-bold tracking-wide text-text-on-footer">
              Discovery &amp; Feeds
            </h2>
            <a
              href="/rss.xml"
              className="font-mono text-xs text-text-on-footer-muted hover:text-text-on-footer"
            >
              /rss.xml
            </a>
            <a
              href="/sitemap.xml"
              className="font-mono text-xs text-text-on-footer-muted hover:text-text-on-footer"
            >
              /sitemap.xml
            </a>
            <a
              href="/llms.txt"
              className="font-mono text-xs text-text-on-footer-muted hover:text-text-on-footer"
            >
              /llms.txt
            </a>
            <Link
              to="/admin"
              className="mt-1 inline-flex w-fit items-center rounded-pill border border-text-on-footer-muted/30 px-3 py-1 text-xs font-semibold text-text-on-footer hover:bg-action-primary hover:text-action-primary-fg"
            >
              Author CMS
            </Link>
          </div>
        </div>
        <div className="border-t border-text-on-footer-muted/15 py-4">
          <p className="mx-auto max-w-7xl px-4 text-xs text-text-on-footer-muted lg:px-6">
            &copy; {new Date().getFullYear()} Inky Pinky Tech. Built with .NET 10
            &amp; React 19.
          </p>
        </div>
      </footer>
    </div>
  );
}
