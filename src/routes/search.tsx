import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { searchTracks, fetchCategories } from "@/lib/tracks";
import { TrackCard } from "@/components/TrackCard";
import { Search as SearchIcon } from "lucide-react";
import { useState, useEffect } from "react";

const schema = z.object({
  q: fallback(z.string(), "").default(""),
  cat: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/search")({
  validateSearch: zodValidator(schema),
  component: SearchPage,
  head: ({}) => ({
    meta: [
      { title: "جستجوی آهنگ | آووکسا" },
      { name: "description", content: "جستجو در بین آهنگ‌های آووکسا بر اساس عنوان، هنرمند یا دسته‌بندی" },
      { property: "og:url", content: "/search" },
    ],
    links: [{ rel: "canonical", href: "/search" }],
  }),
});

const LABELS: Record<string, string> = {
  pop: "پاپ", rap: "رپ", sonati: "سنتی", kids: "کودک",
  rock: "راک", remix: "ریمیکس", instrumental: "بی‌کلام", general: "عمومی",
};

function SearchPage() {
  const { q, cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [term, setTerm] = useState(q);
  useEffect(() => { setTerm(q); }, [q]);

  const { data: cats = [] } = useQuery({ queryKey: ["cats"], queryFn: fetchCategories });
  const { data = [], isLoading } = useQuery({
    queryKey: ["search", q, cat],
    queryFn: () => searchTracks(q, cat),
    enabled: q.length > 0 || cat.length > 0,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ search: { q: term.trim(), cat } });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl md:text-3xl font-extrabold text-gradient mb-6">جستجوی آهنگ</h1>

      <form onSubmit={submit} className="card-elevated rounded-2xl p-4 mb-6">
        <div className="relative">
          <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="نام آهنگ، خواننده یا آلبوم..."
            className="w-full rounded-lg bg-input/50 border border-border px-3 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            autoFocus
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate({ search: { q, cat: "" } })}
            className={`rounded-full px-3 py-1 text-xs border ${!cat ? "bg-primary/20 border-primary/40 text-primary" : "border-border hover:bg-white/5"}`}
          >
            همه دسته‌ها
          </button>
          {cats.map((c) => (
            <button
              key={c.category}
              type="button"
              onClick={() => navigate({ search: { q, cat: c.category } })}
              className={`rounded-full px-3 py-1 text-xs border ${cat === c.category ? "bg-primary/20 border-primary/40 text-primary" : "border-border hover:bg-white/5"}`}
            >
              {LABELS[c.category] ?? c.category}
            </button>
          ))}
        </div>
      </form>

      {q.length === 0 && cat.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          یه کلمه بنویس یا یه دسته انتخاب کن تا نتایج نشون داده بشه.
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-square rounded-2xl bg-white/5 animate-pulse" />)}
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-16 card-elevated rounded-2xl">
          <p className="text-muted-foreground">هیچ نتیجه‌ای پیدا نشد.</p>
          <Link to="/" className="text-primary text-sm mt-3 inline-block hover:underline">بازگشت به خانه</Link>
        </div>
      ) : (
        <>
          <div className="text-sm text-muted-foreground mb-4">{data.length} نتیجه</div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {data.map((t) => <TrackCard key={t.id} track={t} />)}
          </div>
        </>
      )}
    </div>
  );
}
