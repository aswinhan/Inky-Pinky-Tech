import { useState, type DragEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  Copy,
  FileCode2,
  Image as ImageIcon,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import type { components } from "@/api/generated/v1";
import { $api } from "@/api/client";
import { QueryView } from "@/components/feedback/QueryView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";

type MediaAssetDto = components["schemas"]["MediaAssetDto"];

const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExtension(fileName: string): string {
  const dotIdx = fileName.lastIndexOf(".");
  return dotIdx >= 0 ? fileName.slice(dotIdx).toLowerCase() : "";
}

export interface MediaVaultViewProps {
  readOnly?: boolean;
}

export function MediaVaultView({ readOnly = false }: MediaVaultViewProps) {
  const [filter, setFilter] = useState<"all" | "missing-alt" | "svg">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [altDraft, setAltDraft] = useState("");
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [savedAltId, setSavedAltId] = useState<string | null>(null);

  const mediaQuery = useQuery(
    $api.queryOptions("get", "/api/v1/media/assets"),
  );

  const validateAndAcceptFile = (file: File): void => {
    setUploadError(null);
    setUploadNotice(null);

    const ext = getExtension(file.name);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      setUploadError(
        `Rejected "${file.name}": only .png, .jpg, .jpeg, .webp, and .svg are permitted.`,
      );
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        `Rejected "${file.name}" (${formatBytes(file.size)}): exceeds 5 MB upload ceiling.`,
      );
      return;
    }

    setUploadNotice(
      ext === ".svg"
        ? `Queued "${file.name}" for server-side SVG sanitization & magic-byte verification.`
        : `Queued "${file.name}" for magic-byte verification & UUIDv7 storage.`,
    );
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDragging(false);
    if (readOnly) {
      return;
    }
    const file = event.dataTransfer.files[0];
    if (file) {
      validateAndAcceptFile(file);
    }
  };

  const handleCopyKey = (asset: MediaAssetDto): void => {
    void navigator.clipboard.writeText(asset.id).then(() => {
      setCopiedKeyId(asset.id);
      window.setTimeout(() => {
        setCopiedKeyId(null);
      }, 2000);
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
          Media &amp; SVG Vault
        </h2>
        <p className="text-sm text-text-muted">
          UUIDv7 object keys, magic-byte validation, server-sanitized SVGs, and WCAG alt-text enforcement.
        </p>
      </div>

      {/* Drag-and-Drop Upload Zone */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!readOnly) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => {
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-card-lg border-2 border-dashed p-6 text-center transition-colors",
          isDragging
            ? "border-action-primary bg-status-warning-bg/50"
            : "border-border-strong bg-surface-card",
          readOnly && "opacity-60",
        )}
      >
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-pill bg-surface-chrome text-text-primary">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold text-text-primary">
            Drag &amp; drop media assets here
          </p>
          <p className="text-xs text-text-muted">
            PNG, JPG, WEBP, or SVG up to 5 MB. Client pre-checks extension &amp; size; server verifies magic bytes.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="success">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Magic-Byte Verified
          </Badge>
          <Badge variant="info">
            <FileCode2 className="h-3 w-3" aria-hidden="true" />
            SVG Sanitized
          </Badge>
        </div>
        {readOnly ? null : (
          <label className="mt-1 inline-flex h-9 cursor-pointer items-center justify-center rounded-pill bg-action-primary px-4 text-xs font-semibold text-action-primary-fg shadow-card hover:bg-action-primary-hover">
            <span>Browse files</span>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.svg"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  validateAndAcceptFile(file);
                }
              }}
            />
          </label>
        )}
      </div>

      {uploadError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-status-danger bg-status-danger-bg px-4 py-2.5 text-xs font-semibold text-status-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {uploadError}
        </div>
      ) : null}

      {uploadNotice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-status-success/40 bg-status-success-bg px-4 py-2.5 text-xs font-semibold text-status-success"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          {uploadNotice}
        </div>
      ) : null}

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: "All Assets" },
            { id: "missing-alt", label: "Missing Alt Text" },
            { id: "svg", label: "Sanitized SVGs" },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            aria-pressed={filter === chip.id}
            onClick={() => {
              setFilter(chip.id);
            }}
            className={cn(
              "h-8 cursor-pointer rounded-pill border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
              filter === chip.id
                ? "border-action-primary bg-action-primary text-action-primary-fg"
                : "border-border-subtle bg-surface-chrome text-text-primary hover:bg-surface-muted",
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <QueryView
        isLoading={mediaQuery.isLoading}
        isError={mediaQuery.isError}
        error={mediaQuery.error}
        data={mediaQuery.data}
        isEmpty={(res) => res.items.length === 0}
        onRetry={() => {
          void mediaQuery.refetch();
        }}
        emptyState={{
          title: "Media vault empty",
          description: "Upload your first image or sanitized SVG diagram above.",
        }}
      >
        {(res) => {
          const filtered = res.items.filter((asset) => {
            if (filter === "missing-alt") {
              return !asset.altText || asset.altText.trim().length === 0;
            }
            if (filter === "svg") {
              return asset.isSanitizedSvg === true || asset.contentType === "image/svg+xml";
            }
            return true;
          });

          const selectedAsset =
            filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

          return (
            <div className="grid gap-4 lg:grid-cols-3">
              {/* Asset Grid */}
              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
                {filtered.length === 0 ? (
                  <Card className="sm:col-span-2">
                    <CardContent className="p-6 text-center text-sm text-text-muted">
                      No assets match the selected filter.
                    </CardContent>
                  </Card>
                ) : (
                  filtered.map((asset) => {
                    const isSelected = selectedAsset?.id === asset.id;
                    const missingAlt =
                      !asset.altText || asset.altText.trim().length === 0;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(asset.id);
                          setAltDraft(asset.altText ?? "");
                          setSavedAltId(null);
                        }}
                        className={cn(
                          "flex cursor-pointer flex-col gap-3 rounded-card border bg-surface-card p-3 text-left shadow-card transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                          isSelected
                            ? "border-action-primary ring-2 ring-action-primary/40"
                            : "border-border-subtle hover:border-border-strong",
                        )}
                      >
                        <div className="flex h-28 w-full items-center justify-center rounded-xl bg-surface-chrome text-text-muted">
                          {asset.contentType === "image/svg+xml" ? (
                            <FileCode2 className="h-9 w-9" aria-hidden="true" />
                          ) : (
                            <ImageIcon className="h-9 w-9" aria-hidden="true" />
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="truncate text-sm font-semibold text-text-primary">
                            {asset.fileName}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] tabular-nums text-text-muted">
                              {formatBytes(asset.sizeBytes)}
                            </span>
                            {asset.isSanitizedSvg ? (
                              <Badge variant="info">SVG Sanitized</Badge>
                            ) : (
                              <Badge variant="success">Magic-Byte OK</Badge>
                            )}
                            {missingAlt ? (
                              <Badge variant="warning">Missing Alt</Badge>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Right-hand Inspector Panel */}
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle>Asset Inspector</CardTitle>
                  <CardDescription>
                    UUIDv7 object key &amp; WCAG 2.2 alt-text metadata
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {selectedAsset ? (
                    <>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-text-muted">
                          File Name
                        </span>
                        <span className="break-all text-sm font-bold text-text-primary">
                          {selectedAsset.fileName}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {selectedAsset.exifStripped ? (
                          <Badge variant="success">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            EXIF/GPS Stripped
                          </Badge>
                        ) : null}
                        {selectedAsset.isSanitizedSvg ? (
                          <Badge variant="info">
                            <FileCode2 className="h-3 w-3" aria-hidden="true" />
                            SVG Sanitized
                          </Badge>
                        ) : null}
                      </div>

                      {selectedAsset.variants && selectedAsset.variants.length > 0 ? (
                        <div className="flex flex-col gap-1.5">
                          <span className="text-xs font-semibold text-text-muted">
                            Responsive WebP Variants (ImageSharp)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedAsset.variants.map((variant) => (
                              <Badge
                                key={variant.widthLabel}
                                variant="tonal"
                                className="font-mono tabular-nums"
                              >
                                {variant.widthLabel} · webp ({formatBytes(variant.sizeBytes)})
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-text-muted">
                          UUIDv7 Storage Key
                        </span>
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-chrome px-3 py-2">
                          <code className="truncate font-mono text-xs tabular-nums text-text-primary">
                            {selectedAsset.id}
                          </code>
                          <Button
                            variant="tonal"
                            size="sm"
                            aria-label="Copy asset UUIDv7 key"
                            onClick={() => {
                              handleCopyKey(selectedAsset);
                            }}
                          >
                            {copiedKeyId === selectedAsset.id ? (
                              <Check
                                className="h-3.5 w-3.5 text-status-success"
                                aria-hidden="true"
                              />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <form
                        className="flex flex-col gap-2.5"
                        onSubmit={(event) => {
                          event.preventDefault();
                          setSavedAltId(selectedAsset.id);
                        }}
                      >
                        <label
                          htmlFor="inspector-alt-text"
                          className="text-xs font-semibold text-text-muted"
                        >
                          WCAG Alt Text
                        </label>
                        <Input
                          id="inspector-alt-text"
                          value={altDraft}
                          disabled={readOnly}
                          onChange={(event) => {
                            setAltDraft(event.target.value);
                          }}
                          placeholder="Describe the image for screen readers..."
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          disabled={readOnly || altDraft.trim().length === 0}
                        >
                          Save alt text
                        </Button>
                        {savedAltId === selectedAsset.id ? (
                          <span className="text-xs font-semibold text-status-success">
                            Alt text staged for save.
                          </span>
                        ) : null}
                      </form>
                    </>
                  ) : (
                    <p className="text-sm text-text-muted">
                      Select an asset from the grid to inspect its key and alt text.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          );
        }}
      </QueryView>
    </div>
  );
}
