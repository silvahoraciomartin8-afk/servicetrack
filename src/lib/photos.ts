import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export const PHOTOS_BUCKET = "service-photos";
export const LOGOS_BUCKET = "logos";

/** Genera URLs firmadas (1 hora) para fotos privadas de trabajos. */
export async function signedPhotoUrls(supabase: SupabaseClient, paths: string[]) {
  if (paths.length === 0) return new Map<string, string>();
  const { data } = await supabase.storage.from(PHOTOS_BUCKET).createSignedUrls(paths, 3600);
  const map = new Map<string, string>();
  (data ?? []).forEach((d) => {
    if (d.signedUrl && d.path) map.set(d.path, d.signedUrl);
  });
  return map;
}
