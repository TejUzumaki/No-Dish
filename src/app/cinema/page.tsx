"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Item = Record<string, unknown>;

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

function extractArray(j: unknown): Item[] {
  if (Array.isArray(j)) return j.filter(isRecord);
  if (isRecord(j)) {
    for (const k of ["items", "results", "movies", "data", "media", "list"]) {
      const v = j[k];
      if (Array.isArray(v)) return v.filter(isRecord);
    }
  }
  return [];
}

function pickString(obj: Item, keys: string[]): string | undefined {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v;
    if (typeof v === "number") return String(v);
  }
  return undefined;
}

function pickCover(m: Item): string | undefined {
  return pickString(m, ["cover", "poster", "image", "thumbnail", "artwork", "posterUrl", "poster_url", "coverUrl", "cover_url", "backdrop"]);
}

function pickLink(m: Item): string | undefined {
  return pickString(m, ["url", "link", "href", "watch", "embed", "stream", "page", "source"]);
}

function Procedural({ seed, title }: { seed: number; title: string }) {
  const h = (seed * 47) % 360;
  return (
    <div
      className="disc-fallback"
      style={{ background: `linear-gradient(135deg, hsl(${h}, 55%, 24%), hsl(${(h + 45) % 360}, 60%, 10%))` }}
    >
      <span>{title.slice(0, 24)}</span>
    </div>
  );
}

/**
 * The procedural artwork is a LAST RESORT only: the moment a real cover
 * image is available it is shown, and once loaded it is never covered
 * again by the fallback. The fallback only appears when there is no
 * cover URL at all or the image genuinely failed to load.
 */
function CoverImage({ src, alt, seed }: { src?: string; alt: string; seed: number }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        key={src}
        src={src}
        alt={alt}
        className="disc-img"
        loading="lazy"
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  }
  return <Procedural seed={seed} title={alt} />;
}

export default function CinemaPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const wheelAt = useRef(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/movies")
      .then((r) => r.json())
      .then((j: unknown) => {
        if (!alive) return;
        setItems(extractArray(j));
        setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((m) => (pickString(m, ["title", "name"]) ?? "").toLowerCase().includes(q));
  }, [items, query]);

  const n = filtered.length;
  const cur = n ? ((index % n) + n) % n : 0;
  const step = useCallback((dir: number) => setIndex((v) => v + dir), []);

  const front = n ? filtered[cur] : undefined;
  const frontTitle = front ? (pickString(front, ["title", "name"]) ?? "Untitled") : "";
  const frontLink = front ? pickLink(front) : undefined;

  return (
    <main className="cinema indian-page">
      <header className="cine-head">
        <Link href="/" className="cine-crumb">← Foyer</Link>
        <h1 className="indian-heading">The Cinema Hall</h1>
        <div className="cine-actions">
          <input
            className="cine-search"
            placeholder="Search movies…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Link href="/classic" className="indian-chip">Classic view</Link>
        </div>
      </header>

      {loading ? (
        <p className="cine-loading">Rolling the projector…</p>
      ) : n === 0 ? (
        <p className="cine-loading">No films found. Try the <Link href="/classic">classic view</Link>.</p>
      ) : (
        <>
          <div
            className="disc-stage"
            onWheel={(e) => {
              const now = Date.now();
              if (now - wheelAt.current < 350) return;
              wheelAt.current = now;
              step(e.deltaY > 0 ? 1 : -1);
            }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              touchX.current = t ? t.clientX : null;
            }}
            onTouchEnd={(e) => {
              const start = touchX.current;
              const t = e.changedTouches[0];
              if (start === null || !t) return;
              const dx = t.clientX - start;
              if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
              touchX.current = null;
            }}
          >
            {filtered.map((m, i) => {
              const rel = (((i - cur) % n) + n) % n;
              const d = rel > n / 2 ? rel - n : rel;
              const abs = Math.abs(d);
              const title = pickString(m, ["title", "name"]) ?? "Untitled";
              const cover = pickCover(m);
              const cassette = i % 3 === 2;
              return (
                <div
                  key={`${title}-${i}`}
                  className={cassette ? "cassette" : "disc"}
                  style={{
                    transform: `translateX(${d * 42}%) translateZ(${-abs * 130}px) rotateY(${d * -26}deg) scale(${1 - abs * 0.06})`,
                    zIndex: 100 - abs,
                    opacity: abs > 3 ? 0 : 1,
                    pointerEvents: abs <= 1 ? "auto" : "none",
                  }}
                  onClick={() => { if (d !== 0) setIndex(i); }}
                >
                  <CoverImage src={cover} alt={title} seed={i} />
                </div>
              );
            })}
          </div>

          <div className="cine-controls">
            <button className="indian-chip" onClick={() => step(-1)}>← Prev</button>
            <span className="cine-count">{cur + 1} / {n}</span>
            <button className="indian-chip" onClick={() => step(1)}>Next →</button>
          </div>

          {front && (
            <div className="cine-info">
              <h2 className="indian-heading">{frontTitle}</h2>
              {frontLink && (
                <a className="indian-chip" href={frontLink} target="_blank" rel="noreferrer">Watch now ↗</a>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
