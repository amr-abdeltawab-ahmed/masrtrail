import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { SavedCount } from "./saved/SavedCount";

export const NAV = [
  { label: "Places", href: "/explore" },
  { label: "Map", href: "/explore?view=map" },
  { label: "Hidden gems", href: "/explore?category=hidden-gems" },
  { label: "About", href: "/about" },
];

export function Header({ overlay = false }: { overlay?: boolean }) {
  return (
    <header className={`on-dark relative z-10 ${overlay ? "" : "bg-night"}`}>
      <nav
        aria-label="Main"
        className="flex items-center justify-between gap-6 px-gutter py-[26px]"
      >
        <Link
          href="/"
          prefetch={false}
          className="flex items-baseline gap-3 font-display text-[27px] leading-none"
        >
          <span>MasrTrail</span>
          <span lang="ar" dir="rtl" className="font-arabic text-[25px]">
            مصر
          </span>
        </Link>
        <ul className="flex gap-10 text-[15px] font-normal max-wide:hidden">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href} prefetch={false} className="py-2 hover:text-gold">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 text-[15px] font-normal">
          <Link
            href="/explore?focus=search"
            prefetch={false}
            aria-label="Search places"
            className="grid size-11 place-items-center hover:text-gold"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="8.5" cy="8.5" r="6" />
              <path d="M13 13l5 5" />
            </svg>
          </Link>
          <Link
            href="/favorites"
            prefetch={false}
            className="px-3 py-2.5 hover:text-gold max-wide:hidden"
          >
            Saved
            <SavedCount />
          </Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full anchor, so that hashchange fires */}
          <a
            href="/#random"
            className="ml-2 border border-cream/70 px-5 py-[11px] hover:text-gold max-wide:hidden"
          >
            Take me somewhere
          </a>
          <MobileMenu />
        </div>
      </nav>
    </header>
  );
}
