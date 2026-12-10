// Rate limit đơn giản trong bộ nhớ (đủ cho demo, reset khi server khởi động lại).
const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

export function allowRequest(key: string, limit = 10, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
