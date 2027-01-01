"use client";

import { button } from "@/components/Button";
import { Empty } from "@/components/Empty";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <Empty title="We lost the trail." text="Something went wrong while showing this page.">
      <button type="button" onClick={reset} className={button.primary}>
        Try again
      </button>
    </Empty>
  );
}
