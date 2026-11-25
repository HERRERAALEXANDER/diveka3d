"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Enlaces del menú de escritorio con el subrayado dorado en la página actual. */
export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <>
      {links.map((l) => {
        const active = path === l.href || (l.href !== "/" && path.startsWith(`${l.href}/`));
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`group relative inline-flex min-h-11 items-center px-2.5 text-[0.95rem] font-medium whitespace-nowrap transition-colors lg:px-3.5 ${active ? "text-gold-soft" : "text-cream hover:text-gold-soft"}`}
          >
            {l.label}
            <span
              aria-hidden
              className={`absolute inset-x-2.5 bottom-1 h-[2px] origin-left bg-gradient-to-r from-gold via-gold-soft to-gold transition-transform duration-300 ease-[var(--sale)] lg:inset-x-3.5 ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
            />
          </Link>
        );
      })}
    </>
  );
}
