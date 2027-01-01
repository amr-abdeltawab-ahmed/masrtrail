"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { button } from "@/components/Button";
import { getSnapshot } from "@/lib/storage";
import { loadIndex } from "./search-index";

export function RandomLink({ currentId }: { currentId?: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  const go = async () => {
    setMessage("");
    try {
      const index = await loadIndex();
      const { visited } = getSnapshot();
      const pool = index.filter((p) => p.id !== currentId && !visited.includes(p.id));
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) router.push(`/places/${pick.slug}`);
      else setMessage("You have visited every other place in the atlas.");
    } catch {
      setMessage("The list of places did not load. Try again.");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <button type="button" onClick={go} className={button.underline}>
        Take me somewhere else
      </button>
      <p role="status" className="text-sm">
        {message}
      </p>
    </div>
  );
}
