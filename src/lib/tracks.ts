import { supabase } from "@/integrations/supabase/client";

export type Track = {
  id: string;
  slug: string;
  title: string;
  artist: string;
  category: string;
  description: string | null;
  lyrics: string | null;
  cover_url: string | null;
  audio_url: string | null;
  audio_url_128: string | null;
  year: number | null;
  album: string | null;
  published: boolean;
  plays_count: number;
  created_at: string;
  updated_at: string;
};

// If value looks like a storage path (no scheme), return a signed URL from bucket.
// If it already is a full URL (http...), return as-is.
export async function resolveStorageUrl(bucket: "audio" | "covers", value: string | null): Promise<string | null> {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(value, 60 * 60 * 6);
  if (error) return null;
  return data.signedUrl;
}

export async function fetchLatestTracks(limit = 12): Promise<Track[]> {
  const { data, error } = await supabase
    .from("tracks")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Track[];
}

export async function fetchTrackBySlug(slug: string): Promise<Track | null> {
  const { data, error } = await supabase
    .from("tracks")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw error;
  return (data as Track) ?? null;
}

export async function fetchRelatedByCategory(category: string, excludeSlug: string, limit = 8): Promise<Track[]> {
  const { data, error } = await supabase
    .from("tracks")
    .select("*")
    .eq("published", true)
    .eq("category", category)
    .neq("slug", excludeSlug)
    .limit(30);
  if (error) throw error;
  const arr = (data ?? []) as Track[];
  // shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, limit);
}

export async function fetchByCategory(category: string, limit = 40): Promise<Track[]> {
  const { data, error } = await supabase
    .from("tracks")
    .select("*")
    .eq("published", true)
    .eq("category", category)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Track[];
}

export async function searchTracks(q: string, category?: string): Promise<Track[]> {
  let query = supabase.from("tracks").select("*").eq("published", true);
  const term = q.trim();
  if (term) {
    const like = `%${term.replace(/[%_]/g, "")}%`;
    query = query.or(`title.ilike.${like},artist.ilike.${like},album.ilike.${like},slug.ilike.${like}`);
  }
  if (category) query = query.eq("category", category);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(60);
  if (error) throw error;
  return (data ?? []) as Track[];
}

export async function fetchTopPlayed(limit = 8): Promise<Track[]> {
  const { data, error } = await supabase
    .from("tracks")
    .select("*")
    .eq("published", true)
    .order("plays_count", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Track[];
}

export async function fetchCategories(): Promise<{ category: string; count: number }[]> {
  const { data, error } = await supabase
    .from("tracks")
    .select("category")
    .eq("published", true);
  if (error) throw error;
  const map = new Map<string, number>();
  (data ?? []).forEach((r: { category: string }) => {
    map.set(r.category, (map.get(r.category) ?? 0) + 1);
  });
  return Array.from(map, ([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count);
}

