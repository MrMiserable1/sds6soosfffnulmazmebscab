import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchLatestTracks, fetchCategories } from "@/lib/tracks";
import { TrackCard } from "@/components/TrackCard";
import { Link } from "@tanstack/react-router";
import { Sparkles, Flame, ListMusic } from "lucide-react";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({
    meta: [
      { title: "آووکسا | مرجع دانلود آهنگ جدید ایرانی و خارجی" },
      { name: "description", content: "دانلود آهنگ جدید ایرانی و خارجی با کیفیت ۳۲۰ و ۱۲۸ در آووکسا - جدیدترین موزیک‌های روز" },
      { property: "og:title", content: "آووکسا | مرجع دانلود آهنگ جدید" },
      { property: "og:description", content: "دانلود آهنگ جدید ایرانی و خارجی با کیفیت بالا" },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
});

const CATEGORY_LABELS: Record<string, string> = {
  pop: "پاپ",
  rap: "رپ",
  sonati: "سنتی",
  kids: "کودک",
  rock: "راک",
  remix: "ریمیکس",
  instrumental: "بی‌کلام",
  general: "عمومی",
};

function HomePage() {
  const { data: latest = [], isLoading } = useQuery({ queryKey: ["latest"], queryFn: () => fetchLatestTracks(12) });
  const { data: cats = [] } = useQuery({ queryKey: ["cats"], queryFn: fetchCategories });

  const featured = latest.slice(0, 4);
  const rest = latest.slice(4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl card-elevated p-8 md:p-14 mb-10">
        <div className="absolute -top-20 -left-20 h-60 w-60 rounded-full bg-primary/30 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-accent/30 blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs text-primary mb-4">
            <Sparkles className="h-3 w-3" />
            جدیدترین‌های روز
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight">
            <span className="text-gradient">آووکسا</span>
            <br />
            <span className="text-foreground">صدای بی‌مرزِ موسیقی</span>
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            مرجع دانلود آهنگ‌های جدید ایرانی و خارجی با کیفیت ۳۲۰ و ۱۲۸. هر روز تازه، هر روز خفن.
          </p>
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">داغ‌ترین‌ها</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {featured.map((t) => <TrackCard key={t.id} track={t} size="lg" />)}
          </div>
        </section>
      )}

      {/* Categories */}
      {cats.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-5">
            <ListMusic className="h-5 w-5 text-accent" />
            <h2 className="text-xl font-bold">دسته‌بندی‌ها</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <Link
                key={c.category}
                to="/category/$name"
                params={{ name: c.category }}
                className="rounded-full bg-white/5 border border-border px-4 py-1.5 text-sm hover:bg-primary/20 hover:border-primary/40 hover:text-primary transition"
              >
                {CATEGORY_LABELS[c.category] ?? c.category}
                <span className="text-xs text-muted-foreground mr-1.5">({c.count})</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest */}
      <section>
        <h2 className="text-xl font-bold mb-5">جدیدترین آهنگ‌ها</h2>
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-2xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : rest.length === 0 && featured.length === 0 ? (
          <div className="text-center py-16 card-elevated rounded-2xl">
            <ListMusic className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">هنوز آهنگی اضافه نشده. از پنل مدیریت اولین موزیک رو اضافه کن.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {rest.map((t) => <TrackCard key={t.id} track={t} />)}
          </div>
        )}
      </section>
    </div>
  );
}
