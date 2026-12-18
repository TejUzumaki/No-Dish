import CountryGate from "@/components/muktkan/country-gate";
import PolicyEngine from "@/components/muktkan/policy-engine"
import IndianDock from "@/components/muktkan/indian-dock"
import type { Metadata } from "next";
import { Geist, Geist_Mono, Rozha_One } from "next/font/google";
import "./globals.css";
import { ThemeApplier } from "@/components/muktkan/theme-applier";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Devanagari-styled Latin display face — the maximalist headline voice.
const rozhaOne = Rozha_One({
  weight: "400",
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NO-DISH — Media without the dish.",
  description:
    "NO-DISH is a premium interface for discovering films, books, and live channels from external sources. Rights and availability vary by source, item, and jurisdiction.",
  keywords: [
    "NO-DISH",
    "open media",
    "Internet Archive",
    "Project Gutenberg",
    "IPTV",
    "open source",
    "films",
    "books",
  ],
  authors: [{ name: "Tejas Gafat" }],
  icons: {
    icon: "/muktkan-icon.svg",
    shortcut: "/muktkan-icon.svg",
    apple: "/muktkan-icon.svg",
  },
  openGraph: {
    title: "NO-DISH — Media without the dish.",
    description:
      "A premium interface for discovering films, books and live channels from external sources. Rights and availability vary by source, item and jurisdiction.",
    siteName: "NO-DISH",
    type: "website",
  },
};

// Inline script: apply persisted theme + accent before first paint to avoid flash.
// --brand-soft and --ring derive from --brand via color-mix in CSS, so we only
// need to set --brand (and the dark class) here.
const themeBootstrap = `(function(){try{
  var raw=localStorage.getItem('muktkan-onboarding');
  var accent='oklch(0.68 0.19 38)';
  var theme='dark';
  if(raw){var p=JSON.parse(raw);var s=p&&p.state;if(s){if(s.accent)accent=s.accent;if(s.theme)theme=s.theme;}}
  var r=document.documentElement;
  r.style.setProperty('--brand',accent);
  if(theme==='dark'){r.classList.add('dark');}else{r.classList.remove('dark');}
}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Warm up the media origins early — posters/covers start downloading
            the moment the browser sees them instead of after a cold DNS+TLS. */}
        <link rel="preconnect" href="https://archive.org" />
        <link rel="preconnect" href="https://www.gutenberg.org" />
        <link rel="preconnect" href="https://iptv-org.github.io" />
        <link rel="dns-prefetch" href="https://en.wikipedia.org" />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${rozhaOne.variable} antialiased bg-background text-foreground`}
      >
      <PolicyEngine />
      <CountryGate />
      <IndianDock />
        <ThemeApplier />
        {children}
      </body>
    </html>
  );
}
