import { useEffect, useState, type KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  CircleHelp,
  Compass,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { $api } from "@/api/client";
import { useAppShellStore } from "@/stores/app-shell.store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/cn";

type CommandGroup = "Articles" | "Interactive Quizzes" | "Quick Actions";

interface CommandItem {
  id: string;
  group: CommandGroup;
  title: string;
  subtitle: string;
  onSelect: () => void;
}

const STATIC_QUIZZES = [
  {
    id: "quiz-ef-core",
    title: "EF Core 10 Named Query Filters",
    subtitle: "Keep TenantIsolation active when opting out of SoftDelete",
    slug: "clean-slice-ef-core-10",
  },
  {
    id: "quiz-bff",
    title: "Duende BFF Anti-Forgery Quiz",
    subtitle: "Why X-CSRF: 1 and __Host- cookies beat localStorage JWTs",
    slug: "duende-bff-zero-token",
  },
] as const;

/**
 * Page 5A — Global `Ctrl+K` Command Palette.
 * Wide fluid 672px (`size="md"`) Base UI dialog with ArrowUp/ArrowDown/Enter/Esc navigation
 * and grouped results (Articles, Interactive Quizzes, Quick Actions).
 */
export function CommandPaletteDialog() {
  const open = useAppShellStore((s) => s.commandPaletteOpen);
  const setOpen = useAppShellStore((s) => s.setCommandPaletteOpen);
  const theme = useAppShellStore((s) => s.theme);
  const toggleTheme = useAppShellStore((s) => s.toggleTheme);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!useAppShellStore.getState().commandPaletteOpen);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [setOpen]);

  const trimmedQuery = query.trim();
  const searchQuery = useQuery({
    ...$api.queryOptions("get", "/api/v1/discovery/search", {
      params: {
        query: {
          q: trimmedQuery,
          limit: 6,
        },
      },
    }),
    enabled: open && trimmedQuery.length >= 2,
  });

  const closeAndNavigate = (target: () => void): void => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
    target();
  };

  const articleItems: CommandItem[] = (searchQuery.data ?? []).map((result) => ({
    id: `article-${result.id}`,
    group: "Articles",
    title: result.title,
    subtitle: result.snippet,
    onSelect: () => {
      closeAndNavigate(() => {
        if (result.kind === "Series") {
          void navigate({ to: "/series/$slug", params: { slug: result.slug } });
        } else {
          void navigate({ to: "/posts/$slug", params: { slug: result.slug } });
        }
      });
    },
  }));

  const normalizedQuery = trimmedQuery.toLowerCase();
  const quizItems: CommandItem[] = STATIC_QUIZZES.filter(
    (quiz) =>
      normalizedQuery.length === 0 ||
      quiz.title.toLowerCase().includes(normalizedQuery) ||
      quiz.subtitle.toLowerCase().includes(normalizedQuery),
  ).map((quiz) => ({
    id: quiz.id,
    group: "Interactive Quizzes",
    title: quiz.title,
    subtitle: quiz.subtitle,
    onSelect: () => {
      closeAndNavigate(() => {
        void navigate({ to: "/posts/$slug", params: { slug: quiz.slug } });
      });
    },
  }));

  const allQuickActions: CommandItem[] = [
    {
      id: "action-home",
      group: "Quick Actions",
      title: "Go to Home Feed",
      subtitle: "Browse latest interactive guides",
      onSelect: () => {
        closeAndNavigate(() => {
          void navigate({ to: "/" });
        });
      },
    },
    {
      id: "action-series",
      group: "Quick Actions",
      title: "Explore Series Tracks",
      subtitle: "Guided 5-part architecture roadmaps",
      onSelect: () => {
        closeAndNavigate(() => {
          void navigate({ to: "/series" });
        });
      },
    },
    {
      id: "action-contact",
      group: "Quick Actions",
      title: "Contact & Inquiry Form",
      subtitle: "Send a message directly",
      onSelect: () => {
        closeAndNavigate(() => {
          void navigate({ to: "/contact" });
        });
      },
    },
    {
      id: "action-theme",
      group: "Quick Actions",
      title: theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
      subtitle: "Toggle Linen / Midnight Navy theme",
      onSelect: () => {
        toggleTheme();
        setOpen(false);
      },
    },
  ];
  const quickActions = allQuickActions.filter(
    (action) =>
      normalizedQuery.length === 0 ||
      action.title.toLowerCase().includes(normalizedQuery) ||
      action.subtitle.toLowerCase().includes(normalizedQuery),
  );

  const flatItems: CommandItem[] = [...articleItems, ...quizItems, ...quickActions];
  const safeActiveIndex =
    flatItems.length === 0 ? 0 : Math.min(activeIndex, flatItems.length - 1);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const target = flatItems[safeActiveIndex];
      target?.onSelect();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };

  const groups: CommandGroup[] = [
    "Articles",
    "Interactive Quizzes",
    "Quick Actions",
  ];

  const getGroupIcon = (group: CommandGroup, itemId: string) => {
    if (itemId === "action-theme") {
      return theme === "dark" ? (
        <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
      );
    }
    if (group === "Articles") {
      return <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />;
    }
    if (group === "Interactive Quizzes") {
      return <CircleHelp className="h-4 w-4 shrink-0" aria-hidden="true" />;
    }
    return <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />;
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setQuery("");
          setActiveIndex(0);
        }
      }}
    >
      <DialogContent size="md" showCloseButton={false} className="overflow-hidden">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <DialogDescription className="sr-only">
          Search articles, interactive quizzes, and quick navigation actions.
        </DialogDescription>

        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
          <input
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-listbox"
            aria-activedescendant={flatItems[safeActiveIndex]?.id}
            aria-label="Search articles, quizzes, and actions"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search articles, interactive quizzes, or actions..."
            className="w-full bg-transparent text-base text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <kbd className="hidden rounded-md border border-border-subtle bg-surface-chrome px-2 py-0.5 font-mono text-[11px] font-semibold text-text-muted sm:inline-block">
            ESC
          </kbd>
        </div>

        {/* Grouped Results */}
        <div
          id="command-palette-listbox"
          role="listbox"
          aria-label="Command palette results"
          className="max-h-[55dvh] overflow-y-auto p-3"
        >
          {searchQuery.isLoading ? (
            <p className="px-3 py-4 text-sm text-text-muted">Searching...</p>
          ) : null}

          {flatItems.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-text-muted">
              No matching articles, quizzes, or actions found.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {groups.map((group) => {
                const groupItems = flatItems.filter((item) => item.group === group);
                if (groupItems.length === 0) {
                  return null;
                }
                return (
                  <div key={group} className="flex flex-col gap-1">
                    <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      {group}
                    </p>
                    {groupItems.map((item) => {
                      const itemIndex = flatItems.findIndex(
                        (candidate) => candidate.id === item.id,
                      );
                      const isActive = itemIndex === safeActiveIndex;
                      return (
                        <button
                          key={item.id}
                          id={item.id}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => {
                            setActiveIndex(itemIndex);
                          }}
                          onClick={item.onSelect}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                            isActive
                              ? "bg-action-primary text-action-primary-fg shadow-card"
                              : "text-text-primary hover:bg-surface-chrome",
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {getGroupIcon(item.group, item.id)}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">
                                {item.title}
                              </p>
                              <p
                                className={cn(
                                  "truncate text-xs",
                                  isActive
                                    ? "text-action-primary-fg/80"
                                    : "text-text-muted",
                                )}
                              >
                                {item.subtitle}
                              </p>
                            </div>
                          </div>
                          <ArrowRight
                            className="h-4 w-4 shrink-0 opacity-70"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between border-t border-border-subtle bg-surface-chrome px-5 py-2.5 text-xs text-text-muted">
          <div className="flex items-center gap-3 font-mono">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Close</span>
          </div>
          <span className="font-mono">{flatItems.length} items</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
