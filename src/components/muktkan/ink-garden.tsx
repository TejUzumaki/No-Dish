"use client";

/* InkGarden - Canvas2D re-creation of the 21st.dev "Ink Garden" ASCII effect.
 * Pipeline (reimplemented, fully self-contained):
 *   1. paint a procedural "ink garden" source scene into an offscreen canvas
 *      (bgMode "none": the effect floats transparently over the page)
 *   2. divide the canvas into cellSize px cells, sample each cell's luminance
 *   3. draw one primitive per cell (dither dot / ascii glyph / square), sized
 *      and brightened by luminance, contrast applied (spec default 158%)
 *   4. animate: pulse wave across the grid (animStyle "pulse"), with
 *      prefers-reduced-motion respected (static frame instead)
 */

import { useEffect, useRef } from "react";

export interface InkGardenProps {
  cellSize?: number;
  renderMode?: "dither" | "characters" | "squares";
  tint?: string;
  contrast?: number;
  coverage?: number;
  animSpeed?: number;
  animIntensity?: number;
  className?: string;
}

const GLYPHS = " .:-=+*#%@";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export default function InkGarden({
  cellSize = 9,
  renderMode = "dither",
  tint = "#3ca6ff",
  contrast = 1.58,
  coverage = 100,
  animSpeed = 1,
  animIntensity = 0.6,
  className,
}: InkGardenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. procedural source: a dark garden of stems and blooms
    const src = document.createElement("canvas");
    const SW = 480;
    const SH = 320;
    src.width = SW;
    src.height = SH;
    const s = src.getContext("2d");
    if (!s) return;
    s.fillStyle = "#071019";
    s.fillRect(0, 0, SW, SH);
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * SW + ((i * 37) % 23) - 11;
      const top = 60 + ((i * 53) % 110);
      const stem = s.createLinearGradient(x, SH, x, top);
      stem.addColorStop(0, "rgba(20, 90, 110, 0)");
      stem.addColorStop(1, "rgba(40, 140, 160, 0.8)");
      s.strokeStyle = stem;
      s.lineWidth = 2 + ((i * 13) % 3);
      s.beginPath();
      s.moveTo(x, SH);
      s.quadraticCurveTo(
        x + (i % 2 === 0 ? 24 : -24),
        (SH + top) / 2,
        x + (i % 2 === 0 ? 8 : -8),
        top,
      );
      s.stroke();
      const bloom = s.createRadialGradient(x, top, 1, x, top, 18 + ((i * 7) % 10));
      bloom.addColorStop(
        0,
        i % 3 === 0 ? "rgba(255, 170, 90, 0.9)" : "rgba(255, 90, 150, 0.8)",
      );
      bloom.addColorStop(1, "rgba(255, 120, 60, 0)");
      s.fillStyle = bloom;
      s.beginPath();
      s.arc(x, top, 18 + ((i * 7) % 10), 0, Math.PI * 2);
      s.fill();
    }
    const sourceData = s.getImageData(0, 0, SW, SH).data;

    let raf = 0;
    let last = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const [tr, tg, tb] = hexToRgb(tint);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round((canvas.clientWidth || 640) * dpr);
      canvas.height = Math.round((canvas.clientHeight || 300) * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const sampleLum = (gx: number, gy: number, cols: number, rows: number) => {
      const sx = Math.min(SW - 1, Math.floor((gx / cols) * SW));
      const sy = Math.min(SH - 1, Math.floor((gy / rows) * SH));
      const i = (sy * SW + sx) * 4;
      return (
        (0.2126 * sourceData[i] +
          0.7152 * sourceData[i + 1] +
          0.0722 * sourceData[i + 2]) /
        255
      );
    };

    const render = (t: number) => {
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cols = Math.ceil(w / cellSize);
      const rows = Math.ceil(h / cellSize);
      const time = (t / 1000) * animSpeed;
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          if ((gx * 7 + gy * 13) % 100 >= coverage) continue;
          let lum = sampleLum(gx, gy, cols, rows);
          lum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
          const wave = 0.5 + 0.5 * Math.sin(time * 2 + gx * 0.18 + gy * 0.11);
          lum = Math.max(0, Math.min(1, lum * (1 + animIntensity * (wave - 0.5))));
          const a = lum * 0.85;
          if (a < 0.02) continue;
          ctx.fillStyle = "rgba(" + tr + ", " + tg + ", " + tb + ", " + a.toFixed(3) + ")";
          const cx = gx * cellSize + cellSize / 2;
          const cy = gy * cellSize + cellSize / 2;
          if (renderMode === "dither") {
            ctx.beginPath();
            ctx.arc(cx, cy, (lum * cellSize) / 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (renderMode === "characters") {
            const idx = Math.min(GLYPHS.length - 1, Math.floor(lum * GLYPHS.length));
            ctx.font = cellSize + "px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(GLYPHS[idx], cx, cy);
          } else {
            const sz = lum * cellSize * 0.7;
            ctx.fillRect(cx - sz / 2, cy - sz / 2, sz, sz);
          }
        }
      }
    };

    if (reduce) {
      requestAnimationFrame((t) => render(t));
    } else {
      const loop = (t: number) => {
        raf = requestAnimationFrame(loop);
        if (t - last < 40) return;
        last = t;
        render(t);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [cellSize, renderMode, tint, contrast, coverage, animSpeed, animIntensity]);

  return <canvas ref={canvasRef} className={className} aria-hidden />;
}
