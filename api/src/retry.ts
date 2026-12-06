const transientCodes = new Set([
  "ETIMEOUT", "ESOCKET", "ECONNRESET", "ECONNREFUSED", "EHOSTUNREACH",
  "ENETUNREACH", "ETIMEDOUT", "ENOTFOUND", "ECONNCLOSED",
]);
const transientNumbers = new Set([40613, 40197, 40501, 10928, 10929, 10053, 10054, 10060]);

export function isTransientSqlError(error: unknown): boolean {
  const seen = new Set<unknown>();
  function visit(value: unknown): boolean {
    if (!value || typeof value !== "object" || seen.has(value)) return false;
    seen.add(value);
    const candidate = value as { code?: string; number?: number; originalError?: unknown; cause?: unknown; info?: unknown; precedingErrors?: unknown[] };
    return transientCodes.has(candidate.code || "") || transientNumbers.has(candidate.number || 0) ||
      visit(candidate.originalError) || visit(candidate.cause) || visit(candidate.info) ||
      (Array.isArray(candidate.precedingErrors) && candidate.precedingErrors.some(visit));
  }
  return visit(error);
}

export async function retrySql<T>(operation: () => Promise<T>, delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= 2 || !isTransientSqlError(error)) throw error;
      await delay(250 * 2 ** attempt);
    }
  }
}