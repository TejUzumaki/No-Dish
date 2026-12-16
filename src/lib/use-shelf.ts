"use client";

import { useEffect, useState } from "react";
import type { Media, MediaKind } from "./types";

interface ShelfResult {
  items: Media[];
  total: number;
}

const cache = new Map<string, { t: number; data: ShelfResult }>();
const TTL = 1000 * 60 * 5;
const inflight = new Map<string, Promise<ShelfResult>>();

function fetchShelf(
  path: string,
  category: string,
  limit: number
): Promise<ShelfResult> {
  const url = `/api/${path}?category=${encodeURIComponent(category)}&limit=${limit}`;
  const existing = inflight.get(url);
  if (existing) return existing;
  const p = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`${path} ${res.status}`);
      return res.json() as Promise<ShelfResult>;
    })
    .finally(() => {
      inflight.delete(url);
    });
  inflight.set(url, p);
  return p;
}

export function useShelf(kind: MediaKind, category: string, limit = 24) {
  const key = `${kind}:${category}:${limit}`;
  const path = kind === "movie" ? "movies" : kind === "book" ? "books" : "tv";

  // Seed state from cache so repeat visits render instantly (no skeleton flash).
  const [items, setItems] = useState<Media[]>(
    () => cache.get(key)?.data.items ?? []
  );
  const [loading, setLoading] = useState<boolean>(() => !cache.has(key));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const fresh = cache.get(key);
      const isStale = fresh && Date.now() - fresh.t >= TTL;

      // Fresh enough: serve from cache, skip the network entirely.
      if (fresh && !isStale) {
        setItems(fresh.data.items);
        setLoading(false);
        return;
      }

      // Stale but present: keep the old items visible and refresh quietly
      // (stale-while-revalidate) so the UI never waits on the network.
      setLoading(!fresh);
      setError(null);
      try {
        const json = await fetchShelf(path, category, limit);
        if (cancelled) return;
        cache.set(key, { t: Date.now(), data: json });
        setItems(json.items ?? []);
      } catch (e) {
        if (!cancelled && !fresh) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [key, path, category, limit]);

  return { items, loading, error };
}

/** Cross-source search — used by the full-screen search overlay. */
export async function searchAll(query: string): Promise<Media[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const [m, b] = await Promise.all([
    fetch(`/api/movies?q=${encodeURIComponent(q)}&limit=8`)
      .then((r) => r.json())
      .catch(() => ({ items: [] })),
    fetch(`/api/books?q=${encodeURIComponent(q)}&limit=8`)
      .then((r) => r.json())
      .catch(() => ({ items: [] })),
  ]);
  return [...(b.items ?? []), ...(m.items ?? [])];
}
