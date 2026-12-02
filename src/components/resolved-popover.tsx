"use client";

import { useState, type ComponentProps } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ResolvedQuestion } from "@/lib/questions";

export type ResolvedItem = { id: string } & Partial<ResolvedQuestion>;

// Scheda di una o più D risolte: domanda, risposta e versione dal registro "Domande risolte". Si
// apre passando sull'elemento (le altre proprietà vanno al trigger) e resta aperta con un clic.
export function ResolvedPopover({
  items,
  side,
  ...trigger
}: { items: ResolvedItem[]; side?: ComponentProps<typeof PopoverContent>["side"] } & ComponentProps<typeof PopoverTrigger>) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={(next, { reason }) => {
        // Il clic fissa la scheda anche se è già aperta dal passaggio; un secondo clic la chiude.
        if (reason === "trigger-press") {
          setPinned(!pinned);
          setOpen(!pinned);
        } else if (!(pinned && reason === "trigger-hover")) {
          setOpen(next);
          if (!next) setPinned(false);
        }
      }}
    >
      <PopoverTrigger openOnHover delay={150} {...trigger} />
      <PopoverContent side={side} className="w-80 gap-4 p-3">
        {items.map((item) => (
          <div key={item.id} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--state-approved-border)" />
              <span className="font-medium">{item.id} · Risolta</span>
              {item.version && <span className="ml-auto text-xs text-muted-foreground">{item.version}</span>}
            </div>
            {item.title && (
              <div>
                <p className="text-xs text-muted-foreground">Domanda</p>
                <p>{item.title}</p>
              </div>
            )}
            {item.answer && (
              <div>
                <p className="text-xs text-muted-foreground">Risposta</p>
                <p className="font-medium">{item.answer}</p>
              </div>
            )}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
