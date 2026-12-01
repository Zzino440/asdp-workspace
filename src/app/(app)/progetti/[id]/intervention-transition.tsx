"use client";

import { createContext, useContext, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

// Cambio di intervento nel Percorso come transizione: finché arriva il nuovo intervento il selettore
// gira e la pagina vecchia resta visibile, attenuata e non cliccabile; poi si aggiorna tutta insieme.
const Context = createContext<{ pending: boolean; go: (href: string) => void }>({ pending: false, go: () => {} });

export function InterventionTransition({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (href: string) => startTransition(() => router.push(href));
  return <Context.Provider value={{ pending, go }}>{children}</Context.Provider>;
}

export const useInterventionTransition = () => useContext(Context);

// Parte della pagina che cambia con l'intervento.
export function PendingArea({ as: Tag = "div", className, children }: { as?: "div" | "aside"; className?: string; children: React.ReactNode }) {
  const { pending } = useInterventionTransition();
  return (
    <Tag aria-busy={pending || undefined} className={cn(className, pending && "pointer-events-none opacity-50 transition-opacity")}>
      {children}
    </Tag>
  );
}
