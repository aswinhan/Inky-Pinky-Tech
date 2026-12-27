import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Palette,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { $api } from "@/api/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface MenuItem {
  id: string;
  label: string;
  href: string;
}

const INITIAL_HEADER_MENU: readonly MenuItem[] = [
  { id: "hdr-1", label: "Articles", href: "/" },
  { id: "hdr-2", label: "Series", href: "/series" },
  { id: "hdr-3", label: "Projects", href: "/projects" },
  { id: "hdr-4", label: "About", href: "/about" },
];

const INITIAL_FOOTER_MENU: readonly MenuItem[] = [
  { id: "ftr-1", label: "Uses", href: "/uses" },
  { id: "ftr-2", label: "Contact", href: "/contact" },
  { id: "ftr-3", label: "RSS Feed", href: "/rss.xml" },
  { id: "ftr-4", label: "llms.txt", href: "/llms.txt" },
];

function moveItem(
  items: readonly MenuItem[],
  index: number,
  direction: -1 | 1,
): readonly MenuItem[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) {
    return items;
  }
  const copy = [...items];
  const current = copy[index];
  const swapped = copy[target];
  if (!current || !swapped) {
    return items;
  }
  copy[index] = swapped;
  copy[target] = current;
  return copy;
}

export interface SiteSettingsViewProps {
  readOnly?: boolean;
}

