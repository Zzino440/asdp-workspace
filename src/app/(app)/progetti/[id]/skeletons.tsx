import { Skeleton } from "@/components/ui/skeleton";

// Segnaposto mostrati mentre intestazione e schede del progetto arrivano in streaming: occupano
// lo spazio del contenuto, così la pagina non salta.

export function HeaderSkeleton() {
  return (
    <div role="status" aria-label="Caricamento" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-8 w-80 max-w-full" />
      </div>
      <Skeleton className="h-7 w-64" />
    </div>
  );
}

// Righe di una scheda; con card anche il riquadro del Prossimo passo.
export function ContentSkeleton({ card }: { card?: boolean }) {
  return (
    <div role="status" aria-label="Caricamento" className="flex flex-col gap-3">
      {card && <Skeleton className="h-28 rounded-lg" />}
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-12 rounded-lg" />
      ))}
    </div>
  );
}
