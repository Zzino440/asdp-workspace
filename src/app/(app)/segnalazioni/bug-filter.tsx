import Link from "next/link";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { BUG_STATUS_LABELS, BUG_STATUSES } from "@/lib/labels";

// ?stato=…: uno degli stati, «tutte» = nessun filtro; di default le nuove.
export function bugStatus(param: string | undefined) {
  if (param === "tutte") return null;
  return BUG_STATUSES.find((s) => s === param) ?? "nuova";
}

export function BugFilter({ base, current }: { base: string; current: string | null }) {
  const options = [...BUG_STATUSES.map((s) => ({ value: s, label: BUG_STATUS_LABELS[s] })), { value: "tutte", label: "Tutte" }];
  return (
    <nav aria-label="Filtra per stato" className="flex flex-wrap gap-1">
      {options.map((o) => {
        const active = (current ?? "tutte") === o.value;
        return (
          <Link
            key={o.value}
            href={`${base}?stato=${o.value}`}
            aria-current={active ? "page" : undefined}
            className={cn(buttonVariants({ variant: active ? "secondary" : "ghost", size: "sm" }))}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
