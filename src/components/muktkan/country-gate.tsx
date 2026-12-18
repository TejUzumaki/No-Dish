"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import nextDynamic from "next/dynamic";
import { COUNTRIES, COUNTRY_KEY, flagUrl, readChosenCountry } from "@/components/muktkan/countries";

const Globe3D = nextDynamic(() => import("@/components/ui/3d-globe"), {
  ssr: false,
  loading: () => <p className="gate-loading">Spinning up the globe…</p>,
});

export default function CountryGate() {
  const [country, setCountry] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setCountry(readChosenCountry());
      if (!readChosenCountry()) setOpen(true);
      const w = window as unknown as { NoDishGlobe?: { open: () => void } };
      w.NoDishGlobe = {
        open: () => { setOpen(true); },
      };
    }, 0);
    const onOpen = () => setOpen(true);
    const onChanged = () => setCountry(readChosenCountry());
    window.addEventListener("nodish-open-globe", onOpen);
    window.addEventListener("nodish-country-changed", onChanged);
    return () => {
      clearTimeout(t);
      window.removeEventListener("nodish-open-globe", onOpen);
      window.removeEventListener("nodish-country-changed", onChanged);
    };
  }, []);

  const choose = useCallback((name: string) => {
    try {
      window.localStorage.setItem(COUNTRY_KEY, name);
    } catch {
      /* storage unavailable */
    }
    setCountry(name);
    setOpen(false);
    window.dispatchEvent(new Event("nodish-country-changed"));
  }, []);

  const markers = useMemo(
    () => COUNTRIES.map((c) => ({ lat: c.lat, lng: c.lng, src: flagUrl(c.code), label: c.name })),
    []
  );

  const chosen = COUNTRIES.find((c) => c.name === country);

  return (
    <>
      <button className="country-pill" onClick={() => setOpen(true)}>
        {chosen ? (
          <img src={flagUrl(chosen.code)} alt={chosen.name} className="country-pill-flag" />
        ) : (
          <span className="country-pill-dot" aria-hidden />
        )}
        <span>{chosen ? chosen.name : "Select Country"}</span>
      </button>

      {open && (
        <div className="gate-overlay">
          <div className="gate-head">
            <h1 className="gate-title">Welcome to NO-DISH</h1>
            <p className="gate-sub">Where are you watching from? Tap your country on the globe.</p>
          </div>
          <Globe3D
            markers={markers}
            className="gate-globe"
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
            onMarkerClick={(m) => { if (m.label) choose(m.label); }}
            onMarkerHover={(m) => setHovered(m && m.label ? m.label : null)}
          />
          <div className="gate-foot">
            <span className="gate-hover">{hovered ?? "Drag to spin • Scroll to zoom • Tap a flag"}</span>
            <button className="gate-skip" onClick={() => setOpen(false)}>Skip for now</button>
          </div>
        </div>
      )}
    </>
  );
}
