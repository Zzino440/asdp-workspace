// Punto di lettura del documento: il blocco in cima all'area visibile e dove sta sullo schermo, per
// ritrovarlo fermo nello stesso punto passando da lettura a modifica e ritorno. Lettura ed editor
// hanno gli stessi blocchi di primo livello nello stesso ordine (data-block in lettura, figli di
// .ProseMirror nell'editor); il testo d'inizio conferma il blocco quando l'ordine non basta.

export type Block = { element: HTMLElement; index: number };
// top: posizione sullo schermo.
export type Anchor = { index: number; text: string; top: number };

const textOf = (element: HTMLElement) => (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
const sameText = (a: string, b: string) => a !== "" && b !== "" && (a.startsWith(b) || b.startsWith(a));

// root: il contenitore di questa pagina (Next tiene nel DOM, nascoste, le pagine visitate prima).
export const readBlocks = (root: HTMLElement | null): Block[] =>
  [...(root?.querySelectorAll<HTMLElement>("[data-block]") ?? [])].map((element) => ({
    element,
    index: Number(element.dataset.block),
  }));

export const editorBlocks = (root: HTMLElement | null): Block[] =>
  [...(root?.querySelectorAll<HTMLElement>(".ProseMirror > *") ?? [])].map((element, index) => ({
    element,
    index,
  }));

export function anchorOf(block: Block): Anchor {
  return { index: block.index, text: textOf(block.element), top: block.element.getBoundingClientRect().top };
}

// Il primo blocco che comincia sotto la linea (bordo inferiore di intestazione e barra dell'editor):
// uno tagliato dalla linea può essere alto diverso tra lettura e modifica (tabelle, domande) e
// sposterebbe tutto quello che segue. Si usa solo se nessun altro blocco comincia nello schermo.
// I blocchi senza testo (righe di separazione) non contano: in lettura non si ritrovano.
export function captureAnchor(all: Block[], line: number): Anchor | null {
  const blocks = all.filter((b) => textOf(b.element) !== "");
  const top = (b: Block) => b.element.getBoundingClientRect().top;
  const first =
    blocks.find((b) => top(b) >= line && top(b) < window.innerHeight) ??
    blocks.find((b) => b.element.getBoundingClientRect().bottom > line);
  return first ? anchorOf(first) : null;
}

// Scorre finché il blocco torna nello stesso punto dello schermo: il testo resta fermo anche se
// intestazione e barra sopra cambiano altezza tra lettura e modifica. Restituisce quanto il blocco
// resta più in alto di prima quando la pagina è già in cima e non può scorrere oltre.
export function restoreAnchor(blocks: Block[], anchor: Anchor): number {
  const block =
    blocks.find((b) => b.index === anchor.index && sameText(textOf(b.element), anchor.text)) ??
    blocks
      .filter((b) => sameText(textOf(b.element), anchor.text))
      .sort((a, b) => Math.abs(a.index - anchor.index) - Math.abs(b.index - anchor.index))[0] ??
    blocks.find((b) => b.index === anchor.index);
  if (!block) return 0;
  window.scrollBy(0, block.element.getBoundingClientRect().top - anchor.top);
  return Math.max(anchor.top - block.element.getBoundingClientRect().top, 0);
}
