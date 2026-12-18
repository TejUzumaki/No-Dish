import { applyPolicyToPayload } from "@/lib/content-policy";
import { NextResponse } from "next/server";

async function __rawGET() {
  return NextResponse.json({ message: "Hello, world!" });
}

/* ==== NO-DISH family policy wrapper (auto-added, safe to keep) ==== */
export async function GET(req: any, ctx?: any) {
  const res = await __rawGET();
  try {
    if (!res || typeof res.json !== "function") return res;
    const ct = res.headers && res.headers.get ? res.headers.get("content-type") ?? "" : "";
    if (!ct.includes("json")) return res;
    const url: string = typeof req?.url === "string" ? req.url : "";
    const params = url ? new URL(url).searchParams : new URLSearchParams();
    const q =
      params.get("q") ?? params.get("query") ?? params.get("search") ??
      params.get("s") ?? params.get("keyword") ?? "";
    const data = await res.json();
    return new Response(JSON.stringify(applyPolicyToPayload(data, q)), {
      status: res.status,
      statusText: res.statusText,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return res;
  }
}
/* ==== end NO-DISH family policy wrapper ==== */
