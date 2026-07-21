import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Music2, Lock, Mail } from "lucide-react";

export const Route = createFileRoute("/panel")({
  component: PanelLogin,
  head: () => ({
    meta: [
      { title: "ورود مدیریت | آووکسا" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function PanelLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      toast.success("خوش آمدید");
      navigate({ to: "/admin" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ورود");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="text-center mb-8">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-[var(--shadow-glow)] mb-4">
          <Music2 className="h-7 w-7 text-white" />
        </div>
        <h1 className="text-2xl font-extrabold text-gradient">ورود به پنل آووکسا</h1>
        <p className="text-sm text-muted-foreground mt-1">فقط برای مدیران سایت</p>
      </div>

      <form onSubmit={submit} className="card-elevated rounded-2xl p-6 space-y-4">
        <div>
          <label className="text-xs font-semibold mb-1.5 block">ایمیل</label>
          <div className="relative">
            <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg bg-input/50 border border-border px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="you@example.com" autoComplete="email"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold mb-1.5 block">رمز عبور</label>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-input/50 border border-border px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="••••••••" autoComplete="current-password"
            />
          </div>
        </div>
        <button
          disabled={loading}
          className="w-full rounded-lg bg-gradient-to-l from-primary to-accent py-2.5 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)] disabled:opacity-50"
        >
          {loading ? "..." : "ورود"}
        </button>
      </form>
    </div>
  );
}
