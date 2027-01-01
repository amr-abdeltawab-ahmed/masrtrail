const ARABIC = "\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff";
const RUN = new RegExp(`([${ARABIC}](?:[${ARABIC}\\s]*[${ARABIC}])?)`);

/** English text with each Arabic run marked, so it is read and laid out as Arabic. */
export function MarkArabic({ text }: { text: string }) {
  return text.split(RUN).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="ar" dir="rtl">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
