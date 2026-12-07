/**
 * Helpers for the async job envelope returned by `GET /api/v1/jobs/{id}`:
 *
 *   { job_id, status, result: { status_code, content, ... }, error,
 *     next_action, cost_usd }
 *
 * There is no top-level `status_code`; completion is keyed on `status`.
 */

type Obj = Record<string, unknown>;

export const TERMINAL_FAILURE_STATUSES = [
  "failed",
  "rejected",
  "cancelled",
  "canceled",
  "expired",
] as const;

export type JobPoll =
  | { state: "pending" }
  | { state: "succeeded"; result: Obj }
  | { state: "failed"; failure: JobFailure };

export interface JobFailure {
  status: string;
  message: string;
  nextAction?: string;
  charged?: unknown;
  description: string;
}

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Render any API value as readable text (never "[object Object]"). */
export function toText(v: unknown): string | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  if (typeof v === "string") return v;
  if (isObj(v)) {
    const m = v.message ?? v.detail;
    if (typeof m === "string" && m) return m;
  }
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export function classifyJobPoll(body: unknown): JobPoll {
  if (!isObj(body)) return { state: "pending" };
  const status =
    typeof body.status === "string" ? body.status.toLowerCase() : undefined;

  if (status === "succeeded" || status === "completed") {
    return {
      state: "succeeded",
      result: isObj(body.result) ? { ...body.result } : {},
    };
  }

  if (status && (TERMINAL_FAILURE_STATUSES as readonly string[]).includes(status)) {
    const err = body.error;
    const message =
      toText(err) ?? `Scrape job ${status} without an error message`;
    const nextAction = toText(body.next_action);
    const charged =
      (isObj(err) ? err.charged : undefined) ??
      body.charged ??
      (typeof body.cost_usd === "number" ? body.cost_usd > 0 : undefined);
    const parts = [message];
    if (nextAction) parts.push(`Next step: ${nextAction}`);
    if (charged !== undefined) {
      parts.push(`Charged: ${typeof charged === "boolean" ? (charged ? "yes" : "no") : String(charged)}`);
    }
    return {
      state: "failed",
      failure: { status, message, nextAction, charged, description: parts.join(". ") },
    };
  }

  // Legacy/flat shape: a bare scrape response with its own status_code.
  if (status === undefined && body.status_code) {
    return { state: "succeeded", result: { ...body } };
  }

  return { state: "pending" };
}

/** Describe a 429 body: prints scope, limit and retry_after_seconds. */
export function describeRateLimit(body: unknown, retryAfterHeader?: unknown): string {
  const src: Obj = isObj(body) ? body : {};
  const d: Obj = isObj(src.detail) ? src.detail : src;
  const parts: string[] = [];
  const msg = toText(isObj(src.detail) ? d.message : src.detail) ?? toText(src.message);
  if (msg) parts.push(msg);
  if (d.scope !== undefined) parts.push(`scope: ${toText(d.scope)}`);
  if (d.limit !== undefined) parts.push(`limit: ${toText(d.limit)}`);
  const retry = d.retry_after_seconds ?? src.retry_after_seconds ?? retryAfterHeader;
  if (retry !== undefined && retry !== null) parts.push(`retry_after_seconds: ${String(retry)}`);
  return parts.length ? parts.join(", ") : "Rate limit exceeded";
}

/** Seconds to wait from a Retry-After header or body field, if any. */
export function retryAfterSeconds(
  headers: unknown,
  body: unknown,
): number | undefined {
  let raw: unknown;
  if (isObj(headers)) {
    for (const k of Object.keys(headers)) {
      if (k.toLowerCase() === "retry-after") raw = headers[k];
    }
  }
  if (raw === undefined && isObj(body)) {
    const d = isObj(body.detail) ? body.detail : body;
    raw = d.retry_after_seconds;
  }
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 60) : undefined;
}
