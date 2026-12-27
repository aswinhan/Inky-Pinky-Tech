import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  traceId?: string;
  errorCode?: string;
  errors?: Record<string, string[]>;
}

export class ApiProblemError extends Error {
  public readonly problem: ProblemDetails;
  public readonly status: number;
  public readonly traceId?: string;
  public readonly errorCode?: string;

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = "ApiProblemError";
    this.problem = problem;
    this.status = problem.status;
    this.traceId = problem.traceId;
    this.errorCode = problem.errorCode;
  }

  public get isForbidden(): boolean {
    return this.status === 403;
  }

  public get isUnauthorized(): boolean {
    return this.status === 401;
  }

  public get isConflict(): boolean {
    return this.status === 409;
  }

  public get isRateLimited(): boolean {
    return this.status === 429;
  }

  public get isValidation(): boolean {
    return this.status === 400 && Boolean(this.problem.errors);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseErrorsMap(raw: unknown): Record<string, string[]> | undefined {
  if (!isRecord(raw)) {
    return undefined;
  }
  const result: Record<string, string[]> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (Array.isArray(val)) {
      const messages = val.filter((item): item is string => typeof item === "string");
      if (messages.length > 0) {
        result[key] = messages;
      }
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export async function parseProblemError(response: Response): Promise<ApiProblemError> {
  const status = response.status;
  const fallbackTitle = response.statusText || `Request failed (${String(status)})`;
  const headerTraceId = response.headers.get("x-trace-id") ?? undefined;

  try {
    const body: unknown = await response.json();
    if (isRecord(body)) {
      const problem: ProblemDetails = {
        type: typeof body.type === "string" ? body.type : undefined,
        title: typeof body.title === "string" ? body.title : fallbackTitle,
        status: typeof body.status === "number" ? body.status : status,
        detail: typeof body.detail === "string" ? body.detail : undefined,
        instance: typeof body.instance === "string" ? body.instance : undefined,
        traceId: typeof body.traceId === "string" ? body.traceId : headerTraceId,
        errorCode: typeof body.errorCode === "string" ? body.errorCode : undefined,
        errors: parseErrorsMap(body.errors),
      };
      return new ApiProblemError(problem);
    }
  } catch {
    // Non-JSON response body — fall back to HTTP metadata
  }

  return new ApiProblemError({
    title: fallbackTitle,
    status,
    traceId: headerTraceId,
  });
}

function toCamelCase(fieldName: string): string {
  const trimmed = fieldName.replace(/^\$\./, "");
  if (trimmed.length === 0) {
    return trimmed;
  }
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

/**
 * Maps RFC 9457 validation problem errors directly onto React Hook Form fields.
 * Returns the number of field errors applied.
 */
export function applyValidationErrorsToForm<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
): number {
  if (!(error instanceof ApiProblemError) || !error.problem.errors) {
    return 0;
  }

  let applied = 0;
  for (const [rawField, messages] of Object.entries(error.problem.errors)) {
    const firstMessage = messages[0];
    if (!firstMessage) {
      continue;
    }
    const fieldName = toCamelCase(rawField) as Path<TFieldValues>;
    setError(fieldName, { type: "server", message: firstMessage });
    applied += 1;
  }
  return applied;
}