export function SiteSettingsView({ readOnly = false }: SiteSettingsViewProps) {
  const settingsQuery = useQuery(
    $api.queryOptions("get", "/api/v1/settings/site"),
  );

  const [siteTitleOverride, setSiteTitleOverride] = useState<string | null>(
    null,
  );
  const [taglineOverride, setTaglineOverride] = useState<string | null>(null);
  const [canonicalOverride, setCanonicalOverride] = useState<string | null>(
    null,
  );
  const [newsletterOverride, setNewsletterOverride] = useState<boolean | null>(
    null,
  );
  const [llmsTxtOverride, setLlmsTxtOverride] = useState<boolean | null>(null);

  const [authorName, setAuthorName] = useState("Aswin Rajan");
  const [authorBio, setAuthorBio] = useState(
    "Principal Engineer building Clean Slice .NET 10 systems, Duende BFF security, and interactive learning experiences.",
  );
  const [senderName, setSenderName] = useState("Inky Pinky Tech");
  const [doubleOptInEnabled, setDoubleOptInEnabled] = useState(true);

  const [headerMenu, setHeaderMenu] =
    useState<readonly MenuItem[]>(INITIAL_HEADER_MENU);
  const [footerMenu, setFooterMenu] =
    useState<readonly MenuItem[]>(INITIAL_FOOTER_MENU);
  const [newLabel, setNewLabel] = useState("");
  const [newHref, setNewHref] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const serverSettings = settingsQuery.data;
  const siteTitle =
    siteTitleOverride ?? serverSettings?.siteTitle ?? "Inky Pinky Tech";
  const tagline =
    taglineOverride ??
    serverSettings?.tagline ??
    "Playful, rigorous engineering deep dives on .NET 10, React 19, and SQL Server 2025.";
  const canonicalBaseUrl =
    canonicalOverride ??
    serverSettings?.canonicalBaseUrl ??
    "https://inkypinky.tech";
  const enableNewsletter =
    newsletterOverride ?? serverSettings?.enableNewsletter ?? true;
  const enableDiscoveryLlmsTxt =
    llmsTxtOverride ?? serverSettings?.enableDiscoveryLlmsTxt ?? true;

  const handleAddHeaderLink = (): void => {
    const label = newLabel.trim();
    const href = newHref.trim();
    if (!label || !href) {
      return;
    }
    setHeaderMenu((prev) => [
      ...prev,
      { id: `hdr-${String(Date.now())}`, label, href },
    ]);
    setNewLabel("");
    setNewHref("");
  };

  const handleSave = (): void => {
    setSavedNotice("Site settings saved.");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
            Site Settings &amp; Navigation Builder
          </h2>
          <p className="text-sm text-text-muted">
            Configure brand identity, reorderable navigation menus, double opt-in email, and live 60-30-10 preview.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          disabled={readOnly}
          onClick={handleSave}
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Save Settings
        </Button>
      </div>

      {savedNotice ? (
        <div
          role="status"
          className="rounded-card border border-status-success/40 bg-status-success-bg px-4 py-2 text-xs font-semibold text-status-success"
        >
          {savedNotice}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        {/* Main tabbed editor */}
        <Tabs defaultValue="general">
          <TabsList aria-label="Site settings sections">
            <TabsTab value="general">General &amp; Brand</TabsTab>
            <TabsTab value="navigation">Navigation Menus</TabsTab>
            <TabsTab value="author">Author &amp; Portfolio</TabsTab>
            <TabsTab value="email">Email &amp; Double Opt-In</TabsTab>
            <TabsTab value="security">Security &amp; RBAC</TabsTab>
          </TabsList>

          <TabsPanel value="general">
            <Card>
              <CardHeader>
                <CardTitle>General &amp; Brand</CardTitle>
                <CardDescription>
                  Synced with BFF server-side HTML-encoded SEO metadata.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-site-title"
                    className="text-sm font-semibold text-text-primary"
                  >
                    Site Title
                  </label>
                  <Input
                    id="settings-site-title"
                    value={siteTitle}
                    disabled={readOnly}
                    onChange={(event) => {
                      setSiteTitleOverride(event.target.value);
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-tagline"
                    className="text-sm font-semibold text-text-primary"
                  >
                    Tagline
                  </label>
                  <Textarea
                    id="settings-tagline"
                    value={tagline}
                    disabled={readOnly}
                    rows={2}
                    onChange={(event) => {
                      setTaglineOverride(event.target.value);
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-canonical-url"
                    className="text-sm font-semibold text-text-primary"
                  >
                    Canonical Base URL
                  </label>
                  <Input
                    id="settings-canonical-url"
                    value={canonicalBaseUrl}
                    disabled={readOnly}
                    onChange={(event) => {
                      setCanonicalOverride(event.target.value);
                    }}
                  />
                </div>

                <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">
                        Enable Newsletter Capture
                      </p>
                      <p className="text-xs text-text-muted">
                        Displays double opt-in subscription cards on public posts.
                      </p>
                    </div>
                    <Switch
                      aria-label="Enable Newsletter Capture"
                      checked={enableNewsletter}
                      disabled={readOnly}
                      onCheckedChange={(checked) => {
                        setNewsletterOverride(checked);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">
                        Expose /llms.txt Discovery
                      </p>
                      <p className="text-xs text-text-muted">
                        Publishes a curated Markdown index for AI coding assistants.
                      </p>
                    </div>
                    <Switch
                      aria-label="Expose /llms.txt Discovery"
                      checked={enableDiscoveryLlmsTxt}
                      disabled={readOnly}
                      onCheckedChange={(checked) => {
                        setLlmsTxtOverride(checked);
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsPanel>

          <TabsPanel value="navigation">
            <div className="flex flex-col gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Header Navigation</CardTitle>
                  <CardDescription>
                    Reorder top bar links shown across the public blog.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {headerMenu.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-chrome px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-semibold text-text-primary">
                          {item.label}
                        </span>
                        <code className="truncate font-mono text-xs text-text-muted">
                          {item.href}
                        </code>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={readOnly || idx === 0}
                          aria-label={`Move ${item.label} up`}
                          onClick={() => {
                            setHeaderMenu((prev) => moveItem(prev, idx, -1));
                          }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={readOnly || idx === headerMenu.length - 1}
                          aria-label={`Move ${item.label} down`}
                          onClick={() => {
                            setHeaderMenu((prev) => moveItem(prev, idx, 1));
                          }}
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={readOnly}
                          aria-label={`Remove ${item.label}`}
                          onClick={() => {
                            setHeaderMenu((prev) =>
                              prev.filter((m) => m.id !== item.id),
                            );
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {!readOnly ? (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <Input
                        placeholder="Label (e.g. Uses)"
                        value={newLabel}
                        onChange={(event) => {
                          setNewLabel(event.target.value);
                        }}
                        className="flex-1"
                      />
                      <Input
                        placeholder="Path (e.g. /uses)"
                        value={newHref}
                        onChange={(event) => {
                          setNewHref(event.target.value);
                        }}
                        className="flex-1"
                      />
                      <Button
                        size="sm"
                        variant="tonal"
                        onClick={handleAddHeaderLink}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Footer Links</CardTitle>
                  <CardDescription>
                    Secondary links rendered in the public site footer.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {footerMenu.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-chrome px-3 py-2"
                    >
                      <span className="text-sm font-semibold text-text-primary">
                        {item.label}{" "}
                        <code className="ml-1 font-mono text-xs text-text-muted">
                          {item.href}
                        </code>
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={readOnly || idx === 0}
                          aria-label={`Move footer ${item.label} up`}
                          onClick={() => {
                            setFooterMenu((prev) => moveItem(prev, idx, -1));
                          }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={readOnly || idx === footerMenu.length - 1}
                          aria-label={`Move footer ${item.label} down`}
                          onClick={() => {
                            setFooterMenu((prev) => moveItem(prev, idx, 1));
                          }}
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsPanel>

          <TabsPanel value="author">
            <Card>
              <CardHeader>
                <CardTitle>Author &amp; Portfolio</CardTitle>
                <CardDescription>
                  Displayed on the /about page and article footer author cards.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-author-name"
                    className="text-sm font-semibold text-text-primary"
                  >
                    Author Name
                  </label>
                  <Input
                    id="settings-author-name"
                    value={authorName}
                    disabled={readOnly}
                    onChange={(event) => {
                      setAuthorName(event.target.value);
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-author-bio"
                    className="text-sm font-semibold text-text-primary"
                  >
                    Short Bio
                  </label>
                  <Textarea
                    id="settings-author-bio"
                    value={authorBio}
                    disabled={readOnly}
                    rows={3}
                    onChange={(event) => {
                      setAuthorBio(event.target.value);
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsPanel>

          <TabsPanel value="email">
            <Card>
              <CardHeader>
                <CardTitle>Email &amp; Double Opt-In</CardTitle>
                <CardDescription>
                  Sender identity and GDPR-friendly confirmation enforcement.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-sender-name"
                    className="text-sm font-semibold text-text-primary"
                  >
                    Sender Display Name
                  </label>
                  <Input
                    id="settings-sender-name"
                    value={senderName}
                    disabled={readOnly}
                    onChange={(event) => {
                      setSenderName(event.target.value);
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      Require Double Opt-In Confirmation
                    </p>
                    <p className="text-xs text-text-muted">
                      Subscribers stay Pending until clicking their signed email link.
                    </p>
                  </div>
                  <Switch
                    aria-label="Require Double Opt-In Confirmation"
                    checked={doubleOptInEnabled}
                    disabled={readOnly}
                    onCheckedChange={setDoubleOptInEnabled}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsPanel>

          <TabsPanel value="security">
            <Card>
              <CardHeader>
                <CardTitle>Security &amp; RBAC</CardTitle>
                <CardDescription>
                  Manage roles, team invites, and HMAC-SHA256 scoped API keys.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-start gap-4">
                <p className="text-sm text-text-muted">
                  Access control and API key lifecycle management live on the dedicated TenantAdmin-gated console.
                </p>
                <Link
                  to="/admin/settings/rbac"
                  className="inline-flex h-10 items-center gap-2 rounded-pill bg-action-primary px-5 text-sm font-bold text-action-primary-fg hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  Open RBAC &amp; API Keys
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          </TabsPanel>
        </Tabs>

        {/* Live DESIGN.md 60-30-10 + Author Card Preview Panel */}
        <Card className="h-fit">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-text-muted" aria-hidden="true" />
              <CardTitle className="text-base">
                Live 60-30-10 Preview
              </CardTitle>
            </div>
            <CardDescription>
              Locked DESIGN.md semantic palette &amp; Author Card preview.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
              <div className="rounded-xl border border-border-subtle bg-surface-canvas p-3 text-text-primary">
                60% Canvas
              </div>
              <div className="rounded-xl bg-surface-code p-3 text-surface-canvas">
                30% Navy
              </div>
              <div className="rounded-xl bg-action-primary p-3 text-action-primary-fg">
                10% Amber
              </div>
            </div>

            <div className="rounded-card border border-border-subtle bg-surface-canvas p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-extrabold text-text-primary">
                  {siteTitle}
                </span>
                <Badge variant="success">Live</Badge>
              </div>
              <p className="mt-1 text-xs text-text-muted">{tagline}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {headerMenu.slice(0, 4).map((item) => (
                  <span
                    key={item.id}
                    className="rounded-pill border border-border-subtle bg-surface-chrome px-2 py-0.5 text-[11px] font-semibold text-text-primary"
                  >
                    {item.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-card border border-border-subtle bg-surface-card p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Author Card
              </span>
              <p className="mt-1 font-display text-base font-bold text-text-primary">
                {authorName}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-text-muted">
                {authorBio}
              </p>
              <div className="mt-3 inline-flex rounded-pill bg-action-primary px-3 py-1 text-xs font-bold text-action-primary-fg">
                Read Articles
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
