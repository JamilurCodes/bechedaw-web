/**
 * Server-side (RSC) fetch helper for PUBLIC Express endpoints only.
 * Protected data is fetched in the browser via `api.ts` with a user JWT.
 */

const API_URL = (process.env.API_URL || "http://localhost:8000").replace(/\/+$/, "");

export async function serverGet<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_URL}/api${path}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return fallback;
    const payload = (await response.json()) as { success?: boolean; data?: T };
    return payload?.data ?? fallback;
  } catch {
    return fallback;
  }
}

/** Typed fetch for public endpoints where "not found" must be distinguishable. */
export async function serverGetOptional<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_URL}/api${path}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { data?: T };
    return payload?.data ?? null;
  } catch {
    return null;
  }
}
