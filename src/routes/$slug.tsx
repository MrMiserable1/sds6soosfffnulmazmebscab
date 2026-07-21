import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  fetchTrackBySlug,
  fetchRelatedByCategory,
  fetchTopPlayed,
  fetchLatestTracks,
  fetchCategories,
  resolveStorageUrl,
  type Track,
} from "@/lib/tracks";
import { AudioPlayer } from "@/components/AudioPlayer";
import { TrackCard } from "@/components/TrackCard";
import { useEffect, useState } from "react";
import { Music2, Calendar, Disc3, User2, Flame, Sparkles, Tag, Share2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/$slug")({
  loader: async ({ params }) => {
    const track = await fetchTrackBySlug(params.slug);
    if (!track) throw notFound();
    return { track };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return { meta: [{ title: "پیدا نشد" }, { name: "robots", content: "noindex" }] };
    }
    const t = loaderData.track;
    const title = `${t.title} - ${t.artist} | دانلود از آووکسا`;
    const desc = (t.description || `دانلود آهنگ ${t.title} از ${t.artist} با کیفیت ۳۲۰ و ۱۲۸ در آووکسا`).slice(0, 160);
    const url = `/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "music.song" },
        { property: "og:url", content: url },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "MusicRecording",
            name: t.title,
            byArtist: { "@type": "MusicGroup", name: t.artist },
            inAlbum: t.album ?? undefined,
            datePublished: t.created_at,
            description: desc,
          }),
        },
      ],
    };
  },
  component: TrackPage,
  errorComponent: ({ error }) => (
    <div className="max-w-3xl mx-auto p-8 text-center">
      <p className="text-destructive">خطا در بارگذاری: {error.message}</p>
    </div>
  ),
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto p-16 text-center">
      <h1 className="text-2xl font-bold mb-2">آهنگ پیدا نشد</h1>
      <Link to="/" className="text-primary hover:underline">بازگشت به خانه</Link>
    </div>
  ),
});

function SidebarTrackRow({ t, index }: { t: Track; index?: number }) {
  const [cover, setCover] = useState<string | null>(null);
  useEffect(() => { resolveStorageUrl("covers", t.cover_url).then(setCover); }, [t.cover_url]);
  return (
    <Link
      to="/$slug"
      params={{ slug: t.slug }}
      className="group flex items-center gap-3 rounded-xl p-2 hover:bg-white/5 transition"
    >
      {typeof index === "number" && (
        <span className="w-5 shrink-0 text-center text-xs font-bold text-muted-foreground group-hover:text-primary">
          {index + 1}
        </span>
      )}
      <div className="h-12 w-12 shrink-0 rounded-lg overflow-hidden bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center">
        {cover ? (
          <img src={cover} alt={t.title} loading="lazy" className="h-full w-full object-cover group-hover:scale-110 transition duration-500" />
        ) : (
          <Music2 className="h-5 w-5 text-white/40" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold truncate group-hover:text-primary">{t.title}</div>
        <div className="text-[11px] text-muted-foreground truncate">{t.artist}</div>
      </div>
    </Link>
  );
}

function TrackPage() {
  const { track } = Route.useLoaderData() as { track: Track };
  const [cover, setCover] = useState<string | null>(null);

  const { data: related = [] } = useQuery({
    queryKey: ["related", track.category, track.slug],
    queryFn: () => fetchRelatedByCategory(track.category, track.slug, 8),
  });
  const { data: top = [] } = useQuery({
    queryKey: ["top-played"],
    queryFn: () => fetchTopPlayed(6),
  });
  const { data: latest = [] } = useQuery({
    queryKey: ["latest-sidebar"],
    queryFn: () => fetchLatestTracks(6),
  });
  const { data: cats = [] } = useQuery({
    queryKey: ["cats"],
    queryFn: () => fetchCategories(),
  });

  useEffect(() => { resolveStorageUrl("covers", track.cover_url).then(setCover); }, [track.cover_url]);

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: track.title, text: `${track.title} - ${track.artist}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("لینک کپی شد");
      }
    } catch { /* ignore */ }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        {/* Main */}
        <div>
          <div className="card-elevated rounded-3xl overflow-hidden">
            <div className="relative aspect-[21/9] md:aspect-[21/8] overflow-hidden bg-gradient-to-br from-primary/30 to-accent/30">
              {cover ? (
                <>
                  <img src={cover} alt={track.title} className="absolute inset-0 h-full w-full object-cover blur-2xl opacity-60 scale-110" />
                  <img src={cover} alt={track.title} className="relative mx-auto h-full object-contain" />
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Music2 className="h-24 w-24 text-white/20" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
            </div>
            <div className="p-6 md:p-8 -mt-16 relative">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to="/category/$name"
                    params={{ name: track.category }}
                    className="inline-block rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs text-primary mb-3 hover:bg-primary/25 transition"
                  >
                    {track.category}
                  </Link>
                  <h1 className="text-3xl md:text-4xl font-extrabold">{track.title}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5"><User2 className="h-3.5 w-3.5" />{track.artist}</span>
                    {track.album && <span className="inline-flex items-center gap-1.5"><Disc3 className="h-3.5 w-3.5" />{track.album}</span>}
                    {track.year && <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{track.year}</span>}
                  </div>
                </div>
                <button
                  onClick={share}
                  className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 hover:bg-white/10 transition"
                  aria-label="اشتراک‌گذاری"
                  title="اشتراک‌گذاری"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <AudioPlayer audioPath={track.audio_url} audioPath128={track.audio_url_128} title={`${track.title} - ${track.artist}`} />
          </div>

          {track.description && (
            <section className="mt-8 card-elevated rounded-2xl p-6">
              <h2 className="text-lg font-bold mb-3">درباره‌ی این آهنگ</h2>
              <p className="text-sm leading-8 text-muted-foreground whitespace-pre-line">{track.description}</p>
            </section>
          )}

          {track.lyrics && (
            <section className="mt-6 card-elevated rounded-2xl p-6">
              <h2 className="text-lg font-bold mb-3">متن آهنگ</h2>
              <p className="text-sm leading-9 whitespace-pre-line">{track.lyrics}</p>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-20 self-start">
          {related.length > 0 && (
            <div className="card-elevated rounded-2xl p-4">
              <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                مشابه این آهنگ
              </h3>
              <div className="space-y-1">
                {related.slice(0, 5).map((t) => <SidebarTrackRow key={t.id} t={t} />)}
              </div>
            </div>
          )}

          {top.length > 0 && (
            <div className="card-elevated rounded-2xl p-4">
              <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                <Flame className="h-4 w-4 text-accent" />
                داغ‌ترین‌ها
              </h3>
              <div className="space-y-1">
                {top.slice(0, 5).map((t, i) => <SidebarTrackRow key={t.id} t={t} index={i} />)}
              </div>
            </div>
          )}

          {latest.length > 0 && (
            <div className="card-elevated rounded-2xl p-4">
              <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                <Music2 className="h-4 w-4 text-primary" />
                جدیدترین‌ها
              </h3>
              <div className="space-y-1">
                {latest.slice(0, 5).map((t) => <SidebarTrackRow key={t.id} t={t} />)}
              </div>
            </div>
          )}

          {cats.length > 0 && (
            <div className="card-elevated rounded-2xl p-4">
              <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                دسته‌بندی‌ها
              </h3>
              <div className="flex flex-wrap gap-2">
                {cats.map((c) => (
                  <Link
                    key={c.category}
                    to="/category/$name"
                    params={{ name: c.category }}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] hover:bg-primary/20 hover:border-primary/40 transition"
                  >
                    {c.category}
                    <span className="mr-1 text-muted-foreground">({c.count})</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Bottom related grid */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-bold mb-5">آهنگ‌های مرتبط</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {related.map((t) => <TrackCard key={t.id} track={t} />)}
          </div>
        </section>
      )}
    </div>
  );
}
