import Link from "next/link";

export type RuledItem = { name: string; nameAr?: string; note?: string; href?: string };

const row = "flex flex-wrap items-baseline gap-x-4 gap-y-0.5 border-t border-current py-[15px]";

export function RuledList({ items, className = "" }: { items: RuledItem[]; className?: string }) {
  return (
    <ul className={`border-b border-current ${className}`}>
      {items.map((item) => {
        const content = (
          <>
            <span className="font-display text-[25px] leading-tight">{item.name}</span>
            {item.nameAr && (
              <span lang="ar" dir="rtl" className="font-arabic text-[21px] leading-tight">
                {item.nameAr}
              </span>
            )}
            {item.note && <span className="ml-auto text-sm whitespace-nowrap">{item.note}</span>}
          </>
        );
        return (
          <li key={item.href ?? item.name}>
            {item.href ? (
              <Link href={item.href} prefetch={false} className={`${row} hover:text-accent`}>
                {content}
              </Link>
            ) : (
              <div className={row}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
