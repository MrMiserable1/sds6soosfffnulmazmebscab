import { Music2 } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/40 mt-16">
      <div className="mx-auto max-w-7xl px-4 py-10 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent">
            <Music2 className="h-4 w-4 text-white" />
          </div>
          <div className="text-sm">
            <span className="font-bold text-gradient">AVOXA</span>
            <span className="text-muted-foreground mx-2">•</span>
            <span className="text-muted-foreground">avoxa.ir</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} آووکسا — تمامی حقوق محفوظ است.</p>
      </div>
    </footer>
  );
}
