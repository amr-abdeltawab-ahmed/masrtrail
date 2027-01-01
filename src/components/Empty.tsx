import { Header } from "./Header";
import { Star } from "./Star";

export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className="flex min-h-[60svh] flex-col items-start justify-center gap-6 px-gutter py-20"
      >
        <Star fill="#1C1812" />
        <h1 className="max-w-3xl font-display text-[clamp(42px,5.2vw,76px)] leading-[1.02] text-balance">
          {title}
        </h1>
        <p className="max-w-[520px]">{text}</p>
        {children}
      </main>
    </>
  );
}
