import DOMPurify from "dompurify";
import { cn } from "@/lib/cn";

export interface SafeHtmlProps {
  html: string;
  className?: string;
}

/**
 * Audited DOMPurify sink — the ONLY file permitted to use dangerouslySetInnerHTML
 * (enforced by ESLint AST rule in eslint.config.js).
 */
export function SafeHtml({ html, className }: SafeHtmlProps) {
  const sanitized = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "style"],
  });

  return (
    <div
      className={cn(className)}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}
