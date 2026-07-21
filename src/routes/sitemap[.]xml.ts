import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const BASE_URL = "https://avoxa.ir";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
        const supabase = createClient<Database>(process.env.SUPABASE_URL!, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });

        const { data: tracks } = await supabase
          .from("tracks")
          .select("slug, category, updated_at")
          .eq("published", true)
          .order("updated_at", { ascending: false });

        const cats = new Set<string>();
        (tracks ?? []).forEach((t) => cats.add(t.category));

        const staticEntries = [
          { path: "/", priority: "1.0", changefreq: "daily" },
          { path: "/search", priority: "0.5", changefreq: "weekly" },
        ];

        const urls: string[] = [];
        const push = (loc: string, lastmod?: string, priority = "0.7", changefreq = "weekly") => {
          urls.push(
            [
              "  <url>",
              `    <loc>${BASE_URL}${loc}</loc>`,
              lastmod ? `    <lastmod>${lastmod}</lastmod>` : "",
              `    <changefreq>${changefreq}</changefreq>`,
              `    <priority>${priority}</priority>`,
              "  </url>",
            ].filter(Boolean).join("\n")
          );
        };

        staticEntries.forEach((e) => push(e.path, undefined, e.priority, e.changefreq));
        cats.forEach((c) => push(`/category/${encodeURIComponent(c)}`, undefined, "0.6", "weekly"));
        (tracks ?? []).forEach((t) => push(`/${encodeURIComponent(t.slug)}`, t.updated_at, "0.8", "weekly"));

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=600",
          },
        });
      },
    },
  },
});
