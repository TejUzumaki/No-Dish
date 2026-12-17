"use client";

/* GlobalGlobe - Phase 1 "global mode" for Live TV.
 * A hand-drawn Canvas2D orthographic globe: drag to spin, tap a gold marker
 * to select a country, then watch that country's public channels.
 * Every channel has an official live-page fallback because public stream
 * URLs rotate upstream. Family safe: news and public channels only.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

interface GlobeChannel {
  name: string;
  /** Best-effort public HLS stream; may change upstream. */
  src?: string;
  /** Official live page - always available as fallback. */
  page: string;
}

interface GlobeCountry {
  id: string;
  name: string;
  lat: number;
  lon: number;
  channels: GlobeChannel[];
}

const COUNTRIES: GlobeCountry[] = [
  { id: "us", name: "United States", lat: 38.9, lon: -77.0, channels: [
    { name: "NASA TV", src: "https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8", page: "https://www.youtube.com/@NASA/live" },
  ] },
  { id: "ca", name: "Canada", lat: 45.4, lon: -75.7, channels: [
    { name: "CBC News", page: "https://www.youtube.com/@CBCNews/live" },
  ] },
  { id: "mx", name: "Mexico", lat: 19.43, lon: -99.13, channels: [
    { name: "Foro TV", page: "https://www.youtube.com/@forotv/live" },
  ] },
  { id: "br", name: "Brazil", lat: -15.79, lon: -47.88, channels: [
    { name: "Record News", page: "https://www.youtube.com/@RecordNews/live" },
  ] },
  { id: "uk", name: "United Kingdom", lat: 51.5, lon: -0.12, channels: [
    { name: "Sky News", page: "https://www.youtube.com/@SkyNews/live" },
  ] },
  { id: "fr", name: "France", lat: 48.85, lon: 2.35, channels: [
    { name: "France 24 English", src: "https://static.france24.com/live/F24_EN_LO_HLS/live_web.m3u8", page: "https://www.youtube.com/@France24_en/live" },
    { name: "France 24 Francais", src: "https://static.france24.com/live/F24_FR_LO_HLS/live_web.m3u8", page: "https://www.youtube.com/@France24_fr/live" },
  ] },
  { id: "de", name: "Germany", lat: 52.52, lon: 13.4, channels: [
    { name: "DW English", src: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8", page: "https://www.dw.com/en/media-center/live-tv/s-100825" },
  ] },
  { id: "qa", name: "Qatar", lat: 25.28, lon: 51.52, channels: [
    { name: "Al Jazeera English", src: "https://live-hls-web-aje.getaj.net/AJE/index.m3u8", page: "https://www.youtube.com/@aljazeera/live" },
    { name: "Al Jazeera Arabic", src: "https://live-hls-web-aja.getaj.net/AJA/index.m3u8", page: "https://www.youtube.com/@aljazeeralivearabic/live" },
  ] },
  { id: "tr", name: "Turkiye", lat: 39.93, lon: 32.86, channels: [
    { name: "TRT World", src: "https://tv-trtworld.medya.trt.com.tr/master.m3u8", page: "https://www.youtube.com/@TRTWorld/live" },
  ] },
  { id: "za", name: "South Africa", lat: -25.74, lon: 28.18, channels: [
    { name: "SABC News", page: "https://www.youtube.com/@SABCnews/live" },
  ] },
  { id: "in", name: "India", lat: 28.6, lon: 77.2, channels: [
    { name: "DD India", src: "https://dd-india-lh.akamaihd.net/i/ddindia_1@190508/master.m3u8", page: "https://www.youtube.com/@DDNewsOfficial/live" },
    { name: "NDTV 24x7", page: "https://www.youtube.com/@NDTV/live" },
  ] },
  { id: "cn", name: "China", lat: 39.9, lon: 116.4, channels: [
    { name: "CGTN", src: "https://livees.cgtn.com/1000e/prog_index.m3u8", page: "https://www.youtube.com/@CGTN/live" },
  ] },
  { id: "sg", name: "Singapore", lat: 1.35, lon: 103.82, channels: [
    { name: "CNA", page: "https://www.youtube.com/@channelnewsasia/live" },
  ] },
  { id: "id", name: "Indonesia", lat: -6.2, lon: 106.85, channels: [
    { name: "Kompas TV", page: "https://www.youtube.com/@KompasTV/live" },
  ] },
  { id: "jp", name: "Japan", lat: 35.68, lon: 139.69, channels: [
    { name: "NHK World Japan", src: "https://nhkwtvgogojpk.akamaized.net/hls/live/2003459/nhkwvgogojpk/index.m3u8", page: "https://www3.nhk.or.jp/nhkworld/en/live/" },
  ] },
  { id: "kr", name: "South Korea", lat: 37.56, lon: 126.97, channels: [
    { name: "Arirang TV", src: "https://amdlive-ch01-ctnd-com.akamaized.net/arirang_1ch/smil:arirang_1ch.smil/playlist.m3u8", page: "https://www.youtube.com/@ARIRANGTV/live" },
  ] },
  { id: "au", name: "Australia", lat: -35.28, lon: 149.13, channels: [
    { name: "ABC News Australia", src: "https://abc-iview-mediapackagestreams-2.akamaized.net/out/v1/6e1cc6d45a04433c815fa6a7fcff0707/index.m3u8", page: "https://iview.abc.net.au/channel/news" },
  ] },
];

export default function GlobalGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rot = useRef({ lon: 30, lat: 18 });
  const drag = useRef({ active: false, moved: 0, lastX: 0, lastY: 0 });
  const markers = useRef<{ id: string; x: number; y: number }[]>([]);
  const selectedIdRef = useRef<string | null>(null);
  const reduceMotion = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<any>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<GlobeChannel | null>(null);
  const [streamError, setStreamError] = useState(false);

  const selected = COUNTRIES.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    reduceMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round((canvas.clientWidth || 640) * dpr);
      canvas.height = Math.round((canvas.clientHeight || 380) * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const project = (lat: number, lon: number, R: number) => {
      const phi = (lat * Math.PI) / 180;
      const lambda = (lon + rot.current.lon) * (Math.PI / 180);
      const phi0 = (rot.current.lat * Math.PI) / 180;
      const cosC =
        Math.sin(phi0) * Math.sin(phi) +
        Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda);
      if (cosC < 0) return null;
      return {
        x: R * Math.cos(phi) * Math.sin(lambda),
        y:
          -R *
          (Math.cos(phi0) * Math.sin(phi) -
            Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda)),
      };
    };

    const render = (t: number) => {
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const R = Math.min(w, h) * 0.42;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);

      const grad = ctx.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
      grad.addColorStop(0, "#12405e");
      grad.addColorStop(0.7, "#0a2440");
      grad.addColorStop(1, "#04101f");
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "rgba(236, 200, 110, 0.55)";
      ctx.stroke();

      ctx.strokeStyle = "rgba(120, 190, 255, 0.18)";
      ctx.lineWidth = 0.7;
      for (let lat = -60; lat <= 60; lat += 20) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 4) {
          const p = project(lat, lon, R);
          if (p) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 20) {
        ctx.beginPath();
        let started = false;
        for (let lat = -90; lat <= 90; lat += 4) {
          const p = project(lat, lon, R);
          if (p) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.stroke();
      }
      ctx.beginPath();
      let eqStarted = false;
      for (let lon = -180; lon <= 180; lon += 4) {
        const p = project(0, lon, R);
        if (p) {
          if (!eqStarted) { ctx.moveTo(p.x, p.y); eqStarted = true; }
          else ctx.lineTo(p.x, p.y);
        } else eqStarted = false;
      }
      ctx.strokeStyle = "rgba(236, 200, 110, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const pulse = 0.5 + 0.5 * Math.sin(t / 600);
      const visible: { id: string; x: number; y: number }[] = [];
      for (const country of COUNTRIES) {
        const p = project(country.lat, country.lon, R);
        if (!p) continue;
        visible.push({ id: country.id, x: p.x, y: p.y });
        const isSel = country.id === selectedIdRef.current;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isSel ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? "#ff5d8f" : "#ffc95e";
        ctx.fill();
        if (isSel) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 8 + pulse * 8, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(255, 93, 143, 0.6)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.font = "11px Mukta, system-ui, sans-serif";
        ctx.fillStyle = isSel ? "#ffe9f1" : "rgba(255, 233, 205, 0.75)";
        ctx.textAlign = "center";
        ctx.fillText(country.name, p.x, p.y - 10);
      }
      markers.current = visible;
      ctx.restore();
    };

    if (reduceMotion.current) {
      requestAnimationFrame((t) => render(t));
    } else {
      const loop = (t: number) => {
        raf = requestAnimationFrame(loop);
        if (t - last < 33) return;
        last = t;
        if (!drag.current.active) rot.current.lon += 0.0016;
        render(t);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    drag.current = { active: true, moved: 0, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.lastX;
    const dy = e.clientY - drag.current.lastY;
    drag.current.lastX = e.clientX;
    drag.current.lastY = e.clientY;
    drag.current.moved += Math.abs(dx) + Math.abs(dy);
    rot.current.lon += dx * 0.005;
    rot.current.lat = Math.max(-60, Math.min(60, rot.current.lat + dy * 0.005));
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const wasDrag = drag.current.moved > 6;
    drag.current.active = false;
    if (wasDrag) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;
    let best: { id: string; d: number } | null = null;
    for (const m of markers.current) {
      const d = Math.hypot(m.x - px, m.y - py);
      if (d < 24 && (!best || d < best.d)) best = { id: m.id, d };
    }
    if (best) setSelectedId(best.id);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!playing || !playing.src) return;
    setStreamError(false);
    let cancelled = false;
    const attach = (Hls: any) => {
      if (cancelled || !video) return;
      if (Hls && Hls.isSupported()) {
        const hls = new Hls();
        hls.loadSource(playing.src);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_evt: unknown, data: any) => {
          if (data && data.fatal) setStreamError(true);
        });
        hlsRef.current = hls;
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = playing.src;
      } else {
        setStreamError(true);
      }
    };
    const Hls = (window as any).Hls;
    if (Hls) {
      attach(Hls);
    } else {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js";
      script.onload = () => attach((window as any).Hls);
      script.onerror = () => setStreamError(true);
      document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (video) {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [playing]);

  return (
    <div className="flex flex-col gap-4">
      <div className="indian-card overflow-hidden">
        <canvas
          ref={canvasRef}
          className="h-[380px] w-full cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (drag.current.active = false)}
        />
        <p className="px-4 pb-3 text-center text-xs opacity-70">
          Drag to spin · tap a gold marker to open that country
        </p>
      </div>

      {selected ? (
        <div className="indian-card p-4">
          <h2 className="indian-heading text-xl">{selected.name}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {selected.channels.map((ch) => (
              <button
                key={ch.name}
                type="button"
                onClick={() => setPlaying(ch)}
                className="indian-chip justify-between"
              >
                <span>{ch.name}</span>
                <span aria-hidden>▸</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-center text-sm opacity-70">
          Tap a country on the globe to list its channels.
        </p>
      )}

      {playing ? (
        <div className="indian-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold">{playing.name}</h3>
            <button type="button" onClick={() => setPlaying(null)} className="indian-chip">
              Close
            </button>
          </div>
          {playing.src ? (
            streamError ? (
              <p className="mt-3 text-sm">
                Public stream unavailable right now —{" "}
                <a className="underline" href={playing.page} target="_blank" rel="noreferrer">
                  open the official live page
                </a>
                .
              </p>
            ) : (
              <>
                <video
                  ref={videoRef}
                  className="mt-3 aspect-video w-full rounded-xl bg-black"
                  controls
                  autoPlay
                  muted
                  playsInline
                />
                <p className="mt-2 text-xs opacity-70">
                  Tap the video for sound · or{" "}
                  <a className="underline" href={playing.page} target="_blank" rel="noreferrer">
                    open the official live page
                  </a>
                </p>
              </>
            )
          ) : (
            <p className="mt-3 text-sm">
              This channel plays on its official page —{" "}
              <a className="underline" href={playing.page} target="_blank" rel="noreferrer">
                open {playing.name}
              </a>
              .
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
