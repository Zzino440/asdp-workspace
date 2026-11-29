// Rinomine di un push GitLab: il webhook vede solo file rimossi e aggiunti, il confronto tra
// prima e dopo il push dice quali coppie sono la stessa cosa rinominata. Tenute solo quelle che
// valgono alla fine del push (vecchio percorso sparito, nuovo presente), una per percorso.
export type Rename = { from: string; to: string };

export function netRenames(renames: Rename[], removed: string[], changed: string[]) {
  const gone = new Set(removed);
  const present = new Set(changed);
  const seenFrom = new Set<string>();
  const seenTo = new Set<string>();
  return renames.filter((r) => {
    if (r.from === r.to || !gone.has(r.from) || !present.has(r.to)) return false;
    if (seenFrom.has(r.from) || seenTo.has(r.to)) return false;
    seenFrom.add(r.from);
    seenTo.add(r.to);
    return true;
  });
}
