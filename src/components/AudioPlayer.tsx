import { useEffect, useRef, useState } from "react";
import { Play, Pause, Download, Volume2, VolumeX, SkipBack, SkipForward, Repeat, Shuffle } from "lucide-react";
import { resolveStorageUrl } from "@/lib/tracks";

/**
 * Custom audio player with WebAudio-driven visualizer bars.
 */
export function AudioPlayer({
  audioPath,
  audioPath128,
  title,
}: {
  audioPath: string | null;
  audioPath128?: string | null;
  title: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [url128, setUrl128] = useState<string | null>(null);
  const [quality, setQuality] = useState<"320" | "128">("320");
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number>(0);

  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(false);

  useEffect(() => {
    resolveStorageUrl("audio", audioPath).then(setUrl);
    resolveStorageUrl("audio", audioPath128 ?? null).then(setUrl128);
  }, [audioPath, audioPath128]);

  const activeUrl = quality === "320" ? url : url128 ?? url;

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setProgress(a.currentTime);
    const onDur = () => setDuration(a.duration || 0);
    const onEnd = () => setPlaying(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onDur);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onDur);
      a.removeEventListener("ended", onEnd);
    };
  }, [activeUrl]);

  const setupAnalyser = () => {
    const a = audioRef.current;
    if (!a || ctxRef.current) return;
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaElementSource(a);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      ctxRef.current = ctx;
      srcRef.current = src;
      analyserRef.current = analyser;
      draw();
    } catch {
      /* ignore CORS or already-connected errors */
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
    };
    resize();
    const buf = new Uint8Array(analyser.frequencyBinCount);

    const render = () => {
      analyser.getByteFrequencyData(buf);
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const bars = 48;
      const step = Math.floor(buf.length / bars);
      const gap = 2 * dpr;
      const bw = (w - gap * (bars - 1)) / bars;
      for (let i = 0; i < bars; i++) {
        const v = buf[i * step] / 255;
        const bh = Math.max(2 * dpr, v * h * 0.95);
        const x = i * (bw + gap);
        const y = h - bh;
        const grad = ctx.createLinearGradient(0, y, 0, h);
        grad.addColorStop(0, "oklch(0.78 0.19 305)");
        grad.addColorStop(1, "oklch(0.75 0.19 200)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        const r = Math.min(bw / 2, 4 * dpr);
        // rounded top
        ctx.moveTo(x, h);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.lineTo(x + bw - r, y);
        ctx.quadraticCurveTo(x + bw, y, x + bw, y + r);
        ctx.lineTo(x + bw, h);
        ctx.closePath();
        ctx.fill();
      }
      rafRef.current = requestAnimationFrame(render);
    };
    render();
  };

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  const toggle = async () => {
    const a = audioRef.current;
    if (!a) return;
    setupAnalyser();
    if (ctxRef.current?.state === "suspended") await ctxRef.current.resume();
    if (playing) { a.pause(); setPlaying(false); }
    else { await a.play(); setPlaying(true); }
  };

  const seek = (delta: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(duration, a.currentTime + delta));
  };

  const onSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current;
    if (!a || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    // RTL: right edge is start
    const ratio = 1 - (e.clientX - rect.left) / rect.width;
    a.currentTime = ratio * duration;
  };

  const format = (s: number) => {
    if (!isFinite(s)) return "۰:۰۰";
    const m = Math.floor(s / 60), ss = Math.floor(s % 60);
    return `${m}:${ss.toString().padStart(2, "0")}`;
  };

  const applyVolume = (v: number) => {
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
    if (v > 0 && muted) setMuted(false);
  };

  const toggleMute = () => {
    const a = audioRef.current;
    if (!a) return;
    a.muted = !a.muted;
    setMuted(a.muted);
  };

  const toggleLoop = () => {
    const a = audioRef.current;
    if (!a) return;
    a.loop = !a.loop;
    setLoop(a.loop);
  };

  const pct = duration ? (progress / duration) * 100 : 0;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] backdrop-blur-xl shadow-[var(--shadow-card)]">
      {/* Visualizer */}
      <div className="relative h-24 sm:h-28 w-full">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        {!playing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-end gap-1">
              {[6, 12, 18, 12, 8, 14, 20, 10].map((h, i) => (
                <span
                  key={i}
                  className="w-1.5 rounded-full bg-gradient-to-t from-accent to-primary opacity-60"
                  style={{ height: h + "px", animation: `eq 1.2s ${i * 0.1}s ease-in-out infinite alternate` }}
                />
              ))}
            </div>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background/60 to-transparent pointer-events-none" />
      </div>

      <style>{`@keyframes eq { from { transform: scaleY(0.4); } to { transform: scaleY(1.4); } }`}</style>

      <div className="p-5 pt-3">
        <div className="text-sm font-bold truncate mb-3">{title}</div>

        {/* Progress */}
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums">
          <span className="w-10 text-center">{format(progress)}</span>
          <div
            className="relative flex-1 h-2 rounded-full bg-white/10 cursor-pointer overflow-hidden group"
            onClick={onSeekClick}
          >
            <div
              className="absolute inset-y-0 right-0 bg-gradient-to-l from-primary to-accent shadow-[0_0_20px_oklch(0.72_0.19_305/60%)]"
              style={{ width: `${pct}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-white shadow-[0_0_10px_oklch(0.72_0.19_305/80%)] opacity-0 group-hover:opacity-100 transition"
              style={{ right: `calc(${pct}% - 6px)` }}
            />
          </div>
          <span className="w-10 text-center">{format(duration)}</span>
        </div>

        {/* Controls */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleLoop}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${loop ? "border-primary/50 bg-primary/20 text-primary" : "border-white/10 hover:bg-white/5 text-muted-foreground"}`}
              aria-label="تکرار"
              title="تکرار"
            >
              <Repeat className="h-4 w-4" />
            </button>
            <button
              onClick={toggleMute}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 hover:bg-white/5 text-muted-foreground transition"
              aria-label="بی‌صدا"
            >
              {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => applyVolume(parseFloat(e.target.value))}
              className="hidden sm:block w-20 accent-primary"
              aria-label="بلندی صدا"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => seek(-10)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 hover:bg-white/5 transition"
              aria-label="۱۰ ثانیه عقب"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              onClick={toggle}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent shadow-[var(--shadow-glow)] hover:scale-105 active:scale-95 transition"
              aria-label={playing ? "توقف" : "پخش"}
            >
              {playing ? (
                <Pause className="h-6 w-6 fill-white text-white" />
              ) : (
                <Play className="h-6 w-6 fill-white text-white translate-x-0.5" />
              )}
            </button>
            <button
              onClick={() => seek(10)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 hover:bg-white/5 transition"
              aria-label="۱۰ ثانیه جلو"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            {url128 && (
              <div className="hidden sm:flex items-center rounded-full border border-white/10 bg-white/5 p-0.5 text-[10px]">
                <button
                  onClick={() => setQuality("320")}
                  className={`px-2.5 py-1 rounded-full transition ${quality === "320" ? "bg-primary text-primary-foreground font-bold" : "text-muted-foreground"}`}
                >
                  ۳۲۰
                </button>
                <button
                  onClick={() => setQuality("128")}
                  className={`px-2.5 py-1 rounded-full transition ${quality === "128" ? "bg-primary text-primary-foreground font-bold" : "text-muted-foreground"}`}
                >
                  ۱۲۸
                </button>
              </div>
            )}
          </div>
        </div>

        <audio
          ref={audioRef}
          src={activeUrl ?? undefined}
          preload="metadata"
          crossOrigin="anonymous"
        />

        {/* Downloads */}
        <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
          {url && (
            <a
              href={url}
              download
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-bold text-white shadow-[var(--shadow-glow)] hover:opacity-90 transition"
            >
              <Download className="h-3.5 w-3.5" />
              دانلود کیفیت ۳۲۰
            </a>
          )}
          {url128 && (
            <a
              href={url128}
              download
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-white/10 transition"
            >
              <Download className="h-3.5 w-3.5" />
              دانلود کیفیت ۱۲۸
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
