"use client";

/* IndianDock - floating gold dock shown on every page. It connects the
 * whole app: one tap reaches the 3D Library or Global TV from anywhere,
 * and it hides itself on those very pages. */

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/library", label: "3D Library" },
  { href: "/tv/global", label: "Global TV" },
];

export default function IndianDock() {
  const pathname = usePathname() ?? "/";
  const visible = ITEMS.filter((item) => !pathname.startsWith(item.href));
  if (visible.length === 0) return null;
  return (
    <nav className="indian-dock" aria-label="NO-DISH modes">
      {visible.map((item) => (
        <Link key={item.href} href={item.href} className="indian-dock-btn">
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
