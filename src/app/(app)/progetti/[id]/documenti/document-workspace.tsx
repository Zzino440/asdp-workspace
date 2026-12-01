"use client";

import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { ChevronRight, GitCompareArrows, History, PanelRightClose, PanelRightOpen, Pencil, X } from "lucide-react";
import { cn } from "cn";
import { parse } from "yaml";
import { toast } from "sonner";
import { saveDocumentAction } from "./actions";
import { AnswerQuestionDialog } from "./answer-question";
import { ApprovalActions } from "./approval-actions";
import { isOverdue } from "@/lib/document-status";
import { CopyPromptButton } from "../copy-prompt-button";
import { DocumentDetails, toText } from "./document-details";
import { type DocumentMore, DocumentMoreMenu } from "./document-more-menu";
import { DocumentOutline } from "./document-outline";
import { MilkdownEditor } from "./milkdown-editor";
import { type Anchor, anchorOf, captureAnchor, editorBlocks, readBlocks, restoreAnchor } from "./scroll-anchor";
import { DocumentStateBadge } from "@/components/document-state-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Gate } from "@/lib/gates";
import { changedBlocks, spliceMarkdown } from "@/lib/markdown-splice";
import {
  optionsOf,
  QUESTION_STATUS_LABEL,
  questionsOf,
  resolvedLabel,
  resolvedOf,
  statusOf,
  tracesOf,
  type Question,
  type QuestionStatus,
} from "@/lib/questions";
import { Markdown } from "@/components/markdown";

const OUTLINE_COLLAPSED_KEY = "asdp:indice-ridotto";
// Gruppi del pannello di destra: le domande aperte e l'indice in vista, le risolte (storia) chiuse.
const PANEL_GROUPS_KEY = "asdp:pannello-gruppi";
const PANEL_GROUPS_DEFAULT = { domande: true, risolte: false, indice: true };

// Titolo di un gruppo del pannello: apre e chiude il gruppo, con il numero di voci.
function GroupTitle(props: { label: string; count?: number; open: boolean; onToggle: () => void; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-semibold">
        <button type="button" aria-expanded={props.open} onClick={props.onToggle} className="flex items-center gap-1">
          <ChevronRight aria-hidden className={cn("size-4 text-muted-foreground transition-transform", props.open && "rotate-90")} />
          {props.label}
          {props.count !== undefined && <span className="font-normal text-muted-foreground">· {props.count}</span>}
        </button>
      </h2>
      {props.action}
    </div>
  );
}

// Punto di lettura da ritrovare in lettura dopo Salva: il salvataggio rimonta la pagina (key).
let savedAnchor: { path: string; anchor: Anchor } | null = null;
const rememberAnchor = (path: string, anchor: Anchor | null) => {
  if (anchor) savedAnchor = { path, anchor };
};
const takeAnchor = (path: string) => {
  const found = savedAnchor?.path === path ? savedAnchor.anchor : null;
  if (found) savedAnchor = null;
  return found;
};

// Pallino dello stato di una D[N] nel pannello, con i colori dei riquadri nel testo.
const QUESTION_DOT: Record<QuestionStatus, string> = {
  aperta: "bg-(--state-complete-border)",
  rimandata: "bg-(--state-todo-border)",
  da_applicare: "bg-(--state-progress-border)",
  da_correggere: "bg-destructive",
  chiusa: "bg-(--state-approved-border)",
};
// Stesso colore, per il lampeggio della domanda quando ci si salta.
const QUESTION_COLOR: Record<QuestionStatus, string> = {
  aperta: "var(--state-complete-border)",
  rimandata: "var(--state-todo-border)",
  da_applicare: "var(--state-progress-border)",
  da_correggere: "var(--destructive)",
  chiusa: "var(--state-approved-border)",
};

// baseline: testo dell'editor da cui è partita la bozza, per ritrovare cosa ha cambiato l'utente.
type Draft = { baseCommit: string; baseline: string; body: string; savedAt: string };

const MESSAGE_LEAVE = "Hai modifiche non salvate. Uscire senza salvarle?";
const dateTimeFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short" });
const shortDate = new Intl.DateTimeFormat("it-IT", { dateStyle: "short" });

