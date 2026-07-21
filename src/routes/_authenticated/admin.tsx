import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Edit3, Trash2, Upload, LogOut, Music2, ExternalLink } from "lucide-react";
import type { Track } from "@/lib/tracks";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
  head: () => ({ meta: [{ title: "پنل مدیریت | آووکسا" }, { name: "robots", content: "noindex" }] }),
});

type FormState = {
  id?: string;
  slug: string;
  title: string;
  artist: string;
  category: string;
  description: string;
  lyrics: string;
  album: string;
  year: string;
  audio_url: string;
  audio_url_128: string;
  cover_url: string;
  published: boolean;
};

const empty: FormState = {
  slug: "", title: "", artist: "", category: "pop", description: "", lyrics: "",
  album: "", year: "", audio_url: "", audio_url_128: "", cover_url: "", published: true,
};

function AdminPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<null | "audio" | "audio128" | "cover">(null);

  const load = async () => {
    const { data, error } = await supabase.from("tracks").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message); else setTracks((data ?? []) as Track[]);
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setShowForm(true); };
  const openEdit = (t: Track) => {
    setForm({
      id: t.id, slug: t.slug, title: t.title, artist: t.artist, category: t.category,
      description: t.description ?? "", lyrics: t.lyrics ?? "", album: t.album ?? "",
      year: t.year?.toString() ?? "", audio_url: t.audio_url ?? "", audio_url_128: t.audio_url_128 ?? "",
      cover_url: t.cover_url ?? "", published: t.published,
    });
    setShowForm(true);
  };

  const upload = async (file: File, bucket: "audio" | "covers", key: "audio" | "audio128" | "cover") => {
    setUploading(key);
    try {
      const ext = file.name.split(".").pop();
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      setForm((f) => ({
        ...f,
        ...(key === "audio" ? { audio_url: path } : key === "audio128" ? { audio_url_128: path } : { cover_url: path }),
      }));
      toast.success("آپلود شد");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطای آپلود");
    } finally {
      setUploading(null);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        slug: form.slug.trim(),
        title: form.title.trim(),
        artist: form.artist.trim(),
        category: form.category.trim() || "general",
        description: form.description || null,
        lyrics: form.lyrics || null,
        album: form.album || null,
        year: form.year ? parseInt(form.year) : null,
        audio_url: form.audio_url || null,
        audio_url_128: form.audio_url_128 || null,
        cover_url: form.cover_url || null,
        published: form.published,
      };
      if (form.id) {
        const { error } = await supabase.from("tracks").update(payload).eq("id", form.id);
        if (error) throw error;
        toast.success("به‌روزرسانی شد");
      } else {
        const { error } = await supabase.from("tracks").insert(payload);
        if (error) throw error;
        toast.success("آهنگ اضافه شد");
      }
      setShowForm(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t: Track) => {
    if (!confirm(`حذف "${t.title}"؟`)) return;
    const { error } = await supabase.from("tracks").delete().eq("id", t.id);
    if (error) toast.error(error.message);
    else { toast.success("حذف شد"); load(); }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/panel";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gradient">پنل مدیریت</h1>
          <p className="text-sm text-muted-foreground mt-1">{tracks.length} آهنگ در سایت</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={openNew} className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-l from-primary to-accent px-4 py-2 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)]">
            <Plus className="h-4 w-4" />
            آهنگ جدید
          </button>
          <button onClick={signOut} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-white/5">
            <LogOut className="h-4 w-4" />
            خروج
          </button>
        </div>
      </div>

      <div className="card-elevated rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/5">
            <tr>
              <th className="p-3 text-right">عنوان</th>
              <th className="p-3 text-right">هنرمند</th>
              <th className="p-3 text-right">دسته</th>
              <th className="p-3 text-right">اسلاگ (canonical)</th>
              <th className="p-3 text-right">وضعیت</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {tracks.length === 0 && (
              <tr><td colSpan={6} className="p-12 text-center text-muted-foreground">
                <Music2 className="h-10 w-10 mx-auto mb-2 opacity-40" />
                هنوز آهنگی اضافه نشده
              </td></tr>
            )}
            {tracks.map((t) => (
              <tr key={t.id} className="border-t border-border/40 hover:bg-white/5">
                <td className="p-3 font-semibold">{t.title}</td>
                <td className="p-3 text-muted-foreground">{t.artist}</td>
                <td className="p-3"><span className="rounded bg-primary/15 border border-primary/30 px-2 py-0.5 text-xs">{t.category}</span></td>
                <td className="p-3 text-xs font-mono text-muted-foreground">/{t.slug}</td>
                <td className="p-3">
                  {t.published
                    ? <span className="text-xs text-emerald-400">منتشر شده</span>
                    : <span className="text-xs text-yellow-400">پیش‌نویس</span>}
                </td>
                <td className="p-3 text-left">
                  <div className="flex items-center gap-1 justify-end">
                    <Link to="/$slug" params={{ slug: t.slug }} className="p-2 rounded hover:bg-white/10" title="مشاهده">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button onClick={() => openEdit(t)} className="p-2 rounded hover:bg-white/10">
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => remove(t)} className="p-2 rounded hover:bg-destructive/20 text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur flex items-start justify-center overflow-auto p-4">
          <form onSubmit={save} className="card-elevated rounded-2xl p-6 max-w-2xl w-full my-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{form.id ? "ویرایش آهنگ" : "افزودن آهنگ جدید"}</h2>
              <button type="button" onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="عنوان (title) *">
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inp} />
              </Field>
              <Field label="هنرمند *">
                <input required value={form.artist} onChange={(e) => setForm({ ...form, artist: e.target.value })} className={inp} />
              </Field>
              <Field label="Slug / Canonical *" hint={`avoxa.ir/${form.slug || "your-slug"}`}>
                <input required pattern="[a-z0-9\-]+" value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9\-]/g, "-") })}
                  className={inp} placeholder="mortez-pashaei-gerye" />
              </Field>
              <Field label="دسته‌بندی *">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inp}>
                  <option value="pop">پاپ</option>
                  <option value="rap">رپ</option>
                  <option value="sonati">سنتی</option>
                  <option value="kids">کودک</option>
                  <option value="rock">راک</option>
                  <option value="remix">ریمیکس</option>
                  <option value="instrumental">بی‌کلام</option>
                  <option value="general">عمومی</option>
                </select>
              </Field>
              <Field label="آلبوم">
                <input value={form.album} onChange={(e) => setForm({ ...form, album: e.target.value })} className={inp} />
              </Field>
              <Field label="سال">
                <input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className={inp} />
              </Field>
            </div>

            <Field label="توضیحات SEO (description)" hint="این متن به عنوان meta description استفاده می‌شود">
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inp} />
            </Field>

            <Field label="متن آهنگ (lyrics)">
              <textarea rows={5} value={form.lyrics} onChange={(e) => setForm({ ...form, lyrics: e.target.value })} className={inp} />
            </Field>

            <UploadField label="کاور آهنگ" bucket="covers" onUpload={(f) => upload(f, "covers", "cover")}
              current={form.cover_url} uploading={uploading === "cover"} accept="image/*" />
            <UploadField label="فایل صوتی ۳۲۰" bucket="audio" onUpload={(f) => upload(f, "audio", "audio")}
              current={form.audio_url} uploading={uploading === "audio"} accept="audio/*" />
            <UploadField label="فایل صوتی ۱۲۸ (اختیاری)" bucket="audio" onUpload={(f) => upload(f, "audio", "audio128")}
              current={form.audio_url_128} uploading={uploading === "audio128"} accept="audio/*" />

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              منتشر شده
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-white/5">لغو</button>
              <button disabled={saving} className="rounded-lg bg-gradient-to-l from-primary to-accent px-5 py-2 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)] disabled:opacity-50">
                {saving ? "..." : "ذخیره"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const inp = "w-full rounded-lg bg-input/50 border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-semibold mb-1.5 block">{label}</label>
      {children}
      {hint && <div className="text-[11px] text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

function UploadField({ label, onUpload, current, uploading, accept }: {
  label: string; bucket: string; onUpload: (f: File) => void; current: string; uploading: boolean; accept: string;
}) {
  return (
    <div>
      <label className="text-xs font-semibold mb-1.5 block">{label}</label>
      <div className="flex items-center gap-2">
        <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-white/5 px-3 py-2 text-xs cursor-pointer hover:bg-white/10">
          <Upload className="h-3.5 w-3.5" />
          {uploading ? "در حال آپلود..." : "انتخاب فایل"}
          <input type="file" accept={accept} className="hidden" onChange={(e) => e.target.files && e.target.files[0] && onUpload(e.target.files[0])} />
        </label>
        {current && <span className="text-[11px] text-emerald-400 truncate">✓ {current.slice(0, 30)}...</span>}
      </div>
    </div>
  );
}
