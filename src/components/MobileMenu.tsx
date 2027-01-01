"use client";

import Link from "next/link";
import { useState } from "react";
import { NAV } from "./Header";
import { SavedCount } from "./saved/SavedCount";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const item = "block py-2 hover:text-gold";
  const close = () => setOpen(false);
  return (
    <div
      className="wide:hidden"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        close();
        event.currentTarget.querySelector("button")?.focus();
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => setOpen(!open)}
        className="min-h-11 cursor-pointer border border-cream/70 bg-night/50 px-[18px]"
      >
        Menu
      </button>
      <ul
        id="menu"
        hidden={!open}
        className="absolute inset-x-0 top-full bg-night px-6 pt-3 pb-6 font-display text-[28px]"
      >
        {[
          ...NAV,
          { label: "Search", href: "/explore?focus=search" },
          { label: "Saved", href: "/favorites" },
        ].map((link) => (
          <li key={link.label}>
            <Link href={link.href} prefetch={false} onClick={close} className={item}>
              {link.label}
              {link.href === "/favorites" && <SavedCount />}
            </Link>
          </li>
        ))}
        <li>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full anchor, so that hashchange fires */}
          <a href="/#random" onClick={close} className={item}>
            Take me somewhere
          </a>
        </li>
      </ul>
    </div>
  );
}
