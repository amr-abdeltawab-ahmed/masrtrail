import Link from "next/link";
import { button } from "@/components/Button";
import { Empty } from "@/components/Empty";

export const metadata = {
  title: "Page not found",
  description: "There is no page at this address on MasrTrail.",
};

export default function NotFound() {
  return (
    <Empty
      title="Nothing here yet."
      text="This page is not on our map. The trail starts again at home."
    >
      <Link href="/" prefetch={false} className={button.primary}>
        Back to the start
      </Link>
    </Empty>
  );
}
