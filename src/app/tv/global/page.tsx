"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import nextDynamic from "next/dynamic";
import { COUNTRIES, flagUrl, readChosenCountry, type CountryInfo, type TvChannel } from "@/components/muktkan/countries";

const Globe3D = nextDynamic(() => import("@/components/ui/3d-globe"), {
  ssr: false,
  loading: () => <p className="gate-loading">Loading globe…</p>,
});

interface HlsLike {
  on: (event: string, handler: () => void) => void;
  loadSource: (url: string) => void;
  attachMedia: (media: HTMLVideoElement) => void;
  destroy: () => void;
}
interface HlsStatic {
  isSupported: () => boolean;
  new (config: Record<string, unknown>): HlsLike;
}
declare global {
  interface Window { Hls?: HlsStatic; }
}

export default function GlobalTvPage() {
  const [selected, setSelected] = useState<CountryInfo | null>(null);
  const [playing, setPlaying] = useState<TvChannel | null>(null);
  const [streamError, setStreamError] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      const name = readChosenCountry();
      if (!name) return;
      const c = COUNTRIES.find((x) => x.name === name);
      if (c) setSelected(c);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const markers = useMemo(
    () => COUNTRIES.map((c) => ({ lat: c.lat, lng: c.lng, src: flagUrl(c.code), label: c.name })),
    []
  );

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !playing) return;
    let hls: HlsLike | null = null;
    let cancelled = false;
    const onFail = () => { if (!cancelled) setStreamError(true); };
    const attach = async () => {
      if (!playing.src) { onFail(); return; }
      v.addEventListener("error", onFail);
      if (v.canPlayType("application/vnd.apple.mpegurl")) {
        v.src = playing.src;
        v.play().catch(() => {});
        return;
      }
      if (window.Hls && window.Hls.isSupported()) {
        hls = new window.Hls({ enableWorker: false });
        hls.on("error", onFail);
        hls.loadSource(playing.src);
        hls.attachMedia(v);
        v.play().catch(() => {});
        return;
      }
      await new Promise<void>((resolve) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js";
        s.onload = () => resolve();
        s.onerror = () => resolve();
        document.head.appendChild(s);
      });
      if (cancelled) return;
      if (window.Hls && window.Hls.isSupported()) {
        hls = new window.Hls({ enableWorker: false });
        hls.on("error", onFail);
        hls.loadSource(playing.src);
        hls.attachMedia(v);
        v.play().catch(() => {});
      } else {
        onFail();
      }
    };
    attach();
    return () => {
      cancelled = true;
      v.removeEventListener("error", onFail);
      if (hls) hls.destroy();
    };
  }, [playing]);

  const pickCountry = (label: string | undefined) => {
    const c = COUNTRIES.find((x) => x.name === label);
    if (!c) return;
    setSelected(c);
    setPlaying(null);
  };

  const watch = (ch: TvChannel) => {
    if (ch.src) {
      setStreamError(false);
      setPlaying(ch);
    } else {
      window.open(ch.page, "_blank", "noreferrer");
    }
  };

  return (
    <main className="gtv indian-page">
      <header className="gtv-head">
        <Link href="/live-tv" className="cine-crumb">← Live TV</Link>
        <h1 className="indian-heading">Global TV — spin the globe</h1>
        <Link href="/" className="cine-crumb">Foyer</Link>
      </header>
      <div className="gtv-body">
        <div className="gtv-globe">
          <Globe3D
            markers={markers}
            className="gtv-canvas"
            config={{
              showAtmosphere: true,
              atmosphereColor: "#4da6ff",
              atmosphereIntensity: 1.4,
              atmosphereBlur: 3,
              bumpScale: 5,
              autoRotateSpeed: 0.35,
              enableZoom: true,
              enablePan: false,
              minDistance: 3,
              maxDistance: 10,
            }}
            onMarkerClick={(m) => pickCountry(m.label)}
            onMarkerHover={(m) => setHovered(m && m.label ? m.label : null)}
          />
          <p className="gtv-hint">{hovered ?? "Drag to spin • scroll to zoom • tap a flag for its channels"}</p>
        </div>
        <aside className="gtv-panel">
          {selected ? (
            <>
              <div className="gtv-country">
                <img src={flagUrl(selected.code)} alt={selected.name} className="gtv-flag" />
                <h2 className="indian-heading">{selected.name}</h2>
              </div>
              {playing && playing.src && !streamError && (
                <video ref={videoRef} className="gtv-video" controls autoPlay muted playsInline />
              )}
              {streamError && (
                <p className="gtv-note">
                  Direct stream unavailable.{" "}
                  <a href={playing?.page ?? "#"} target="_blank" rel="noreferrer">Watch on the official site ↗</a>
                </p>
              )}
              {playing && !playing.src && (
                <p className="gtv-note">Opened the official site in a new tab.</p>
              )}
              <ul className="gtv-channels">
                {selected.channels.map((ch) => (
                  <li key={ch.name}>
                    <button className="indian-chip" onClick={() => watch(ch)}>▶ {ch.name}</button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="gtv-note">Tap a country on the globe to see its live channels. Your saved country loads automatically when you return.</p>
          )}
        </aside>
      </div>
    </main>
  );
}
