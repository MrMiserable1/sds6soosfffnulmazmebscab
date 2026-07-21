import { Link, useNavigate } from "@tanstack/react-router";
import { Music2, Search, Menu, X } from "lucide-react";
import { useState } from "react";

export function SiteHeader() {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = term.trim();
    if (!q) return;
    navigate({ to: "/search", search: { q, cat: "" } });
  };

  const cats = [
    { s: "pop", l: "پاپ" },
    { s: "rap", l: "رپ" },
    { s: "sonati", l: "سنتی" },
    { s: "kids", l: "کودک" },
    { s: "remix", l: "ریمیکس" },
  ];

  return (
    <header className="sticky top-0 z-50 glass border-b border-border/40">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-[var(--shadow-glow)] group-hover:scale-105 transition">
            <Music2 className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="text-lg font-extrabold text-gradient">AVOXA</div>
            <div className="text-[10px] text-muted-foreground -mt-0.5">آووکسا موزیک</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-5 text-sm mr-2">
          <Link to="/" className="hover:text-primary transition">خانه</Link>
          {cats.map((c) => (
            <Link key={c.s} to="/category/$name" params={{ name: c.s }} className="hover:text-primary transition">
              {c.l}
            </Link>
          ))}
        </nav>

        <form onSubmit={submit} className="flex-1 max-w-md mx-auto relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجوی آهنگ..."
            className="w-full rounded-full bg-input/60 border border-border px-3 py-2 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </form>

        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/5 transition"
          aria-label="منو"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-border/40 bg-background/80 backdrop-blur px-4 py-3 flex flex-wrap gap-2">
          <Link to="/" onClick={() => setOpen(false)} className="rounded-full border border-border px-3 py-1 text-xs hover:bg-primary/15">
            خانه
          </Link>
          {cats.map((c) => (
            <Link
              key={c.s}
              to="/category/$name"
              params={{ name: c.s }}
              onClick={() => setOpen(false)}
              className="rounded-full border border-border px-3 py-1 text-xs hover:bg-primary/15"
            >
              {c.l}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
