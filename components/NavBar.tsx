"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Khám phá" },
  { href: "/chat", label: "Chatbot" },
  { href: "/random", label: "Random" },
];

export default function NavBar() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/restaurants") : path.startsWith(href));
  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav className="glass pointer-events-auto flex w-full max-w-6xl items-center gap-2 rounded-full py-2 pl-5 pr-2">
        <Link href="/" className="mr-4 flex items-center gap-2 text-section font-bold tracking-tight">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-body text-white">f</span>
          findfood
        </Link>
        <div className="flex gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              data-testid={`nav-${l.href === "/" ? "explore" : l.href.slice(1)}`}
              className={`rounded-full px-4 py-2 text-body font-medium transition ${
                active(l.href) ? "bg-primary-soft text-primary" : "text-secondary hover:bg-white/60 hover:text-label"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <span className="ml-auto hidden text-caption text-secondary md:block">Quanh Greenwich · 1 km</span>
      </nav>
    </header>
  );
}
