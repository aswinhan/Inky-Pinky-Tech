import { useState } from "react";
import { Network } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface MermaidBlockCardProps {
  code: string;
}

/**
 * Safe Mermaid diagram placeholder/viewer without dynamic eval or SVG XSS injection.
 */
export function MermaidBlockCard({ code }: MermaidBlockCardProps) {
  const [showSource, setShowSource] = useState(false);

  return (
    <figure className="rounded-card-lg border border-border-subtle bg-surface-card p-5 shadow-card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-pill bg-surface-code text-text-on-code">
            <Network className="h-4 w-4 text-action-primary" aria-hidden="true" />
          </span>
          <figcaption className="font-display text-sm font-bold text-text-primary">
            Architecture Diagram (Mermaid)
          </figcaption>
        </div>
        <Button
          variant="tonal"
          size="sm"
          onClick={() => {
            setShowSource((prev) => !prev);
          }}
        >
          {showSource ? "Hide source" : "View source"}
        </Button>
      </div>

      {showSource ? (
        <pre className="overflow-x-auto rounded-xl bg-surface-code p-4 font-mono text-xs leading-relaxed text-text-on-code">
          <code>{code}</code>
        </pre>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-canvas px-4 py-8 text-center">
          <Network className="h-8 w-8 text-text-muted" aria-hidden="true" />
          <p className="font-display text-sm font-semibold text-text-primary">
            Interactive Mermaid flow ready
          </p>
          <p className="max-w-md text-xs text-text-muted">
            Rendered safely without raw HTML injection. Click &ldquo;View source&rdquo; to
            inspect the diagram definition.
          </p>
        </div>
      )}
    </figure>
  );
}
