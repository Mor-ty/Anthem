import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const PORTFOLIO_BUCKET = "artist-portfolio";

/**
 * Signed URLs for private portfolio objects. Storage RLS already limits reads
 * to the owner or verified artists, so this only ever signs what the caller
 * may see. Returns a map path → url; missing entries mean "no image".
 */
export async function signedPortfolioUrls(
  supabase: Supabase,
  paths: Array<string | null | undefined>,
  expiresIn = 60 * 60
): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  if (unique.length === 0) return {};
  const { data, error } = await supabase.storage
    .from(PORTFOLIO_BUCKET)
    .createSignedUrls(unique, expiresIn);
  if (error || !data) return {};
  const out: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  }
  return out;
}
