import GlobalGlobe from "@/components/muktkan/global-globe";

export const metadata = {
  title: "Live TV — Global Mode · NO-DISH",
};

export default function GlobalTvPage() {
  return (
    <main className="indian-page">
      <header className="indian-page-head">
        <span className="indian-chip">Global Mode</span>
        <h1 className="indian-heading">Live TV Around the World</h1>
        <p className="indian-sub">
          Spin the globe, tap a country, watch its public channels.
        </p>
        <div className="indian-divider" />
      </header>
      <GlobalGlobe />
      <p className="mt-6 text-center text-sm">
        <a href="/" className="indian-chip">Back to home</a>
      </p>
    </main>
  );
}
