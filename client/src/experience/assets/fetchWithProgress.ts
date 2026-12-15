// Byte transfer with truthful progress, cancellation and bounded retry (Phase 02.5).
//
// Progress rules (ASSET-PRIORITY-QUEUE-AND-REAL-PROGRESS.md):
//   - `total` is known only when the response declares Content-Length AND no content coding is
//     applied. With gzip/br the header counts compressed bytes while the body stream yields
//     decoded bytes; mixing them would report a false percentage, so `total` is null (indeterminate)
//     and `loaded` counts the decoded bytes actually received.
//   - Nothing is estimated. A retry restarts the count from zero and reports its attempt number.

import { AssetLoadError } from "./contracts";

export interface TransferProgress {
  loaded: number;
  total: number | null;
  attempt: number;
}

export interface FetchBytesOptions {
  signal: AbortSignal;
  onProgress?: (progress: TransferProgress) => void;
  /** Additional attempts after a retryable failure (network error, HTTP 408/429/5xx). */
  retries?: number;
  retryDelayMs?: number;
  assetId?: string;
}

export interface FetchedBytes {
  buffer: ArrayBuffer;
  url: string;
  total: number | null;
  attempts: number;
  contentEncoding: string | null;
}

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

const cancelled = (url: string, assetId?: string) => new AssetLoadError("cancelled", `Transfer of ${url} was cancelled`, { url, assetId });

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export async function fetchBytes(url: string, options: FetchBytesOptions): Promise<FetchedBytes> {
  const { signal, onProgress, assetId } = options;
  const retries = Math.max(0, options.retries ?? 2);
  let attempt = 0;
  for (;;) {
    attempt += 1;
    try {
      return await fetchOnce(url, signal, attempt, onProgress, assetId);
    } catch (error) {
      if (isAbort(error) || signal.aborted) throw cancelled(url, assetId);
      const loadError =
        error instanceof AssetLoadError ? error : new AssetLoadError("network", `Network error for ${url}: ${String(error)}`, { url, assetId, retryable: true });
      if (!loadError.detail.retryable || attempt > retries) throw loadError;
      try {
        await wait((options.retryDelayMs ?? 250) * 2 ** (attempt - 1), signal);
      } catch {
        throw cancelled(url, assetId);
      }
    }
  }
}

async function fetchOnce(
  url: string,
  signal: AbortSignal,
  attempt: number,
  onProgress: FetchBytesOptions["onProgress"],
  assetId: string | undefined,
): Promise<FetchedBytes> {
  const response = await fetch(url, { signal, credentials: "same-origin" });
  if (!response.ok) {
    const status = response.status;
    throw new AssetLoadError("http", `HTTP ${status} for ${url}`, { url, assetId, status, retryable: status === 408 || status === 429 || status >= 500 });
  }
  const encoding = response.headers.get("content-encoding");
  const declared = Number(response.headers.get("content-length"));
  const total = (!encoding || encoding === "identity") && Number.isFinite(declared) && declared > 0 ? declared : null;
  onProgress?.({ loaded: 0, total, attempt });
  if (!response.body) {
    const buffer = await response.arrayBuffer();
    onProgress?.({ loaded: buffer.byteLength, total, attempt });
    return { buffer, url: response.url || url, total, attempts: attempt, contentEncoding: encoding };
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress?.({ loaded, total, attempt });
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { buffer: bytes.buffer, url: response.url || url, total, attempts: attempt, contentEncoding: encoding };
}
