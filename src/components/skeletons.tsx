import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";

// Segnaposto mostrati mentre il contenuto arriva in streaming (fallback di <Suspense>): occupano
// lo spazio del contenuto, così la pagina non salta. Si sceglie per forma, non per pagina.

// Titolo e riga sotto (intestazione di progetto, di documento, di utente).
export function HeaderSkeleton() {
  return (
    <div role="status" aria-label="Caricamento" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Skeleton className="h-8 w-80 max-w-full" />
      </div>
      <Skeleton className="h-7 w-64" />
    </div>
  );
}

// Righe di un elenco o di una tabella; con card anche un riquadro in cima (es. Prossimo passo).
export function ContentSkeleton({ card, rows = 5 }: { card?: boolean; rows?: number }) {
  return (
    <div role="status" aria-label="Caricamento" className="flex flex-col gap-3">
      {card && <Skeleton className="h-28 rounded-lg" />}
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 rounded-lg" />
      ))}
    </div>
  );
}

// Riquadri con la forma delle Card (impostazioni, sezioni); grid li mette su due colonne.
export function CardsSkeleton({ count = 2, grid }: { count?: number; grid?: boolean }) {
  return (
    <div role="status" aria-label="Caricamento" className={cn("grid gap-4", grid && "sm:grid-cols-2")}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-24 rounded-xl" />
      ))}
    </div>
  );
}
