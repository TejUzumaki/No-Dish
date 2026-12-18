import Link from "next/link";

export default function FoyerPage() {
  return (
    <main className="foyer indian-page">
      <div className="foyer-garland" aria-hidden />
      <h1 className="foyer-title">NO-DISH</h1>
      <p className="foyer-sub">Step through a door — every world is open.</p>
      <div className="doors">
        <Link href="/cinema" className="door door-movies">
          <span className="door-arch" aria-hidden />
          <span className="door-name">Movies</span>
          <span className="door-hint">Cassettes · Discs · Spotlight</span>
        </Link>
        <Link href="/library" className="door door-books">
          <span className="door-arch" aria-hidden />
          <span className="door-name">Books</span>
          <span className="door-hint">Walk the shelves · Pull a spine · Read</span>
        </Link>
        <Link href="/live-tv" className="door door-tv">
          <span className="door-arch" aria-hidden />
          <span className="door-name">Live TV</span>
          <span className="door-hint">Global channels · Broadcast tower</span>
        </Link>
      </div>
      <div className="foyer-links">
        <Link href="/classic" className="indian-chip">Classic View</Link>
        <Link href="/tv/global" className="indian-chip">World Map</Link>
        <Link href="/content-rights" className="indian-chip">Content Rights</Link>
      </div>
      <p className="foyer-note">Your country stays one tap away — use the flag button, top right.</p>
    </main>
  );
}
