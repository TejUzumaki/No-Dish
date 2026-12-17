"use client";

/* PolicyEngine - mounted once in the root layout. It quietly applies the
 * NO-DISH family-friendly policy to every JSON response the app fetches
 * from its own /api routes (and from the book fallback sources), so no
 * page or component needs to change.
 *
 * - Default: restricted titles (gore / violence / adult markers) removed.
 * - Explicit search for those terms: family friendly matches come first.
 * - Parent mode ON: everything passes through untouched.
 *   Toggle: window.NoDishPolicy.setParentMode(true) in the console, or
 *   localStorage.setItem("nodish.parent-mode", "1").
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from "react";
import { applyContentPolicy, isParentMode, setParentMode } from "@/lib/content-policy";

function looksLikeItemList(value: any): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  const objects = value.filter(
    (entry) => entry && typeof entry === "object" && !Array.isArray(entry),
  );
  if (objects.length === 0) return false;
  return objects.some(
    (entry) =>
      typeof entry.title === "string" || typeof entry.name === "string",
  );
}

function walk(value: any, query: string, depth: number): any {
  if (depth > 4 || value == null) return value;
  if (looksLikeItemList(value)) return applyContentPolicy(value, query);
  if (Array.isArray(value)) return value.map((v) => walk(v, query, depth + 1));
  if (typeof value === "object") {
    const out: any = {};
    for (const [k, v] of Object.entries(value)) out[k] = walk(v, query, depth + 1);
    return out;
  }
  return value;
}

function queryFromUrl(url: string): string {
  try {
    const params = new URLSearchParams(url.split("?")[1] ?? "");
    return (
      params.get("q") ??
      params.get("query") ??
      params.get("search") ??
      params.get("s") ??
      params.get("keyword") ??
      ""
    );
  } catch {
    return "";
  }
}

export default function PolicyEngine() {
  useEffect(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> => {
      const res = await original(input, init);
      try {
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : (input as Request).url;
        const hitsContent =
          url.includes("/api/") ||
          url.includes("gutendex") ||
          url.includes("archive.org");
        if (!hitsContent || isParentMode()) return res;
        const type = res.headers.get("content-type") ?? "";
        if (!type.includes("json")) return res;
        const data = await res.json();
        const filtered = walk(data, queryFromUrl(url), 0);
        return new Response(JSON.stringify(filtered), {
          status: res.status,
          statusText: res.statusText,
          headers: { "content-type": "application/json" },
        });
      } catch {
        return res;
      }
    };
    (window as any).NoDishPolicy = { isParentMode, setParentMode };
    return () => {
      window.fetch = original;
      delete (window as any).NoDishPolicy;
    };
  }, []);

  return null;
}
