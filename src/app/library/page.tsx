"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import InkGarden from "@/components/muktkan/ink-garden";

type Item = Record<string, unknown>;

const GENRES = ["Classics", "Adventure", "Mystery", "Romance", "Science", "History", "Poetry", "Philosophy"];
const SHELF_Z = [700, 1350, 2000, 2650];
const MAX_CAM = 2400;

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

function extractArray(j: unknown): Item[] {
  if (Array.isArray(j)) return j.filter(isRecord);
  if (isRecord(j)) {
    for (const k of ["items", "results", "books", "data", "list"]) {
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

function bookId(b: Item): string | undefined {
  return pickString(b, ["id", "book_id", "bookId", "gutenberg_id", "gutenbergId"]);
}

function bookTitle(b: Item): string {
  return pickString(b, ["title", "name"]) ?? "Untitled";
}

function bookAuthor(b: Item): string {
  const a = pickString(b, ["author", "creator", "writer"]);
  if (a) return a;
  const arr = b["authors"];
  if (Array.isArray(arr)) {
    const names = arr
      .map((x) => (isRecord(x) ? pickString(x, ["name"]) ?? "" : String(x)))
      .filter(Boolean);
    if (names.length) return names.slice(0, 2).join(", ");
  }
  return "Unknown author";
}

function bookCover(b: Item): string | undefined {
  const direct = pickString(b, ["cover", "image", "thumbnail", "coverUrl", "cover_url"]);
  if (direct) return direct;
  const formats = b["formats"];
  if (isRecord(formats)) return pickString(formats, ["image/jpeg", "image/png"]);
  return undefined;
}

function hashHue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

export default function LibraryPage() {
  const [books, setBooks] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [cam, setCam] = useState(0);
  const [yaw, setYaw] = useState(0);
  const [selected, setSelected] = useState<Item | null>(null);
  const [reading, setReading] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [textError, setTextError] = useState<string | null>(null);
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  const pinch = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/books")
      .then((r) => r.json())
      .then((j: unknown) => {
        if (!alive) return;
        setBooks(extractArray(j).slice(0, 48));
        setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const stepCam = useCallback((delta: number) => {
    setCam((v) => Math.max(0, Math.min(MAX_CAM, v + delta)));
  }, []);

  const readBook = useCallback(async (b: Item) => {
    setReading(true);
    setText(null);
    setTextError(null);
    const id = bookId(b);
    const attempts: string[] = [];
    const explicit = pickString(b, ["text_url", "textUrl", "txt", "content_url"]);
    if (explicit) attempts.push(`/api/book-text?url=${encodeURIComponent(explicit)}`);
    if (id) {
      attempts.push(`/api/book-text?id=${encodeURIComponent(id)}`);
      attempts.push(`/api/book-text?url=${encodeURIComponent(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`)}`);
      attempts.push(`/api/book-text?url=${encodeURIComponent(`https://www.gutenberg.org/files/${id}/${id}-0.txt`)}`);
    }
    for (const u of attempts) {
      try {
        const r = await fetch(u);
        if (!r.ok) continue;
        let body = await r.text();
        if (body.trim().startsWith("{")) {
          try {
            const j = JSON.parse(body) as Item;
            const inner = pickString(j, ["text", "content", "body", "bookText", "book_text"]);
            if (inner) body = inner;
          } catch {
            /* not JSON, keep raw */
          }
        }
        if (body.trim().length > 200) {
          setText(body.slice(0, 400000));
          return;
        }
      } catch {
        /* try the next source */
      }
    }
    setTextError("Could not fetch the text right now — check the connection and try again.");
  }, []);

  const units = useMemo(() => {
    const out: { books: Item[]; genre: string; side: "left" | "right"; z: number }[] = [];
    const per = 6;
    for (let i = 0; i < 8; i++) {
      out.push({
        books: books.slice(i * per, i * per + per),
        genre: GENRES[i % GENRES.length] ?? "Stacks",
        side: i % 2 === 0 ? "left" : "right",
        z: SHELF_Z[Math.floor(i / 2)] ?? 700,
      });
    }
    return out;
  }, [books]);

  const selTitle = selected ? bookTitle(selected) : "";
  const selAuthor = selected ? bookAuthor(selected) : "";
  const selCover = selected ? bookCover(selected) : undefined;

  return (
    <main
      className="hall"
      onWheel={(e) => stepCam(e.deltaY < 0 ? 300 : -300)}
      onTouchStart={(e) => {
        if (e.touches.length === 2) {
          const a = e.touches[0];
          const b = e.touches[1];
          if (a && b) pinch.current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        } else {
          const t = e.touches[0];
          drag.current = t ? { x: t.clientX, yaw } : null;
        }
      }}
      onTouchMove={(e) => {
        if (e.touches.length === 2 && pinch.current !== null) {
          const a = e.touches[0];
          const b = e.touches[1];
          if (a && b) {
            const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            const ratio = dist / pinch.current;
            if (ratio > 1.15) { stepCam(300); pinch.current = dist; }
            else if (ratio < 0.87) { stepCam(-300); pinch.current = dist; }
          }
        } else {
          const t = e.touches[0];
          const d0 = drag.current;
          if (t && d0) setYaw(d0.yaw + (t.clientX - d0.x) * 0.12);
        }
      }}
      onTouchEnd={() => { pinch.current = null; drag.current = null; }}
      onMouseDown={(e) => { drag.current = { x: e.clientX, yaw }; }}
      onMouseMove={(e) => {
        const d0 = drag.current;
        if (d0 && e.buttons) setYaw(d0.yaw + (e.clientX - d0.x) * 0.12);
      }}
      onMouseUp={() => { drag.current = null; }}
    >
      <div className="hall-ink"><InkGarden cellSize={9} renderMode="dither" tint="#3ca6ff" /></div>

      <div className="hall-world" style={{ transform: `translateZ(${cam}px) rotateY(${yaw}deg)` }}>
        <div className="hall-floor" />
        <div className="hall-backwall">Reading Room</div>
        {units.map((u, ui) => (
          <div
            key={ui}
            className={`shelf-unit shelf-${u.side}`}
            style={{
              transform: `translate(-50%, -50%) translateX(${u.side === "left" ? -620 : 620}px) translateZ(${u.z}px) rotateY(${u.side === "left" ? 90 : -90}deg)`,
            }}
          >
            <div className="shelf-plate">{u.genre}</div>
            <div className="shelf-frame">
              {[0, 1].map((row) => (
                <div key={row} className="shelf-row">
                  {u.books.slice(row * 3, row * 3 + 3).map((b, bi) => {
                    const title = bookTitle(b);
                    const hue = hashHue(title);
                    return (
                      <button
                        key={bi}
                        className={`spine${selected === b ? " book-out" : ""}`}
                        style={{
                          background: `linear-gradient(180deg, hsl(${hue}, 45%, 34%), hsl(${hue}, 50%, 20%))`,
                          height: `${150 + ((hue * 7) % 60)}px`,
                        }}
                        onClick={(e) => { e.stopPropagation(); setSelected(b); }}
                      >
                        {title.slice(0, 18)}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {cam < 120 && !loading && (
        <div className="hall-hint">Scroll or pinch to walk in • drag to look around • tap a spine to pull a book out</div>
      )}
      {loading && <p className="hall-hint">Building the library…</p>}

      {selected && (
        <aside className="lib-panel">
          <button className="lib-close" onClick={() => setSelected(null)}>×</button>
          <div className="lib-cover">
            {selCover && (
              <img
                src={selCover}
                alt={selTitle}
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
            )}
          </div>
          <h2 className="indian-heading">{selTitle}</h2>
          <p className="lib-author">{selAuthor}</p>
          <button className="indian-chip" onClick={() => readBook(selected)}>Read this book</button>
          <Link href="/classic" className="lib-gridlink">Grid view →</Link>
        </aside>
      )}

      {reading && (
        <div className="reader-overlay" onClick={() => setReading(false)}>
          <div className="reader-box" onClick={(e) => e.stopPropagation()}>
            <button className="lib-close" onClick={() => setReading(false)}>×</button>
            <h2 className="indian-heading">{selTitle}</h2>
            {textError && <p className="lib-author">{textError}</p>}
            <div className="reader-text">{text ?? (textError ? null : "Fetching the pages…")}</div>
          </div>
        </div>
      )}

      <Link href="/" className="hall-crumb">← Foyer</Link>
      <Link href="/classic" className="hall-crumb hall-crumb-2">Grid view</Link>
    </main>
  );
}
