import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchByCategory } from "@/lib/tracks";
import { TrackCard } from "@/components/TrackCard";

export const Route = createFileRoute("/category/$name")({
  component: CategoryPage,
  head: ({ params }) => ({
    meta: [
      { title: `دسته: ${params.name} | آووکسا` },
      { name: "description", content: `دانلود آهنگ‌های دسته ${params.name} در آووکسا` },
      { property: "og:url", content: `/category/${params.name}` },
    ],
    links: [{ rel: "canonical", href: `/category/${params.name}` }],
  }),
});

function CategoryPage() {
  const { name } = Route.useParams();
  const { data = [], isLoading } = useQuery({ queryKey: ["cat", name], queryFn: () => fetchByCategory(name) });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8">
        <div className="text-xs text-muted-foreground mb-2">دسته‌بندی</div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-gradient">{name}</h1>
        <p className="text-sm text-muted-foreground mt-2">{data.length} آهنگ در این دسته</p>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-square rounded-2xl bg-white/5 animate-pulse" />)}
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-20 card-elevated rounded-2xl text-muted-foreground">آهنگی در این دسته پیدا نشد.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {data.map((t) => <TrackCard key={t.id} track={t} />)}
        </div>
      )}
    </div>
  );
}
