import { isDone } from "./phase-progress";
import type { MapType, NextStep } from "./project-steps";

// Prerequisiti dei passi (document_types.requires). L'ordine consigliato resta sort_order:
// i prerequisiti dicono solo cosa serve prima e cosa si può anticipare.

export type MissingType = { code: string; name: string; phase: number };

// Tipi richiesti non ancora pronti. Un tipo per-feature richiesto si valuta sulla stessa Feature.
// Un tipo facoltativo per la natura dell'intervento che manca non è un prerequisito (in un'evolutiva
// l'Analisi Tecnica non aspetta un'Architettura che non si fa). Un documento di prodotto da rivedere
// nell'intervento conta come pronto: la revisione è un passo a sé (decisione del 2026-11-29).
export function missingRequires(types: MapType[], requires: string[], feature: string | null): MissingType[] {
  return requires
    .map((code) => types.find((t) => t.code === code))
    .filter((t): t is MapType => {
      if (!t || (t.optional && t.docs.length === 0)) return false;
      const docs = t.perFeature && feature !== null ? t.docs.filter((d) => (d.feature ?? "") === feature) : t.docs;
      return docs.length === 0 || docs.some((d) => !isDone(d));
    })
    .map((t) => ({ code: t.code, name: t.name, phase: t.phase }));
}

// Passi di fasi successive al prossimo passo che hanno già tutti i prerequisiti pronti. Le revisioni
// dei documenti di prodotto non si «anticipano»: restano nel percorso come passi a sé.
export function parallelSteps(open: NextStep[], next: NextStep | null) {
  if (!next) return [];
  return open.filter((s) => s !== next && !s.review && s.phase > next.phase && s.missing.length === 0);
}
