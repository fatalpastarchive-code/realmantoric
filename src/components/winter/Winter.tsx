"use client";

import { useEffect, useRef } from "react";

/**
 * Snow behind the page and a string of lights. Purely decorative, and nothing else depends on it:
 * to remove it for good, delete this folder and the places that render <Snow /> and <Lights />.
 * To switch it on or off, use the admin page.
 */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let flakes: { x: number; y: number; r: number; speed: number; sway: number; phase: number }[] = [];
    let frame = 0;
    let last = 0;

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * scale;
      canvas.height = window.innerHeight * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const wanted = Math.min(110, Math.round(window.innerWidth / 11));
      flakes = Array.from({ length: wanted }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 0.7 + Math.random() * 1.9,
        speed: 14 + Math.random() * 26,
        sway: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // 30 frames a second is plenty for snow, and easier on a phone battery.
      if (now - last < 33) return;
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.fillStyle = "#fff";
      for (const f of flakes) {
        f.y += f.speed * dt;
        if (f.y > window.innerHeight + 4) {
          f.y = -4;
          f.x = Math.random() * window.innerWidth;
        }
        ctx.globalAlpha = 0.25 + f.r * 0.2;
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(now / 1800 + f.phase) * f.sway, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    resize();
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}

const COLOURS = ["#ef4444", "#f5b942", "#2f9e44", "#f3ead7"];

export function Lights() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full flex h-3 justify-between overflow-hidden px-3">
      {Array.from({ length: 28 }, (_, i) => {
        const colour = COLOURS[i % COLOURS.length];
        return (
          <span
            key={i}
            className={`winter-light h-[7px] w-[5px] shrink-0 rounded-b-full rounded-t-sm ${i % 2 ? "max-sm:hidden" : ""}`}
            style={{ backgroundColor: colour, boxShadow: `0 0 8px ${colour}`, animationDelay: `${(i % 5) * 0.7}s` }}
          />
        );
      })}
    </div>
  );
}
