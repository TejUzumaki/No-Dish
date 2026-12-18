"use client";

/* The Grand Library - books become a walk-in 3D library hall:
 * an InkGarden ASCII backdrop, a disc-cascade of featured covers, and
 * pull-out book spines on ornate shelves. Titles come from Project
 * Gutenberg and pass through the family policy first. Tap a book, then
 * open it at Project Gutenberg. */

import { useEffect, useMemo, useState } from "react";
import InkGarden from "@/components/muktkan/ink-garden";
import { applyContentPolicy } from "@/lib/content-policy";

interface GutBook {
  id: number;
  title: string;
  authors: { name: string }[];
  summaries?: string[];
  formats: Record<string, string>;
}

const SPINES: Array<[string, string]> = [
  ["#5b3a1e", "#8a5a2b"], ["#2f3a4a", "#4a5f7a"], ["#5d2144", "#8a3a6b"],
  ["#1f4e39", "#2f7a56"], ["#6b2a1f", "#9a4530"], ["#3d2f6b", "#5f4a9a"],
  ["#6b5a1f", "#9a8a3a"], ["#243a6b", "#3a5a9a"],
];

function hashText(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function authorNames(book: GutBook): string {
  return book.authors.map((a) => a.name).join(", ") || "Unknown";
}

function coverOf(book: GutBook): string | null {
  return book.formats["image/jpeg"] ?? null;
}

function cleanSummary(book: GutBook): string | null {
  const raw = book.summaries?.[0];
  if (!raw) return null;
  const text = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 420 ? text.slice(0, 420) + "…" : text;
}

export default function LibraryPage() {
  const [books, setBooks] = useState<GutBook[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [discIndex, setDiscIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch("https://gutendex.com/books/?sort=popular")
      .then((r) => r.json())
      .then((data: { results?: GutBook[] }) => {
        if (!alive) return;
        setBooks(applyContentPolicy(data.results ?? []));
        setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const featured = useMemo(
    () => books.filter((b) => coverOf(b)).slice(0, 9),
    [books],
  );

  useEffect(() => {
    if (featured.length < 2) return;
    const timer = setInterval(
      () => setDiscIndex((i) => (i + 1) % featured.length),
      3600,
    );
    return () => clearInterval(timer);
  }, [featured]);

  const shelves = useMemo(
    () =>
      [books.slice(9, 21), books.slice(21, 33), books.slice(33, 45)].filter(
        (s) => s.length > 0,
      ),
    [books],
  );

  const active = books.find((b) => b.id === activeId) ?? null;

  return (
    <main className="indian-library">
      <InkGarden className="indian-library-bg" cellSize={9} />
      <div className="indian-library-content indian-page">
        <header className="indian-page-head">
          <span className="indian-chip">The Grand Library</span>
          <h1 className="indian-heading">Walk Among the Shelves</h1>
          <p className="indian-sub">
            Family friendly titles first · hover a spine to pull it out · tap to open
          </p>
          <div className="indian-divider" />
        </header>

        {featured.length > 0 ? (
          <section className="indian-card p-4">
            <h2 className="indian-heading text-lg">Featured Volumes</h2>
            <div className="indian-discs">
              <button
                type="button"
                className="indian-chip"
                aria-label="Previous"
                onClick={() =>
                  setDiscIndex((i) => (i - 1 + featured.length) % featured.length)
                }
              >
                ‹
              </button>
              {featured.map((book, i) => (
                <button
                  key={book.id}
                  type="button"
                  className="indian-disc"
                  data-active={i === discIndex ? "true" : "false"}
                  style={
                    coverOf(book)
                      ? { backgroundImage: "url(" + coverOf(book) + ")" }
                      : undefined
                  }
                  onClick={() => {
                    setDiscIndex(i);
                    setActiveId(book.id);
                  }}
                  aria-label={book.title}
                />
              ))}
              <button
                type="button"
                className="indian-chip"
                aria-label="Next"
                onClick={() => setDiscIndex((i) => (i + 1) % featured.length)}
              >
                ›
              </button>
            </div>
            {featured[discIndex] ? (
              <p className="text-center text-sm">
                <strong>{featured[discIndex].title}</strong> ·{" "}
                {authorNames(featured[discIndex])}
              </p>
            ) : null}
          </section>
        ) : null}

        {loading ? (
          <p className="mt-6 text-center text-sm opacity-70">Lighting the lamps…</p>
        ) : null}

        <div className="indian-hall mt-6 flex flex-col gap-6">
          {shelves.map((shelf, si) => (
            <section key={si} className="indian-shelf" aria-label={"Shelf " + (si + 1)}>
              {shelf.map((book) => {
                const h = hashText(book.title + book.id);
                const pair = SPINES[h % SPINES.length];
                return (
                  <button
                    key={book.id}
                    type="button"
                    className="indian-book"
                    data-selected={activeId === book.id ? "true" : "false"}
                    style={{
                      background: "linear-gradient(90deg, " + pair[0] + ", " + pair[1] + ")",
                      width: 24 + (h % 3) * 9 + "px",
                      height: 150 + (h % 5) * 8 + "px",
                    }}
                    onClick={() => setActiveId(book.id)}
                  >
                    {book.title}
                  </button>
                );
              })}
            </section>
          ))}
        </div>

        {active ? (
          <section className="indian-card mt-6 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="indian-heading text-xl">{active.title}</h2>
                <p className="indian-sub">{authorNames(active)}</p>
              </div>
              <button type="button" className="indian-chip" onClick={() => setActiveId(null)}>
                Close
              </button>
            </div>
            {coverOf(active) ? (
              <img
                src={coverOf(active) as string}
                alt={active.title}
                className="mt-3 max-h-72 rounded-xl"
              />
            ) : null}
            {cleanSummary(active) ? (
              <p className="mt-3 text-sm opacity-90">{cleanSummary(active)}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                className="indian-chip"
                href={"https://www.gutenberg.org/ebooks/" + active.id}
                target="_blank"
                rel="noreferrer"
              >
                Open at Project Gutenberg
              </a>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
