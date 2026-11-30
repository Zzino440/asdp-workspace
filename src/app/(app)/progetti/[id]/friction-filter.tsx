import Link from "next/link";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { FRICTION_STATUS_LABELS, FRICTION_STATUSES } from "@/lib/labels";

// ?stato=…: uno degli stati, «tutte» = nessun filtro; di default le aperte.
export function frictionStatus(param: string | undefined) {
  if (param === "tutte") return null;
  return FRICTION_STATUSES.find((s) => s === param) ?? "aperta";
}

export function FrictionFilter({ base, current }: { base: string; current: string | null }) {
  const options = [...FRICTION_STATUSES.map((s) => ({ value: s, label: FRICTION_STATUS_LABELS[s] })), { value: "tutte", label: "Tutte" }];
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
