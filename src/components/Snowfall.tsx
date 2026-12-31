"use client";

import { useEffect, useRef } from "react";

interface SnowfallProps {
  /** Use "light" on dark hero/login backgrounds, "subtle" on white/light pages */
  variant?: "light" | "subtle";
  /** Render inside parent container instead of fixed full viewport */
  contained?: boolean;
  /** Number of flakes */
  density?: number;
  className?: string;
}

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  wobblePhase: number;
  wobbleSpeed: number;
  opacity: number;
}

export function Snowfall({
  variant = "subtle",
  contained = false,
  density,
  className = "",
}: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];

    const flakeCount = density ?? (variant === "light" ? 68 : 42);

    const makeFlake = (randomY: boolean): Flake => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10 - Math.random() * 20,
      radius:
        variant === "light"
          ? 1.1 + Math.random() * 2.4
          : 1.4 + Math.random() * 2.4,
      speedY:
        variant === "light"
          ? 0.35 + Math.random() * 0.95
          : 0.25 + Math.random() * 0.6,
      driftX: (Math.random() - 0.5) * 0.35,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.008 + Math.random() * 0.015,
      opacity:
        variant === "light"
          ? 0.3 + Math.random() * 0.58
          : 0.16 + Math.random() * 0.28,
    });

    const resize = () => {
      const parent = canvas.parentElement;
      const nextWidth = contained && parent ? parent.clientWidth : window.innerWidth;
      const nextHeight = contained && parent ? parent.clientHeight : window.innerHeight;
      if (nextWidth <= 0 || nextHeight <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (flakes.length === 0) {
        flakes = Array.from({ length: flakeCount }, () => makeFlake(true));
      }
    };

    resize();

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        if (!prefersReduced) {
          f.wobblePhase += f.wobbleSpeed;
          f.y += f.speedY;
          f.x += f.driftX + Math.sin(f.wobblePhase) * 0.32;

          if (f.y > height + 10) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -8;
          if (f.x < -10) f.x = width + 8;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);

        if (variant === "light") {
          ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity.toFixed(3)})`;
        } else {
          // Soft cool-ice blue flakes visible on white/light pages without distracting from formulas
          ctx.fillStyle = `rgba(148, 173, 214, ${f.opacity.toFixed(3)})`;
        }
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [variant, contained, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${
        contained ? "absolute inset-0 z-10" : "fixed inset-0 z-50"
      } ${className}`}
    />
  );
}
