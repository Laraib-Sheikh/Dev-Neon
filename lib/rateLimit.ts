import "server-only";

// Vercel sets this header itself, so visitors cannot fake it there.
export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

// Basic spam brake, held in memory only. Each server instance keeps its own count.
export function limiter(limit: number, windowMs: number) {
  const recent = new Map<string, number[]>();
  return (key: string) => {
    const now = Date.now();
    if (recent.size > 2000) recent.clear();
    const times = (recent.get(key) ?? []).filter((t) => now - t < windowMs);
    if (times.length >= limit) return true;
    recent.set(key, [...times, now]);
    return false;
  };
}

// True when the request was sent by a page of this site.
export function sameSite(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
