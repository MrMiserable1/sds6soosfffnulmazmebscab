import { Link } from "@tanstack/react-router";
import { Play, Music2 } from "lucide-react";
import { useEffect, useState } from "react";
import { resolveStorageUrl, type Track } from "@/lib/tracks";

export function TrackCard({ track, size = "md" }: { track: Track; size?: "sm" | "md" | "lg" }) {
  const [cover, setCover] = useState<string | null>(null);
  useEffect(() => {
    resolveStorageUrl("covers", track.cover_url).then(setCover);
  }, [track.cover_url]);

  const dim = size === "lg" ? "aspect-square" : size === "sm" ? "aspect-square" : "aspect-square";

  return (
    <Link
      to="/$slug"
      params={{ slug: track.slug }}
      className="group block card-elevated rounded-2xl overflow-hidden hover:-translate-y-1 hover:shadow-[var(--shadow-glow)] transition-all duration-300"
    >
      <div className={`relative ${dim} overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20`}>
        {cover ? (
          <img src={cover} alt={track.title} loading="lazy" className="h-full w-full object-cover group-hover:scale-110 transition duration-500" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Music2 className="h-14 w-14 text-white/30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary shadow-[var(--shadow-glow)]">
            <Play className="h-5 w-5 fill-primary-foreground text-primary-foreground" />
          </div>
        </div>
        <div className="absolute top-3 right-3">
          <span className="rounded-full bg-black/50 backdrop-blur px-2 py-0.5 text-[10px] text-white/80 border border-white/10">
            {track.category}
          </span>
        </div>
      </div>
      <div className="p-3">
        <div className="text-sm font-bold truncate group-hover:text-primary transition">{track.title}</div>
        <div className="text-xs text-muted-foreground truncate mt-0.5">{track.artist}</div>
      </div>
    </Link>
  );
}