// "2026-12-12" → "12/12/2026"; altri formati restano come sono.
const formatDate = (value: unknown) => {
  const text = toText(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : text;
};

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

// Lettura e modifica dello stesso documento nella stessa pagina: il testo con l'editor visuale,
// i dati chiave del frontespizio sotto il titolo e il resto nella finestra «Tutti i dettagli».
// Il server la rimonta (key) a ogni nuova versione salvata.
export function DocumentWorkspace(props: {
  projectId: string;
  path: string;
  title: string;
  // Il «?» di aiuto della pagina, accanto al titolo.
  help: ReactNode;
  frontMatterSource: string | null;
  // Messaggio del parser se il YAML del frontespizio non è valido.
  frontMatterError: string | null;
  body: string | null;
  lastCommitId: string;
  canEdit: boolean;
  // Funzioni AI accese (chiave nell'ambiente e interruttore dell'admin, src/lib/ai.ts).
  ai: boolean;
  canApprove: boolean;
  // false per i file fuori dal flusso ASDP (supporto, allegati): niente stato né approvazione.
  inFlow: boolean;
  // D[N] copiate da un altro documento (T1.4 dal consolidato): lo stato di ognuna lì, per ID.
  questionStatuses?: Record<string, QuestionStatus>;
  gate: Gate;
  // Chi approva ha chiesto modifiche e il documento è ancora In corso: motivo e prompt per Claude.
  changesRequested: { by: string; reason: string; at: string; prompt: string | null; sinceHref: string | null } | null;
  // Per chi approva un documento Completo: confronto tra il testo attuale e l'ultima revisione.
  sinceReviewHref: string | null;
  // Esito dell'ultima decisione di approvazione, con il prossimo documento della coda.
  outcome: { esito: "approvato" | "modifiche"; next: { title: string; project: string; href: string } | null } | null;
  readView: ReactNode;
  versionView: ReactNode | null;
  // Il primo titolo del testo coincide con il titolo della pagina: in lettura non si ripete.
  hideFirstHeading: boolean;
  breadcrumb: ReactNode;
  updated: string | null;
  tree: ReactNode;
  history: ReactNode;
  // File collegati e «Chiedi a Claude», in vista accanto a Cronologia.
  claudeMenu: ReactNode;
  // Menu «⋯»: dettagli, frizione, guida del tipo, esporta e copia su Teams. null per i file non Markdown.
  more: DocumentMore | null;
  // Documento di prodotto da rivedere negli interventi aperti: «Nessuna modifica per Ixx».
  productReview?: ReactNode;
}) {
  const router = useRouter();
  const draftKey = `asdp-bozza:${props.projectId}:${props.path}`;
  const crlf = (props.body ?? "").includes("\r\n") || Boolean(props.frontMatterSource?.includes("\r\n"));
  const newline = crlf ? "\r\n" : "\n";
  const originalBody = useMemo(() => (props.body ?? "").replace(/\r\n/g, "\n"), [props.body]);
  const front = useMemo(
    () =>
      props.frontMatterSource && !props.frontMatterError ? (parse(props.frontMatterSource) as Record<string, unknown>) : {},
    [props.frontMatterSource, props.frontMatterError],
  );

  const [editing, setEditing] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(Boolean(props.versionView));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [bodyDirty, setBodyDirty] = useState(false);
  const [resume, setResume] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  // Bozza partita da una versione precedente: le parti cambiate dall'utente, da riapplicare.
  const [mine, setMine] = useState<string[] | null>(null);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ error: string; conflict?: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const editor = useRef<{ baseline: string; read: () => string } | null>(null);
  const leaving = useRef(false);
  const headerRef = useRef<HTMLElement>(null);
  // Testo in lettura e editor di questa pagina: niente id, Next tiene nel DOM (nascoste) le pagine
  // visitate prima e un getElementById potrebbe trovare il testo di un altro documento.
  const contentRef = useRef<HTMLDivElement>(null);
  const editorRootRef = useRef<HTMLDivElement>(null);
  // Entrando in modifica col doppio clic: il blocco da tenere fermo e dove mettere il cursore.
  const enterBlock = useRef<HTMLElement | null>(null);
  const caret = useRef<{ x: number; y: number } | null>(null);
  // L'editor si prepara nascosto: finché non è pronto resta in vista la lettura, poi i due si
  // scambiano in un colpo solo e il testo non salta.
  const [editorReady, setEditorReady] = useState(false);
  // Pannello di destra ridotto a una colonnina di trattini, aperto al passaggio del mouse.
  const [collapsed, setCollapsed] = useState(false);

  // Aprendo una versione dalla cronologia l'editor si chiude.
  const mountEditor = editing && !props.versionView && props.body !== null;
  const isEditing = editing && !props.versionView && (editorReady || props.body === null);
  const dirty = isEditing && bodyDirty;

  // L'esito di Approva / Richiedi modifiche (?esito=…) si mostra una volta: tolto dall'indirizzo,
  // ricaricando la pagina non ricompare.
  const hasOutcome = Boolean(props.outcome);
  useEffect(() => {
    if (!hasOutcome) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("esito");
    window.history.replaceState(window.history.state, "", url);
  }, [hasOutcome]);

  // Bozza rimasta in questo browser (salvataggio non riuscito, pagina chiusa, conflitto).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage esiste solo nel browser
      if (saved) setDraft(JSON.parse(saved) as Draft);
    } catch {}
  }, [draftKey]);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage esiste solo nel browser
      setCollapsed(localStorage.getItem(OUTLINE_COLLAPSED_KEY) === "1");
    } catch {}
  }, []);
  function toggleCollapsed(value: boolean) {
    setCollapsed(value);
    try {
      localStorage.setItem(OUTLINE_COLLAPSED_KEY, value ? "1" : "0");
    } catch {}
  }

  // Gruppi del pannello aperti o chiusi, ricordati in questo browser per tutti i documenti.
  const [openGroups, setOpenGroups] = useState(PANEL_GROUPS_DEFAULT);
  // D delle Risolte con i punti in vista (non ricordato).
  const [openResolved, setOpenResolved] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PANEL_GROUPS_KEY) ?? "{}") as Partial<typeof PANEL_GROUPS_DEFAULT>;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage esiste solo nel browser
      setOpenGroups({ ...PANEL_GROUPS_DEFAULT, ...saved });
    } catch {}
  }, []);
  function toggleGroup(group: keyof typeof PANEL_GROUPS_DEFAULT) {
    const value = { ...openGroups, [group]: !openGroups[group] };
    setOpenGroups(value);
    try {
      localStorage.setItem(PANEL_GROUPS_KEY, JSON.stringify(value));
    } catch {}
  }

  function storeDraft(body: string) {
    const baseline = editor.current?.baseline ?? originalBody;
    try {
      if (body === baseline) return localStorage.removeItem(draftKey);
      const value: Draft = { baseCommit: props.lastCommitId, baseline, body, savedAt: new Date().toISOString() };
      localStorage.setItem(draftKey, JSON.stringify(value));
    } catch {}
  }
  function clearDraft() {
    try {
      localStorage.removeItem(draftKey);
    } catch {}
    setDraft(null);
  }

  // Uscita con modifiche non salvate: chiusura/ricarica della pagina e link interni.
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault();
    };
    const click = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest("a[href]");
      if (!link || link.getAttribute("href")?.startsWith("#") || confirm(MESSAGE_LEAVE)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);

  // Linea sotto cui comincia il testo visibile: intestazione fissa e, in modifica, barra dell'editor.
  function visibleLine(editingNow: boolean) {
    const header = headerRef.current?.getBoundingClientRect().bottom ?? 0;
    const toolbar = editorRootRef.current?.querySelector<HTMLElement>("[data-editor-toolbar]")?.offsetHeight ?? 0;
    return header + (editingNow ? toolbar + 12 : 0);
  }

  // Blocchi dell'editor tra cui scegliere il punto da ritrovare in lettura: non il titolo, che in
  // lettura è nascosto quando ripete quello della pagina.
  const leavingBlocks = () => editorBlocks(editorRootRef.current).slice(props.hideFirstHeading ? 1 : 0);

  // at: doppio clic su un blocco del testo (punto del cursore e blocco da tenere fermo).
  function startEditing(fromDraft: Draft | null, at?: { x: number; y: number; block: HTMLElement }) {
    if (editing) return;
    enterBlock.current = at?.block ?? null;
    caret.current = at ? { x: at.x, y: at.y } : null;
    setEditorReady(false);
    setResume(fromDraft?.body ?? null);
    setBodyDirty(false);
    setResult(null);
    setEditing(true);
  }

  // Il documento è cambiato dopo la bozza: si modifica la versione nuova e si mostrano a fianco
  // solo le parti cambiate dall'utente, così non si cancellano le modifiche degli altri.
  function startFromStaleDraft(stale: Draft) {
    setMine(changedBlocks(stale.baseline, stale.body));
    startEditing(null);
  }

  function cancel() {
    if (dirty && !confirm("Annullare le modifiche non salvate?")) return;
    const anchor = captureAnchor(leavingBlocks(), visibleLine(true));
    rememberAnchor(props.path, anchor);
    clearDraft();
    editor.current = null;
    setMine(null);
    setEditing(false);
    setEditorReady(false);
  }

  // null: l'utente non conferma il salvataggio del testo riscritto per intero dall'editor.
  function bodyText() {
    if (!bodyDirty || !editor.current) return props.body ?? "";
    const current = editor.current.read();
    const spliced = spliceMarkdown(originalBody, editor.current.baseline, current);
    if (
      spliced === null &&
      !confirm(
        "Questo documento non si salva solo nelle parti cambiate: l'editor riscriverà tutto il testo e " +
          "potrebbe cambiarne la formattazione (tabelle, link, HTML). Dopo il salvataggio controlla le differenze " +
          "nella cronologia. Salvare comunque?",
      )
    )
      return null;
    const text = spliced ?? current;
    return crlf ? text.replace(/\n/g, "\r\n") : text;
  }

  function save() {
    const anchor = captureAnchor(leavingBlocks(), visibleLine(true));
    const body = bodyText();
    if (body === null) return;
    const yamlText = props.frontMatterSource;
    const content = yamlText === null ? body : `---${newline}${yamlText}${newline}---${newline}${body}`;
    startTransition(async () => {
      const response = await saveDocumentAction({
        projectId: props.projectId,
        path: props.path,
        content,
        lastCommitId: props.lastCommitId,
        message,
      });
      if (response.error) {
        setResult({ error: response.error, conflict: response.conflict });
        return;
      }
      clearDraft();
      toast.success("Documento salvato.");
      if (response.warning) toast.warning(response.warning, { duration: 15_000 });
      rememberAnchor(props.path, anchor);
      leaving.current = true;
      router.refresh();
    });
  }

  // Ctrl/Cmd+S in modifica salva (e non apre «Salva pagina» del browser).
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    if (!isEditing) return;
    const keydown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      if (dirty && !pending) saveRef.current();
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [isEditing, dirty, pending]);

  // Uscire da una versione della Cronologia: l'indirizzo senza ?v=… è il testo attuale. Ci si
  // torna chiudendo la Cronologia o con Esc (se non c'è una finestra, un menu o una tendina
  // aperti, che usano Esc per chiudersi).
  const pathname = usePathname();
  const viewingVersion = Boolean(props.versionView);
  useEffect(() => {
    if (!viewingVersion) return;
    const keydown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector('[role="dialog"], [role="menu"], [role="listbox"]')) return;
      router.push(pathname);
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [viewingVersion, pathname, router]);

  // Dati chiave sempre visibili sotto il titolo.
  const hasFront = props.frontMatterSource !== null && !props.frontMatterError;
  const state = front.stato ? String(front.stato) : null;
  const owner = [toText(front.autore), front.ruolo_owner ? `(${toText(front.ruolo_owner)})` : ""].filter(Boolean).join(" ");
  const deadline = toText(front.scadenza);
  const overdue = isOverdue(deadline, state);
  const approval = front.approvato_da
    ? `${toText(front.approvato_da)}${front.approvato_il ? ` il ${formatDate(front.approvato_il)}` : ""}`
    : null;
  const meta = [front.versione ? `v${toText(front.versione).replace(/^v/, "")}` : null, props.updated].filter(Boolean);

  const showHistory = historyOpen;
  // Domande D[N] del testo corrente (non di una versione aperta dalla cronologia).
  const questions = useMemo(() => (props.versionView ? [] : questionsOf(props.body ?? "")), [props.body, props.versionView]);
  const stateOf = (q: Question) => props.questionStatuses?.[q.id] ?? statusOf(q);
  const count = (status: QuestionStatus) => questions.filter((q) => stateOf(q) === status).length;
  // Punti risolti da una D[N] o aggiornati su indicazione utente ("→ risolto da D1" nel testo).
  const traces = useMemo(() => (props.versionView ? [] : tracesOf(props.body ?? "")), [props.body, props.versionView]);
  // Domanda e risposta di ogni D risolta, dal registro "Domande risolte" in fondo al documento.
  const register = useMemo(() => resolvedOf(props.body ?? ""), [props.body]);
  // Tracce raggruppate per D (una D può cambiare più punti), con l'indice di tracesOf per il salto;
  // quelle su indicazione utente non hanno una D e restano una per riga.
  const resolvedGroups = useMemo(() => {
    const groups = new Map<string, { ids: string[]; points: { index: number; text: string }[] }>();
    traces.forEach((t, index) => {
      if (!t.ids.length) return;
      const key = t.ids.join(", ");
      if (!groups.has(key)) groups.set(key, { ids: t.ids, points: [] });
      groups.get(key)!.points.push({ index, text: t.text });
    });
    return [...groups.values()];
  }, [traces]);
  const userUpdates = traces.flatMap((t, index) => (t.ids.length ? [] : [{ index, text: t.text }]));
  const resolved = new Set(resolvedGroups.flatMap((g) => g.ids)).size;
  const questionSummary = [
    [count("da_correggere"), "da correggere", "da correggere"],
    [count("aperta"), "aperta", "aperte"],
    [count("da_applicare"), "da applicare", "da applicare"],
    [count("rimandata"), "rimandata", "rimandate"],
    [count("chiusa"), "chiusa nel consolidato", "chiuse nel consolidato"],
    [resolved, "risolta", "risolte"],
  ]
    .filter(([n]) => n)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`)
    .join(" · ");
  // Il link della testata porta alla prima domanda che chiede un intervento.
  const firstQuestion = (
    questions.find((q) => ["da_correggere", "aperta"].includes(stateOf(q))) ?? questions[0]
  )?.id.toLowerCase();
  // Clic su «Rispondi» nel riquadro di una D[N]: apre la scelta dell'opzione.
  const [answering, setAnswering] = useState<string | null>(null);
  const answeringQuestion = questions.find((q) => q.id === answering);
  // Clic su "Risposta da applicare · copia prompt" nel testo: copia la richiesta per Claude.
  const copyAnswersPrompt = async (event: React.MouseEvent) => {
    const answer = (event.target as HTMLElement).closest<HTMLElement>("[data-answer-question]");
    if (answer) return setAnswering(answer.dataset.answerQuestion!);
    const button = (event.target as HTMLElement).closest<HTMLElement>("[data-copy-prompt]");
    if (!button) return;
    const prompt = button.dataset.copyPrompt!;
    // Senza permesso sugli appunti (browser o pagina non sicura) il testo si copia a mano.
    const ok = await navigator.clipboard.writeText(prompt).then(
      () => true,
      () => false,
    );
    if (!ok) return window.prompt("Copia il prompt e incollalo in Claude:", prompt);
    const label = button.textContent;
    button.textContent = "Prompt copiato";
    setTimeout(() => (button.textContent = label), 1500);
  };
  // Porta un elemento del testo appena sotto l'intestazione fissa (alta quanto il titolo va a capo)
  // e, in modifica, sotto la barra dell'editor.
  const scrollToElement = (element: HTMLElement) => {
    const toolbar = editorRootRef.current?.querySelector<HTMLElement>("[data-editor-toolbar]")?.offsetHeight ?? 0;
    const line = (headerRef.current?.offsetHeight ?? 0) + (isEditing ? toolbar + 4 : 0);
    window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - line - 16, behavior: "smooth" });
  };
  // Porta alla domanda e la fa lampeggiare per un attimo. Nell'editor è il suo titolo "D3 · …".
  const goToQuestion = (event: React.MouseEvent, id: string) => {
    const target =
      contentRef.current?.querySelector<HTMLElement>(`#${id}`) ??
      [...(editorRootRef.current?.querySelectorAll<HTMLElement>(":is(h2, h3, h4, h5, h6)") ?? [])].find((h) =>
        (h.textContent ?? "").toLowerCase().startsWith(`${id} ·`),
      );
    if (!target) return;
    event.preventDefault();
    // Nell'editor il "❓ Da chiarire" è un blocco a sé subito prima del titolo: si scorre a quello.
    const note = target.previousElementSibling as HTMLElement | null;
    scrollToElement(isEditing && note?.textContent?.trimStart().startsWith("❓") ? note : target);
    if (!isEditing) history.replaceState(null, "", `#${id}`);
    // Velo e bordo sottile nel colore dello stato della domanda, come il suo riquadro e il pallino.
    const question = questions.find((q) => q.id.toLowerCase() === id);
    const color = QUESTION_COLOR[question ? stateOf(question) : "aperta"];
    const tint = (percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
    // Stessa forma dei riquadri (rounded-md).
    const borderRadius = "var(--radius-md)";
    target.animate(
      [
        { backgroundColor: tint(15), boxShadow: `0 0 0 2px ${tint(70)}`, borderRadius },
        { backgroundColor: "transparent", boxShadow: "0 0 0 2px transparent", borderRadius },
      ],
      { duration: 1800, delay: 300, easing: "ease-in" },
    );
  };

  // Porta all'n-esimo punto risolto e lo fa lampeggiare in verde, come le domande. In lettura è il
  // blocco dell'etichetta n-esima; nell'editor il blocco più interno con la traccia n-esima.
  const goToTrace = (event: React.MouseEvent, index: number) => {
    event.preventDefault();
    const target = isEditing
      ? [...(editorRootRef.current?.querySelectorAll<HTMLElement>("li, p, td, th") ?? [])]
          .filter((b) => b.querySelector("li, p") === null)
          .flatMap((b) => Array<HTMLElement>((b.textContent ?? "").match(/→\s*(?:risolto da|aggiornato su indicazione utente)/gi)?.length ?? 0).fill(b))[index]
      : contentRef.current?.querySelectorAll<HTMLElement>("[data-trace]")[index]?.closest<HTMLElement>("[data-trace-block]");
    if (!target) return;
    scrollToElement(target);
    const tint = (percent: number) => `color-mix(in srgb, var(--state-approved-border) ${percent}%, transparent)`;
    const borderRadius = "var(--radius-md)";
    target.animate(
      [
        { backgroundColor: tint(15), boxShadow: `0 0 0 2px ${tint(70)}`, borderRadius },
        { backgroundColor: "transparent", boxShadow: "0 0 0 2px transparent", borderRadius },
      ],
      { duration: 1800, delay: 300, easing: "ease-in" },
    );
  };

  // Tornando in lettura (Annulla, o pagina rimontata dopo Salva): stesso blocco nello stesso punto.
  useLayoutEffect(() => {
    const anchor = isEditing ? null : takeAnchor(props.path);
    if (anchor) restoreAnchor(readBlocks(contentRef.current), anchor);
  }, [isEditing, props.path]);

  // Altezza dell'intestazione fissa in --doc-header-h: la barra dell'editor si ancora subito sotto.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const observer = new ResizeObserver(() =>
      header.parentElement!.style.setProperty("--doc-header-h", `${header.offsetHeight}px`),
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  // Domande e "In questa pagina", nel pannello fisso e in quello che si apre dalla colonnina.
  const sidePanel = (action: ReactNode) => (
    <>
      {questions.length > 0 && (
        <>
          <GroupTitle
            label="Domande"
            count={questions.length}
            open={openGroups.domande}
            onToggle={() => toggleGroup("domande")}
            action={action}
          />
          {openGroups.domande && (
            <ul className="flex flex-col gap-0.5 text-sm">
              {questions.map((q) => (
                <li key={q.id}>
                  <a
                    href={`#${q.id.toLowerCase()}`}
                    onClick={(e) => goToQuestion(e, q.id.toLowerCase())}
                    title={QUESTION_STATUS_LABEL[stateOf(q)]}
                    className="flex items-center gap-2 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <span aria-hidden className={cn("size-2 shrink-0 rounded-full", QUESTION_DOT[stateOf(q)])} />
                    <span className="truncate">
                      {q.id} · {q.title}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {traces.length > 0 && (
        <>
          <GroupTitle
            label="Risolte"
            count={resolvedGroups.length + userUpdates.length}
            open={openGroups.risolte}
            onToggle={() => toggleGroup("risolte")}
            action={questions.length === 0 && action}
          />
          {openGroups.risolte && (
            <ul className="flex flex-col gap-0.5 text-sm">
              {/* Una riga per D con domanda → risposta: porta al primo punto, la freccia apre gli altri. */}
              {resolvedGroups.map((g) => {
                const key = g.ids.join(", ");
                const label = g.ids.map((id) => resolvedLabel(id, register.get(id))).join(", ");
                const open = openResolved.includes(key);
                return (
                  <li key={key}>
                    <div className="flex items-center">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-label={open ? "Nascondi i punti cambiati" : "Mostra i punti cambiati"}
                        title={`${g.points.length} ${g.points.length === 1 ? "punto cambiato" : "punti cambiati"}`}
                        onClick={() => setOpenResolved(open ? openResolved.filter((k) => k !== key) : [...openResolved, key])}
                        className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                      >
                        <ChevronRight aria-hidden className={cn("size-4 transition-transform", open && "rotate-90")} />
                      </button>
                      <a
                        href="#"
                        onClick={(e) => goToTrace(e, g.points[0].index)}
                        title={label}
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--state-approved-border)" />
                        <span className="truncate">{label}</span>
                      </a>
                    </div>
                    {open && (
                      <ul className="ml-5 flex flex-col gap-0.5">
                        {g.points.map((p) => (
                          <li key={p.index}>
                            <a
                              href="#"
                              onClick={(e) => goToTrace(e, p.index)}
                              title={p.text}
                              className="block truncate rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              {p.text}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
              {userUpdates.map((u) => (
                <li key={u.index}>
                  <a
                    href="#"
                    onClick={(e) => goToTrace(e, u.index)}
                    title={u.text}
                    className="ml-5 flex items-center gap-2 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--state-approved-border)" />
                    <span className="truncate">Indicazione utente · {u.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <GroupTitle
        label="In questa pagina"
        open={openGroups.indice}
        onToggle={() => toggleGroup("indice")}
        action={questions.length === 0 && traces.length === 0 && action}
      />
      {openGroups.indice && <DocumentOutline containerRef={isEditing ? editorRootRef : contentRef} scrollTo={scrollToElement} />}
    </>
  );

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Da 2xl: sotto, con la barra laterale e il pannello di destra, toglierebbe troppa larghezza al testo. */}
      <nav aria-label="Documenti del progetto" className="hidden w-56 shrink-0 2xl:block">
        <div className="sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto">{props.tree}</div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <header ref={headerRef} className="sticky top-0 z-20 -mx-2 flex flex-col gap-1 border-b bg-background px-2 pt-2 pb-3">
          {props.breadcrumb}
          {/* In modifica il titolo è già la prima riga dell'editor: qui non si ripete. */}
          <div className={cn("flex flex-wrap items-start gap-x-3 gap-y-2", isEditing && props.hideFirstHeading && "sr-only")}>
            <h1 className="min-w-0 flex-1 basis-80 text-2xl font-semibold">{props.title}</h1>
            {props.help}
            {/* In modifica nota, Annulla e Salva stanno nella barra dell'editor. */}
            {!isEditing && (
              <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">
                  <Button
                    variant={showHistory ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => {
                      if (viewingVersion) router.push(pathname);
                      setHistoryOpen(!historyOpen);
                    }}
                  >
                    <History />
                    Cronologia
                  </Button>
                  {!props.versionView && props.sinceReviewHref && (
                    <Link href={props.sinceReviewHref} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                      <GitCompareArrows />
                      Cosa è cambiato dall&apos;ultima revisione
                    </Link>
                  )}
                  {!props.versionView && props.claudeMenu}
                  {!props.versionView && props.more && (
                    <DocumentMoreMenu
                      {...props.more}
                      onDetails={hasFront && props.body !== null ? () => setDetailsOpen(true) : null}
                    />
                  )}
                  {!props.versionView && props.productReview}
                  {!props.versionView && props.body !== null && props.inFlow && (
                    <ApprovalActions
                      projectId={props.projectId}
                      path={props.path}
                      lastCommitId={props.lastCommitId}
                      state={state}
                      canEdit={props.canEdit}
                      canApprove={props.canApprove}
                      gate={props.gate}
                      questions={{
                        open: questions.filter((q) => ["aperta", "da_correggere"].includes(stateOf(q))).length,
                        toApply: questions.filter((q) => stateOf(q) === "da_applicare").length,
                      }}
                    />
                  )}
                  {props.canEdit && !props.versionView && (
                    <Button size="sm" onClick={() => startEditing(null)}>
                      <Pencil />
                      Modifica testo
                    </Button>
                  )}
              </div>
            )}
          </div>
          {(hasFront || meta.length > 0) && !isEditing && (
            <div
              // Su una versione della Cronologia questi restano i dati del testo attuale: attenuati.
              title={viewingVersion ? "Dati del testo attuale" : undefined}
              className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 pt-1", viewingVersion && "opacity-60")}
            >
              {hasFront && props.inFlow && (
                <dl className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {/* Il badge dice già che è lo stato: l'etichetta resta solo per i lettori di schermo. */}
                  <div>
                    <dt className="sr-only">Stato</dt>
                    <dd>
                      <DocumentStateBadge state={state} />
                    </dd>
                  </div>
                  <Property label="Owner">{owner || <span className="text-muted-foreground">—</span>}</Property>
                  {/* Scadenza e approvazione solo quando dicono qualcosa. */}
                  {deadline && (
                    <Property label="Scadenza">
                      <span className={cn(overdue && "font-medium text-destructive")}>
                        {formatDate(deadline)}
                        {overdue && " · scaduta"}
                      </span>
                    </Property>
                  )}
                  {(approval || state === "Completo") && (
                    <Property label="Approvazione">
                      {approval ?? <span className="text-muted-foreground">In attesa di {props.gate.approver}</span>}
                    </Property>
                  )}
                  {/* Copia su Teams: c'è ed è aggiornata, è vecchia, o si può pubblicare e non c'è ancora. */}
                  {props.more?.publication ? (
                    <Property label="Teams">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className={cn(
                            "size-2 rounded-full",
                            props.more.publication.outdated ? "bg-(--state-progress-border)" : "bg-(--state-approved-border)",
                          )}
                        />
                        {props.more.publication.outdated
                          ? "Da ripubblicare"
                          : `Pubblicato il ${shortDate.format(new Date(props.more.publication.published_at))}`}
                      </span>
                    </Property>
                  ) : (
                    props.more?.publish && (
                      <Property label="Teams">
                        <span className="text-muted-foreground">Non pubblicato</span>
                      </Property>
                    )
                  )}
                  {questions.length + resolved > 0 && (
                    <Property label="Domande">
                      <a
                        href={firstQuestion ? `#${firstQuestion}` : "#"}
                        onClick={(e) => (firstQuestion ? goToQuestion(e, firstQuestion) : goToTrace(e, traces.findIndex((t) => t.kind === "risolta")))}
                        className="hover:underline"
                      >
                        {questionSummary}
                      </a>
                    </Property>
                  )}
                </dl>
              )}
              {meta.length > 0 && <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p>}
            </div>
          )}
        </header>

        {hasFront && props.body !== null && (
          <DocumentDetails
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
            projectId={props.projectId}
            path={props.path}
            lastCommitId={props.lastCommitId}
            frontMatterSource={props.frontMatterSource!}
            body={props.body}
            front={front}
            canApprove={props.canApprove}
            readOnlyReason={
              !props.canEdit
                ? "Non hai i permessi per modificare questo documento."
                : isEditing
                  ? "Stai modificando il testo: salvalo o annulla per cambiare i dettagli."
                  : null
            }
          />
        )}

        {props.frontMatterError && (
          <Alert variant="destructive">
            <AlertTitle>Frontespizio non valido</AlertTitle>
            <AlertDescription>
              Il YAML tra le due righe «---» in testa al file non si legge, quindi stato e dettagli non sono
              disponibili e il documento non si può modificare qui. Correggilo su GitLab o nella copia locale.
              <code className="mt-1 block font-mono text-xs whitespace-pre-wrap">{props.frontMatterError}</code>
            </AlertDescription>
          </Alert>
        )}

        {props.outcome && !isEditing && (
          <Alert>
            <AlertTitle>
              {props.outcome.esito === "approvato" ? "Documento approvato." : "Modifiche richieste."}
            </AlertTitle>
            <AlertDescription>
              {props.outcome.next ? (
                <span>
                  Prossimo da approvare:{" "}
                  <Link href={props.outcome.next.href} className="font-medium text-foreground hover:underline">
                    {props.outcome.next.title} · {props.outcome.next.project} →
                  </Link>
                </span>
              ) : (
                <span>
                  Non hai altri documenti da approvare.{" "}
                  <Link href="/approvazioni" className="text-foreground hover:underline">
                    Vai alle Approvazioni
                  </Link>
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {props.changesRequested && !props.versionView && (
          <Alert>
            <AlertTitle>
              Modifiche richieste da {props.changesRequested.by} il {props.changesRequested.at}
            </AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-2">
              <span className="whitespace-pre-wrap text-foreground">
                {props.changesRequested.reason || "Nessun motivo indicato."}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {props.changesRequested.prompt && props.canEdit && (
                  <CopyPromptButton prompt={props.changesRequested.prompt} variant="ghost" />
                )}
                {props.changesRequested.sinceHref && (
                  <Link href={props.changesRequested.sinceHref} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    <GitCompareArrows />
                    Cosa è cambiato da allora
                  </Link>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {isEditing && state === "Approvato" && (
          <Alert>
            <AlertTitle>Il documento è Approvato</AlertTitle>
            <AlertDescription>
              Salvando una modifica al testo il documento torna In corso e va approvato di nuovo.
            </AlertDescription>
          </Alert>
        )}

        {result && (
          <Alert variant="destructive">
            <AlertTitle>{result.error}</AlertTitle>
            {result.conflict && (
              <AlertDescription className="flex flex-col items-start gap-2">
                Le tue modifiche sono conservate in questo browser: ricarica la pagina e scegli «Modifica con la
                mia bozza a fianco».
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    leaving.current = true;
                    window.location.reload();
                  }}
                >
                  Ricarica
                </Button>
              </AlertDescription>
            )}
          </Alert>
        )}

        {draft && !isEditing && props.canEdit && !props.versionView && (
          <Alert>
            <AlertTitle>Hai una bozza non salvata del {dateTimeFormat.format(new Date(draft.savedAt))}</AlertTitle>
            {draft.baseCommit === props.lastCommitId ? (
              <AlertDescription className="flex gap-2">
                <Button size="sm" onClick={() => startEditing(draft)}>
                  Riprendi la bozza
                </Button>
                <Button size="sm" variant="ghost" onClick={clearDraft}>
                  Scarta
                </Button>
              </AlertDescription>
            ) : (
              <AlertDescription className="flex flex-col items-start gap-2">
                Nel frattempo qualcuno ha salvato una versione nuova. Apri la versione nuova: accanto
                all&apos;editor trovi le parti che avevi cambiato, da riportare dove servono.
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => startFromStaleDraft(draft)}>
                    Modifica con la mia bozza a fianco
                  </Button>
                  <Button size="sm" variant="ghost" onClick={clearDraft}>
                    Scarta
                  </Button>
                </div>
              </AlertDescription>
            )}
          </Alert>
        )}

        {isEditing && mine && (
          <Alert>
            <AlertTitle>Le tue modifiche nella bozza</AlertTitle>
            <AlertDescription className="flex w-full flex-col gap-2">
              {mine.length === 0 && "Nessuna differenza da riportare."}
              {mine.map((block, i) => (
                <div key={i} className="rounded-md border p-2 text-foreground">
                  <Markdown>{block}</Markdown>
                </div>
              ))}
            </AlertDescription>
          </Alert>
        )}

        {/* overflow-visible: con overflow-hidden la barra dell'editor non resterebbe ancorata */}
        <Card className="overflow-visible">
          <CardContent>
            {props.versionView ?? (
              <>
              {mountEditor && (
                <div ref={editorRootRef} className={cn(!editorReady && "hidden")}>
                  <MilkdownEditor
                    initial={originalBody}
                    draft={resume}
                    actions={
                      <>
                        {dirty && <span className="text-xs text-muted-foreground">Modifiche non salvate</span>}
                        <Input
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Nota (facoltativa)"
                          aria-label="Nota sulla modifica"
                          maxLength={200}
                          className="h-8 w-48"
                        />
                        <Button variant="ghost" size="sm" onClick={cancel} disabled={pending}>
                          Annulla
                        </Button>
                        <Button size="sm" onClick={save} disabled={pending || !dirty} title="Ctrl+S">
                          {pending ? "Salvataggio…" : "Salva"}
                        </Button>
                      </>
                    }
                    onReady={(baseline, read, focusAt) => {
                      editor.current = { baseline, read };
                      // La lettura è ancora in vista: il punto si prende adesso, poi lettura ed editor si
                      // scambiano e il blocco torna dov'era prima che lo schermo si ridisegni.
                      const block = enterBlock.current;
                      const anchor = block?.isConnected
                        ? anchorOf({ element: block, index: Number(block.dataset.block) })
                        : captureAnchor(readBlocks(contentRef.current), visibleLine(false));
                      flushSync(() => {
                        setBodyDirty(read() !== baseline);
                        setEditorReady(true);
                      });
                      // In cima alla pagina non si può scorrere più su: lo spazio che manca va sopra l'editor.
                      const missing = anchor ? restoreAnchor(editorBlocks(editorRootRef.current), anchor) : 0;
                      if (missing > 0 && editorRootRef.current) editorRootRef.current.style.paddingTop = `${missing}px`;
                      // Il cursore dopo il primo disegno: prima l'editor non sa ancora dove sono i caratteri.
                      const point = caret.current;
                      if (point) requestAnimationFrame(() => focusAt(point.x, point.y));
                      enterBlock.current = null;
                      caret.current = null;
                    }}
                    onChange={(markdown) => {
                      if (!editor.current) return;
                      setBodyDirty(markdown !== editor.current.baseline);
                      storeDraft(markdown);
                    }}
                  />
                </div>
              )}
              {!(mountEditor && editorReady) && (
                <div
                  ref={contentRef}
                  className={cn(props.hideFirstHeading && "[&>h1:first-child]:hidden")}
                  onClick={copyAnswersPrompt}
                  onDoubleClick={(e) => {
                    const target = e.target as HTMLElement;
                    const block = target.closest<HTMLElement>("[data-block]");
                    if (!props.canEdit || !block || target.closest("[data-copy-prompt], [data-answer-question]")) return;
                    window.getSelection()?.removeAllRanges();
                    startEditing(null, { x: e.clientX, y: e.clientY, block });
                  }}
                >
                  {props.readView}
                </div>
              )}
              </>
            )}
          </CardContent>
        </Card>

      </div>

      {/* A destra: domande e indice delle sezioni (anche in modifica, così il testo non cambia
          larghezza) o la cronologia. Ridotto (o tra lg e xl) resta una colonnina di trattini che si
          apre al passaggio del mouse, sopra il testo. */}
      {showHistory ? (
        <aside className="w-full shrink-0 lg:w-72">
          <div className="sticky top-8 flex max-h-[calc(100vh-4rem)] flex-col gap-3 overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Cronologia</h2>
              <Button variant="ghost" size="icon-sm" aria-label="Chiudi la cronologia"
                onClick={() => {
                  if (viewingVersion) router.push(pathname);
                  setHistoryOpen(false);
                }}
              >
                <X />
              </Button>
            </div>
            {props.history}
          </div>
        </aside>
      ) : (
        <aside className={cn("hidden shrink-0 lg:block", collapsed ? "w-6" : "w-6 xl:w-72")}>
          {!collapsed && (
            <div className="sticky top-8 hidden max-h-[calc(100vh-4rem)] flex-col gap-3 overflow-y-auto xl:flex">
              {sidePanel(
                <Button variant="ghost" size="icon-sm" aria-label="Riduci il pannello" title="Riduci il pannello" onClick={() => toggleCollapsed(true)}>
                  <PanelRightClose />
                </Button>,
              )}
            </div>
          )}
          <div className={cn("group sticky top-8 z-30", !collapsed && "xl:hidden")}>
            <div className="flex max-h-[calc(100vh-4rem)] flex-col items-end gap-4 overflow-hidden py-2">
              {questions.length > 0 && (
                <ul className="flex flex-col items-end gap-2">
                  {questions.map((q) => (
                    <li key={q.id} className={cn("block h-0.5 w-4 rounded-full", QUESTION_DOT[stateOf(q)])} />
                  ))}
                </ul>
              )}
              {traces.length > 0 && (
                <ul className="flex flex-col items-end gap-2">
                  {traces.map((_, i) => (
                    <li key={i} className="block h-0.5 w-4 rounded-full bg-(--state-approved-border)" />
                  ))}
                </ul>
              )}
              <DocumentOutline compact containerRef={isEditing ? editorRootRef : contentRef} scrollTo={scrollToElement} />
            </div>
            <div className="invisible absolute top-0 right-0 z-30 flex max-h-[calc(100vh-4rem)] w-72 flex-col gap-3 overflow-y-auto rounded-lg border bg-popover p-3 opacity-0 shadow-lg transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
              // Dopo il clic su una voce il pannello si chiude appena il mouse esce (il focus lo terrebbe aperto).
              onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
            >
              {sidePanel(
                <Button variant="ghost" size="icon-sm" aria-label="Fissa il pannello" title="Fissa il pannello" className="hidden xl:inline-flex" onClick={() => toggleCollapsed(false)}>
                  <PanelRightOpen />
                </Button>,
              )}
            </div>
          </div>
        </aside>
      )}
      {answeringQuestion && (
        <AnswerQuestionDialog
          projectId={props.projectId}
          path={props.path}
          lastCommitId={props.lastCommitId}
          question={answeringQuestion}
          options={optionsOf(props.body ?? "", answeringQuestion.id)}
          ai={props.ai}
          onClose={() => setAnswering(null)}
        />
      )}
    </div>
  );
}
