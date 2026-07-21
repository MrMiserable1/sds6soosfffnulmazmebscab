import { useEffect, useRef } from "react";

/**
 * Animated background:
 * - Layered radial gradient base
 * - 3 slowly drifting neon blobs (CSS)
 * - Canvas particle field (music notes / dots) drifting upward
 * - Subtle noise overlay
 * Respects prefers-reduced-motion.
 */
export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    type P = { x: number; y: number; vx: number; vy: number; r: number; hue: number; a: number; life: number };
    let particles: P[] = [];

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(90, Math.floor((w * h) / 22000));
      if (particles.length < target) {
        while (particles.length < target) particles.push(spawn(true));
      } else {
        particles.length = target;
      }
    };

    const spawn = (anywhere = false): P => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -0.15 - Math.random() * 0.35,
      r: 0.6 + Math.random() * 2.2,
      hue: Math.random() < 0.5 ? 285 + Math.random() * 30 : 190 + Math.random() * 25,
      a: 0.25 + Math.random() * 0.5,
      life: 0,
    });

    const step = () => {
      ctx.clearRect(0, 0, w, h);
      // soft connective lines
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;
        if (p.y < -10 || p.x < -10 || p.x > w + 10) {
          particles[i] = spawn();
          continue;
        }
        // draw glow dot
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
        g.addColorStop(0, `hsla(${p.hue},90%,70%,${p.a})`);
        g.addColorStop(1, `hsla(${p.hue},90%,70%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `hsla(${p.hue},95%,80%,${Math.min(1, p.a + 0.25)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(step);
    };

    resize();
    step();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,oklch(0.4_0.17_305/55%),transparent_55%),radial-gradient(ellipse_at_bottom_right,oklch(0.4_0.17_200/50%),transparent_55%),linear-gradient(180deg,oklch(0.14_0.02_275),oklch(0.10_0.02_275))]" />
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 opacity-[0.05] mix-blend-overlay bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%222%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/></svg>')]" />
    </div>
  );
}
