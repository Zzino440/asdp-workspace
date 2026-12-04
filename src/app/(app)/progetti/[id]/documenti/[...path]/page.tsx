import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, Download, Sheet } from "lucide-react";
import { cn } from "cn";
import { AskClaudeMenu } from "../ask-claude-menu";
import { CompareSelect } from "../compare-select";
import { DocumentWorkspace } from "../document-workspace";
import { MarkSeen } from "../mark-seen";
import { IceScrumSend } from "../../icescrum-send";
import { RememberIntervention } from "../../remember-intervention";
import { ContentSkeleton, HeaderSkeleton } from "@/components/skeletons";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { aiEnabled } from "@/lib/ai";
import { attachmentParent, parseCsv } from "@/lib/attachments";
import { documentLevel, listDocuments, listReviews, listToApprove, listVersions, readDocument, readVersion } from "@/lib/documents";
import { phaseFolderName, publicationStatus } from "@/lib/documents/publish";
import { SUPPORT_FOLDER, SUPPORT_TYPE } from "@/lib/document-type";
import { gateFor } from "@/lib/gates";
import { guidaHrefForType } from "@/lib/guida";
import { icescrumEnabled } from "@/lib/icescrum";
import { PageHelp } from "@/components/page-help";
import { FRONT_MATTER_LABELS, PHASES } from "@/lib/labels";
import { type BlockDiff, diffBlocks } from "@/lib/markdown-splice";
import { documentStatus, isDone } from "@/lib/document-status";
import { productReviewDue } from "@/lib/percorso";
import { loadPathInput } from "@/lib/project-steps";
import { meetingsIn } from "@/lib/meeting-file";
import { microsoftEnabled } from "@/lib/microsoft";
import { answersPrompt, changesPrompt, coherencePrompt, reviewPrompt, stepPrompt } from "@/lib/prompts";
import { questionsOf, resolvedOf, statusOf } from "@/lib/questions";
import { ProductReview } from "../product-review";
import { RestoreVersion } from "../restore-version";
import { createClient } from "@/lib/supabase/server";
import { featureOf } from "@/lib/features";
import { interventionCookie, interventionLabel, pickIntervention } from "@/lib/interventions";

// Titolo della scheda del browser: titolo del documento (dall'indice) e codice del progetto.
export async function generateMetadata({ params }: PageProps<"/progetti/[id]/documenti/[...path]">) {
  const { id, path } = await params;
  const filePath = path.map(decodeURIComponent).join("/");
  const { data } = await (await createClient())
    .from("documents")
    .select("titolo:front_matter->>titolo, projects(code)")
    .eq("project_id", id)
    .eq("path", filePath)
    .maybeSingle();
  const code = (data?.projects as unknown as { code: string } | null)?.code;
  return { title: [data?.titolo || filePath.split("/").pop(), code].filter(Boolean).join(" · ") };
}

// L'invio del backlog a iceScrum (azione lanciata da questa pagina) fa un centinaio di chiamate in fila.
export const maxDuration = 300;

export default function DocumentoPage({ params, searchParams }: PageProps<"/progetti/[id]/documenti/[...path]">) {
  return (
    <Suspense fallback={<div className="flex flex-col gap-6"><HeaderSkeleton /><ContentSkeleton /></div>}>
      <DocumentView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const VIA_LABELS = { app: "App", mcp: "MCP", git: "Git" };
// Versioni della Cronologia che sono un passo del flusso di approvazione.
const REVIEW_LABELS = { complete: "Completo", approve: "Approvato", request_changes: "Modifiche richieste", revoke: "Revocato" };
const dateFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short" });

// Pallino di stato nell'albero (token --state-* di DESIGN.md).
const STATE_DOT: Record<string, string> = {
  "Da fare": "bg-(--state-todo-border)",
  "In corso": "bg-(--state-progress-border)",
  Completo: "bg-(--state-complete-border)",
  Approvato: "bg-(--state-approved-border)",
};

// File collegati (stesso nome del documento, es. il CSV del backlog; non la cartella Allegati): etichetta e spiegazione.
const isBacklogCsv = (path: string, type: string | null) => type === "T4.1" && path.endsWith(".csv");
const attachmentLabel = (path: string, type: string | null) =>
  isBacklogCsv(path, type) ? "Tabella US (CSV)" : path.split("/").pop()!;
const attachmentHint = (path: string, type: string | null) =>
  isBacklogCsv(path, type)
    ? "Tabella delle User Story per l'import in iceScrum, scritta dalla skill insieme al documento."
    : "File scritto dalla skill insieme al documento.";

type DocType = {
  code: string;
  name: string;
  phase: number | null;
  sort_order: number;
  per_feature: boolean;
  skill_name: string | null;
  scope: string;
};

async function DocumentView({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; path: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id, path }, query] = await Promise.all([params, searchParams]);
  const filePath = path.map(decodeURIComponent).join("/");
  const supabase = await createClient();
  const [document, versions, documents, { data: typeRows }, { data: project }, { data: interventionRows }, jar] = await Promise.all([
    readDocument(supabase, id, filePath),
    listVersions(supabase, id, filePath),
    listDocuments(supabase, id),
    supabase.from("document_types").select("code, name, phase, sort_order, per_feature, skill_name, scope").order("sort_order"),
    supabase.from("projects").select("name, code, docs_root").eq("id", id).maybeSingle(),
    supabase.from("interventions").select("code, name, status").eq("project_id", id),
    cookies(),
  ]);
  if (!document) notFound();
  // «Invia a iceScrum»: solo sul CSV del backlog, con l'integrazione accesa, per admin o PM del progetto.
  const backlogCsv = isBacklogCsv(document.path, document.documentType);
  const [level, publication, { data: locations }, reviews, ai, canSendBacklog] = await Promise.all([
    documentLevel(supabase, id, document.documentType),
    publicationStatus(supabase, id, document.path, document.lastCommitId),
    supabase.from("project_file_locations").select("id, label").eq("project_id", id).order("created_at"),
    // Passi del flusso di approvazione, dal più recente: il primo dice se ci sono modifiche richieste
    // (documentStatus, la stessa regola del Percorso); tutti, le etichette della Cronologia.
    listReviews(supabase, id, document.path),
    aiEnabled(supabase),
    backlogCsv
      ? Promise.all([
          icescrumEnabled(supabase),
          supabase.rpc("is_admin"),
          supabase.rpc("has_project_role", { p_project_id: id, p_roles: ["pm"] }),
        ]).then(([enabled, admin, pm]) => enabled && Boolean(admin.data || pm.data))
      : false,
  ]);
  const lastReview = reviews[0];
  const reviewOf = new Map(reviews.map((r) => [r.commit_id as string, r.kind as keyof typeof REVIEW_LABELS]));
  // Dopo Approva o Richiedi modifiche (?esito=…): il prossimo documento della coda.
  const esito = query.esito === "approvato" || query.esito === "modifiche" ? query.esito : null;
  const next = esito
    ? (await listToApprove(supabase)).find((d) => !(d.project_id === id && d.path === document.path))
    : undefined;
  const types = (typeRows ?? []) as DocType[];
  const type = types.find((t) => t.code === document.documentType) ?? null;
  // Intervento del documento, mostrato quando il progetto ne ha più di uno.
  const intervention = documents.find((d) => d.path === document.path)?.intervention ?? null;
  const manyInterventions = documents.some((d) => d.intervention && d.intervention !== "I01");
  // Albero: l'intervento del documento (per un documento di prodotto l'ultimo guardato, poi il default),
  // con la stessa regola del Percorso; si mostrano i suoi documenti e quelli di prodotto.
  const interventions = interventionRows ?? [];
  const treeIntervention = pickIntervention(interventions, intervention, jar.get(interventionCookie(id))?.value);
  const treeDocuments = treeIntervention
    ? documents.filter((d) => !d.intervention || d.intervention === treeIntervention.code)
    : documents;
  const reviewIn =
    type?.scope === "prodotto" && level === "approve" && isDone({ state: String(document.frontMatter.stato ?? "") })
      ? productReviewDue(await loadPathInput(supabase, id), document.path)
      : [];
  const docState = String(document.frontMatter.stato ?? "");
  const status = documentStatus({
    state: docState,
    deadline: null,
    typeCode: document.documentType,
    hasSkill: Boolean(type?.skill_name),
    isMarkdown: document.body !== null,
    frontMatterError: document.frontMatterError,
    level,
    lastReview,
  });
  const { inFlow, canEdit } = status;

  const hrefOf = (p: string) => `/progetti/${id}/documenti/${p.split("/").map(encodeURIComponent).join("/")}`;
  const baseHref = hrefOf(document.path);
  // T1.4: i punti aperti sono le D[N] dei Requisiti Consolidati dello stesso intervento, che si
  // rispondono solo lì: qui un link a quelle.
  const consolidated =
    document.documentType === "T1.4"
      ? documents.find((d) => d.document_type === "P1.3" && d.intervention === intervention)
      : undefined;
  const consolidatedQuestions = Array.isArray(consolidated?.questions) ? consolidated.questions.length : 0;
  const selectedIndex = versions?.findIndex((v) => v.id === query.v) ?? -1;
  // ?da=…: versione più vecchia con cui confrontare quella aperta (di base la precedente).
  const fromIndex = versions?.findIndex((v) => v.id === query.da) ?? -1;
  const versionView =
    versions && selectedIndex >= 0 ? (
      <VersionView
        projectId={id}
        filePath={filePath}
        versions={versions}
        index={selectedIndex}
        compareIndex={fromIndex > selectedIndex ? fromIndex : selectedIndex + 1}
        reviewOf={reviewOf}
        showText={query.vista === "testo"}
        baseHref={baseHref}
        restore={canEdit ? { lastCommitId: document.lastCommitId, approved: document.frontMatter.stato === "Approvato" } : null}
      />
    ) : null;
  // Ultima decisione di chi approva (approvato o modifiche richieste) che è ancora nella Cronologia
  // e non è la versione attuale: da lì si legge «cosa è cambiato dall'ultima revisione».
  const lastDecision = reviews.find((r) => r.kind === "approve" || r.kind === "request_changes");
  const sinceReviewHref =
    lastDecision && (versions?.findIndex((v) => v.id === lastDecision.commit_id) ?? -1) > 0
      ? `${baseHref}?v=${versions![0].id}&da=${lastDecision.commit_id}`
      : null;

  // File collegati a questo documento e, se questo è un file collegato, il documento a cui appartiene.
  const paths = documents.map((d) => d.path);
  const parentPath = attachmentParent(document.path, paths);
  const parent = parentPath ? documents.find((d) => d.path === parentPath) : undefined;
  const attachments = documents.filter((d) => attachmentParent(d.path, paths) === document.path);
  const currentPath = parentPath ?? document.path;
  const fileName = document.path.split("/").pop()!;

  // Titolo: frontespizio, poi il primo titolo del testo, poi il nome del tipo; per i file non Markdown il nome del file.
  const firstHeading = /^# +(.+?)\s*$/m.exec((document.body ?? "").trimStart().split("\n")[0] ?? "")?.[1] ?? null;
  const title =
    document.body === null ? fileName : String(document.frontMatter.titolo || firstHeading || type?.name || fileName);
  const latest = versions?.[0];

  // Pubblica su Teams: documento Approvato, livello approve, funzione Microsoft attiva e cartella collegata.
  // Flusso ASDP (stato, approvazione, gate, D[N]) solo per i tipi con una skill: allegati, file di
  // supporto, file non riconosciuti e file non Markdown (es. il CSV del backlog) si leggono e si modificano e basta.
  const support = document.documentType === SUPPORT_TYPE;
  // Cartella del file dentro supporto/ ("note/riunioni"), per tornare lì dalla scheda File.
  const supportFolder = support
    ? document.path.slice(document.path.indexOf(SUPPORT_FOLDER) + SUPPORT_FOLDER.length, document.path.lastIndexOf("/") + 1).replace(/\/$/, "")
    : "";
  const canPublish =
    inFlow && microsoftEnabled() && level === "approve" && document.frontMatter.stato === "Approvato" && (locations ?? []).length > 0;
  const isMarkdown = document.body !== null;

  // «Chiedi a Claude»: le richieste che hanno senso per lo stato del documento e i permessi.
  const gate = gateFor(document.documentType);
  const changesReason = status.changesRequested?.reason ?? null;
  const promptDoc = { name: type?.name ?? "", skill: type?.skill_name ?? "", docPath: document.path };
  const claudeItems =
    inFlow && project
      ? [
          canEdit &&
            changesReason !== null && {
              label: "Applica le modifiche richieste",
              hint: "Parte dal motivo di chi approva",
              prompt: changesPrompt(project, promptDoc, changesReason),
            },
          status.answerable &&
            questionsOf(document.body ?? "").some((q) => statusOf(q) === "da_applicare") && {
              label: "Applica le risposte alle domande",
              hint: "Le D[N] con una risposta spuntata",
              prompt: answersPrompt(project, promptDoc),
            },
          canEdit &&
            (docState === "Da fare" || docState === "In corso") && {
              label: "Porta a Completo",
              hint: "Controlla cosa manca e aggiorna il documento",
              prompt: stepPrompt(
                {
                  code: project.code,
                  nature: "",
                  teams: (locations ?? []).length > 0,
                  meetings: meetingsIn(documents.map((d) => d.path), project.docs_root),
                },
                { code: type!.code, name: type!.name, skill: type!.skill_name!, feature: null, docPath: document.path },
              ),
            },
          status.canApprove &&
            docState === "Completo" && {
              label: "Prepara la revisione",
              hint: "Esito voce per voce della checklist del gate",
              prompt: reviewPrompt(project, promptDoc, gate),
            },
          // Il Kickoff Pack parte dai documenti di pre-vendita: non cita documenti ASDP a monte.
          !!type &&
            type.code !== "T0.1a" && {
              label: "Controlla la coerenza",
              hint: "Discordanze con i documenti a monte",
              prompt: coherencePrompt(
                {
                  code: project.code,
                  intervention: (manyInterventions && (interventionRows ?? []).find((i) => i.code === intervention)) || null,
                },
                promptDoc,
              ),
            },
        ].filter((item) => item !== false)
      : [];

  const docTitle = (d: (typeof documents)[number]) =>
    String(d.front_matter?.titolo || (types.find((t) => t.code === d.document_type && !t.per_feature)?.name ?? d.path.split("/").pop()));
  // Albero: nei passi solo i Markdown; i file collegati stanno nella pagina del loro documento, gli
  // altri file non Markdown di un passo tra gli altri file (come nella mappa del progetto).
  const otherFiles = documents.filter(
    (d) =>
      attachmentParent(d.path, paths) === null &&
      (!types.some((t) => t.code === d.document_type) ||
        (!d.path.endsWith(".md") && types.some((t) => t.code === d.document_type && t.phase !== null))),
  );

  return (
    <>
    <MarkSeen projectId={id} path={document.path} />
    {intervention && <RememberIntervention projectId={id} code={intervention} />}
    <DocumentWorkspace
      key={document.lastCommitId}
      projectId={id}
      path={document.path}
      title={title}
      help={<PageHelp page="documento" />}
      hideFirstHeading={firstHeading !== null && title.startsWith(firstHeading)}
      frontMatterSource={document.frontMatterSource}
      frontMatterError={document.frontMatterError}
      body={document.body}
      lastCommitId={document.lastCommitId}
      canEdit={canEdit}
      ai={ai}
      canApprove={status.canApprove}
      inFlow={inFlow}
      gate={gateFor(document.documentType)}
      changesRequested={
        status.changesRequested
          ? {
              by: status.changesRequested.by,
              reason: status.changesRequested.reason,
              at: dateFormat.format(new Date(status.changesRequested.at)),
              sinceHref: sinceReviewHref,
              prompt:
                project && type?.skill_name
                  ? changesPrompt(project, { name: type.name, skill: type.skill_name, docPath: document.path }, status.changesRequested.reason)
                  : null,
            }
          : null
      }
      sinceReviewHref={status.canApprove && docState === "Completo" ? sinceReviewHref : null}
      outcome={
        esito && {
          esito,
          next: next
            ? {
                title: String(next.front_matter?.titolo || next.path.split("/").pop()),
                project: (next.projects as unknown as { name: string } | null)?.name ?? "",
                href: `/progetti/${next.project_id}/documenti/${next.path.split("/").map(encodeURIComponent).join("/")}`,
              }
            : null,
        }
      }
      readView={
        document.body === null ? (
          <div className="flex flex-col gap-4">
            {parent && (
              <p className="text-sm text-muted-foreground">
                Fa parte di{" "}
                <Link href={hrefOf(parent.path)} className="font-medium text-foreground hover:underline">
                  {docTitle(parent)}
                </Link>
                . {attachmentHint(document.path, document.documentType)}
              </p>
            )}
            {document.path.endsWith(".csv") ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`data:text/csv;charset=utf-8,${encodeURIComponent(document.content)}`}
                    download={fileName}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <Download />
                    Scarica {fileName}
                  </a>
                  {canSendBacklog &&
                    (parent?.front_matter?.stato === "Approvato" ? (
                      <IceScrumSend projectId={id} path={document.path} />
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Si invia a iceScrum dopo l&apos;approvazione del backlog (gate G1).
                      </span>
                    ))}
                </div>
                <CsvTable content={document.content} />
              </>
            ) : (
              <p className="text-sm text-muted-foreground">File non Markdown: anteprima non disponibile.</p>
            )}
          </div>
        ) : (
          <>
          {consolidated && consolidatedQuestions > 0 && (
            <p className="mb-4 text-sm text-muted-foreground">
              {consolidatedQuestions === 1 ? "1 domanda" : `${consolidatedQuestions} domande`} dei{" "}
              <Link href={hrefOf(consolidated.path)} className="font-medium text-foreground hover:underline">
                Requisiti Consolidati
              </Link>{" "}
              {consolidatedQuestions === 1 ? "è" : "sono"} ancora senza risposta: si risponde lì, non qui.
            </p>
          )}
          <Markdown
            answersPrompt={
              project && type?.skill_name
                ? answersPrompt(project, { name: type.name, skill: type.skill_name, docPath: document.path })
                : undefined
            }
            answerable={status.answerable}
          >
            {document.body}
          </Markdown>
          </>
        )
      }
      versionView={versionView}
      updated={latest ? `Aggiornato il ${dateFormat.format(new Date(latest.authoredDate))} da ${latest.authorName}` : null}
      breadcrumb={
        <nav aria-label="Percorso" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link
            // Torna al Percorso dell'intervento del documento, non a quello di default.
            href={`/progetti/${id}${intervention ? `?intervento=${intervention}` : ""}`}
            aria-label={`Torna al progetto ${project?.name ?? ""}`.trim()}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2 font-medium text-foreground")}
          >
            <ArrowLeft />
            {project?.name ?? "Progetto"}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          {support ? (
            <Link
              href={`/progetti/${id}/file?fonte=supporto${supportFolder ? `&supporto=${encodeURIComponent(supportFolder)}` : ""}`}
              className="hover:text-foreground hover:underline"
            >
              File di supporto
            </Link>
          ) : (
            <span>
              {manyInterventions && intervention ? `${intervention} · ` : ""}
              {type?.scope === "prodotto" && type.phase != null ? "Prodotto · " : ""}
              {type?.phase != null ? `Fase ${type.phase} · ${PHASES[type.phase]?.name}` : "Altri file"}
            </span>
          )}
          {type && !support && (
            <>
              <ChevronRight className="size-3.5" aria-hidden />
              <span aria-current="page" className="text-foreground">
                {type.code} {type.name}
              </span>
            </>
          )}
        </nav>
      }
      tree={
        <div className="flex flex-col gap-4 text-sm">
          {treeIntervention && interventions.length > 1 && (
            <div className="flex flex-wrap items-baseline gap-x-2 px-2 text-xs">
              <span className="font-medium text-foreground">{interventionLabel(treeIntervention)}</span>
              {interventions
                .filter((i) => i.code !== treeIntervention.code)
                .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
                .map((i) => (
                  <Link key={i.code} href={`/progetti/${id}?intervento=${i.code}`} title={interventionLabel(i)} className="text-primary hover:underline">
                    {i.code}
                  </Link>
                ))}
            </div>
          )}
          {PHASES.map((phase) => (
            <div key={phase.n} className="flex flex-col gap-0.5">
              <span className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                {phase.n} · {phase.name}
              </span>
              {types
                .filter((t) => t.phase === phase.n)
                .flatMap((t) => {
                  const docs = treeDocuments.filter((d) => d.document_type === t.code && d.path.endsWith(".md"));
                  if (docs.length === 0)
                    return t.per_feature
                      ? []
                      : [
                          <span key={t.code} className="flex items-center gap-2 px-2 py-1 text-muted-foreground/60">
                            <span className="size-2 shrink-0 rounded-full border border-current" />
                            <span className="truncate">{t.name}</span>
                          </span>,
                        ];
                  return docs.map((d) => (
                    <Link
                      key={d.path}
                      href={hrefOf(d.path)}
                      title={docTitle(d)}
                      aria-current={d.path === currentPath ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted",
                        d.path === currentPath && "bg-accent font-medium",
                      )}
                    >
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          STATE_DOT[String(d.front_matter?.stato)] ?? "border border-muted-foreground",
                        )}
                      />
                      <span className="truncate">{t.per_feature ? `${t.name} · ${featureOf(d.path)}` : t.name}</span>
                    </Link>
                  ));
                })}
            </div>
          ))}
          {otherFiles.length > 0 && (
            <div className="flex flex-col gap-0.5">
              <span className="px-2 pb-1 text-xs font-medium text-muted-foreground">Altri file</span>
              {otherFiles.map((d) => (
                <Link
                  key={d.path}
                  href={hrefOf(d.path)}
                  className={cn("truncate rounded-md px-2 py-1 hover:bg-muted", d.path === document.path && "bg-accent font-medium")}
                >
                  {docTitle(d)}
                </Link>
              ))}
            </div>
          )}
        </div>
      }
      productReview={reviewIn.length > 0 ? <ProductReview projectId={id} path={document.path} interventions={reviewIn} /> : null}
      claudeMenu={
        isMarkdown ? (
          <>
            {attachments.map((a) => (
              <Link
                key={a.path}
                href={hrefOf(a.path)}
                title={attachmentHint(a.path, a.document_type)}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <Sheet />
                {attachmentLabel(a.path, a.document_type)}
              </Link>
            ))}
            {claudeItems.length > 0 && <AskClaudeMenu items={claudeItems} />}
          </>
        ) : null
      }
      more={
        isMarkdown
          ? {
              projectId: id,
              path: document.path,
              step: type ? `Fase ${type.phase} · ${type.code} ${type.name}` : document.path,
              intervention: intervention ?? "",
              guideHref: type && !support ? guidaHrefForType(type.code) : null,
              publish: canPublish ? { locations: locations ?? [] } : null,
              publication,
              phaseFolder: phaseFolderName(type?.phase),
            }
          : null
      }
      history={
        <ol className="flex flex-col gap-1">
          {/* Il testo attuale: da una versione aperta si torna qui. */}
          <li>
            <Link
              href={baseHref}
              aria-current={selectedIndex < 0 ? "page" : undefined}
              className={cn("block rounded-md px-2 py-1.5 text-sm font-medium hover:bg-muted", selectedIndex < 0 && "bg-accent")}
            >
              Testo attuale
            </Link>
          </li>
          {(versions ?? []).map((v, i) => (
            <li key={v.id}>
              <Link
                href={`${baseHref}?v=${v.id}`}
                className={cn("flex flex-col rounded-md px-2 py-1.5 text-sm hover:bg-muted", i === selectedIndex && "bg-accent")}
              >
                <span className="truncate">{v.title}</span>
                {reviewOf.has(v.id) && (
                  <Badge variant="secondary" className="my-0.5 self-start">
                    {REVIEW_LABELS[reviewOf.get(v.id)!]}
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {v.authorName} · {dateFormat.format(new Date(v.authoredDate))} · {VIA_LABELS[v.via]}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      }
    />
    </>
  );
}


async function VersionView(props: {
  projectId: string;
  filePath: string;
  versions: NonNullable<Awaited<ReturnType<typeof listVersions>>>;
  index: number;
  // Versione di confronto: la precedente, o quella scelta in «Rispetto a».
  compareIndex: number;
  reviewOf: Map<string, keyof typeof REVIEW_LABELS>;
  showText: boolean;
  baseHref: string;
  // «Ripristina questo testo»: solo con il permesso di modifica.
  restore: { lastCommitId: string; approved: boolean } | null;
}) {
  const selected = props.versions[props.index];
  const previous = props.versions[props.compareIndex] ?? null;
  const older = props.versions.slice(props.index + 1);
  const supabase = await createClient();
  const version = await readVersion(supabase, props.projectId, props.filePath, selected.id, previous?.id ?? null);
  if (!version) notFound();
  // Il confronto scelto resta nell'indirizzo solo se non è con la versione precedente.
  const from = (id: string) => (id === older[0]?.id ? "" : `&da=${id}`);
  const hrefFor = (text: boolean) =>
    `${props.baseHref}?v=${selected.id}${previous ? from(previous.id) : ""}${text ? "&vista=testo" : ""}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-(--doc-header-h) z-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-card py-2">
        {/* Ritorno al testo attuale, con la freccia come il ritorno al progetto in cima alla pagina. */}
        <div className="flex w-full flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <Link
            href={props.baseHref}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2 font-medium text-foreground")}
          >
            <ArrowLeft />
            Testo attuale
          </Link>
          <span>
            Stai guardando la versione del {dateFormat.format(new Date(selected.authoredDate))} di {selected.authorName}
          </span>
        </div>
        <span className="font-medium">{selected.title}</span>
        <Badge variant="secondary">{VIA_LABELS[selected.via]}</Badge>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!props.showText && previous && older.length > 1 && (
            <>
              <span className="text-xs text-muted-foreground">Rispetto a</span>
              <CompareSelect
                value={previous.id}
                items={older.map((v, i) => ({
                  value: v.id,
                  label: [
                    i === 0 ? "Versione precedente" : v.title,
                    props.reviewOf.has(v.id) ? REVIEW_LABELS[props.reviewOf.get(v.id)!] : null,
                    dateFormat.format(new Date(v.authoredDate)),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  href: `${props.baseHref}?v=${selected.id}${from(v.id)}`,
                }))}
              />
            </>
          )}
          <Link href={hrefFor(false)} className={buttonVariants({ variant: props.showText ? "ghost" : "secondary", size: "sm" })}>
            Modifiche
          </Link>
          <Link href={hrefFor(true)} className={buttonVariants({ variant: props.showText ? "secondary" : "ghost", size: "sm" })}>
            Testo completo
          </Link>
          {props.restore && props.index > 0 && version.body !== null && (
            <RestoreVersion
              projectId={props.projectId}
              path={props.filePath}
              commitId={selected.id}
              lastCommitId={props.restore.lastCommitId}
              title={selected.title}
              date={dateFormat.format(new Date(selected.authoredDate))}
              approved={props.restore.approved}
              href={props.baseHref}
            />
          )}
        </div>
      </div>
      {props.showText ? (
        version.body === null ? (
          <p className="text-sm text-muted-foreground">File non Markdown: anteprima non disponibile.</p>
        ) : (
          <Markdown>{version.body}</Markdown>
        )
      ) : previous && version.previous && version.body !== null ? (
        <ChangesView before={version.previous} after={version} />
      ) : previous && version.diff !== null ? (
        <DiffView diff={version.diff} />
      ) : (
        <p className="text-sm text-muted-foreground">Prima versione del documento: nessuna versione precedente.</p>
      )}
    </div>
  );
}

// CSV in sola lettura; le colonne vuote in tutte le righe (es. stima, sprint) non si mostrano.
function CsvTable({ content }: { content: string }) {
  const [header = [], ...rows] = parseCsv(content);
  const columns = header.map((_, i) => i).filter((i) => rows.length === 0 || rows.some((r) => (r[i] ?? "") !== ""));
  // Colonne di testo lungo (es. i_want, note) più larghe, così non vanno a capo a ogni parola.
  const wide = new Set(columns.filter((i) => rows.some((r) => (r[i] ?? "").length > 40)));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((i) => (
            <TableHead key={i}>{header[i]}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, r) => (
          <TableRow key={r}>
            {columns.map((i) => (
              <TableCell key={i} className={cn("align-top whitespace-normal", wide.has(i) ? "min-w-64" : "min-w-24")}>
                {row[i]}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

type VersionContent = { frontMatter: Record<string, unknown>; body: string | null };
const fieldText = (value: unknown) =>
  value === null || value === undefined || value === ""
    ? "—"
    : Array.isArray(value)
      ? value.join(", ") || "—"
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);

// Cosa cambia tra due versioni di un Markdown: i campi del frontespizio e il testo blocco per
// blocco (aggiunti in verde, tolti in rosso e barrati), con i tratti invariati richiusi.
function ChangesView({ before, after }: { before: VersionContent; after: VersionContent }) {
  const keys = [...new Set([...Object.keys(before.frontMatter), ...Object.keys(after.frontMatter)])];
  const fields = keys.filter((key) => fieldText(before.frontMatter[key]) !== fieldText(after.frontMatter[key]));
  const unix = (text: string | null) => (text ?? "").replace(/\r\n/g, "\n");
  // Domanda e risposta delle D risolte, per le etichette nei blocchi: dal registro della versione nuova.
  const resolved = resolvedOf(after.body ?? "");
  // Blocchi di fila dello stesso tipo, con la sezione (ultimo titolo) in cui cade ogni modifica.
  const groups: { kind: BlockDiff["kind"]; blocks: string[]; section: string | null }[] = [];
  let section: string | null = null;
  for (const block of diffBlocks(unix(before.body), unix(after.body))) {
    const last = groups.at(-1);
    if (last?.kind === block.kind) last.blocks.push(block.text);
    else groups.push({ kind: block.kind, blocks: [block.text], section });
    const heading = /^#{1,6} +(.+)$/.exec(block.text.split("\n")[0]);
    if (heading && block.kind !== "removed") section = heading[1];
  }
  const textChanged = groups.some((g) => g.kind !== "same");

  if (fields.length === 0 && !textChanged)
    return <p className="text-sm text-muted-foreground">Nessuna modifica al file in questa versione.</p>;
  return (
    <div className="flex flex-col gap-4">
      {fields.length > 0 && (
        <dl className="flex flex-col gap-1 rounded-md border p-3 text-sm">
          {fields.map((key) => (
            <div key={key} className="flex flex-wrap gap-x-2">
              <dt className="text-muted-foreground">{FRONT_MATTER_LABELS[key] ?? key}</dt>
              <dd>
                <span className="text-muted-foreground line-through">{fieldText(before.frontMatter[key])}</span>
                {" → "}
                {fieldText(after.frontMatter[key])}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {!textChanged ? (
        <p className="text-sm text-muted-foreground">Il testo non cambia: solo i dettagli qui sopra.</p>
      ) : (
        groups.map((group, i) =>
          group.kind === "same" ? (
            <details key={i} className="text-sm text-muted-foreground">
              <summary className="cursor-pointer hover:text-foreground">
                {group.blocks.length} {group.blocks.length === 1 ? "blocco invariato" : "blocchi invariati"}
              </summary>
              <div className="opacity-70">
                <Markdown resolved={resolved}>{group.blocks.join("\n\n")}</Markdown>
              </div>
            </details>
          ) : (
            <div key={i} className="flex flex-col gap-1">
              {/* La sezione si scrive una volta, sul primo gruppo di modifiche dopo un tratto invariato. */}
              {group.section && groups[i - 1]?.kind === "same" && (
                <p className="text-xs text-muted-foreground">In «{group.section}»</p>
              )}
              {group.blocks.map((block, j) => (
                <div
                  key={j}
                  title={group.kind === "added" ? "Aggiunto" : "Tolto"}
                  className={cn(
                    "rounded-md border-l-2 px-3",
                    group.kind === "added"
                      ? "border-(--state-approved-border) bg-(--state-approved)/30"
                      : "border-destructive bg-destructive/10 text-muted-foreground line-through decoration-destructive/50",
                  )}
                >
                  <Markdown resolved={resolved}>{block}</Markdown>
                </div>
              ))}
            </div>
          ),
        )
      )}
    </div>
  );
}

// Diff unificato di GitLab (file non Markdown): righe aggiunte in verde, rimosse in rosso.
function DiffView({ diff }: { diff: string }) {
  if (diff === "") return <p className="text-sm text-muted-foreground">Nessuna modifica al file in questo commit.</p>;
  return (
    <pre className="overflow-x-auto rounded-md border font-mono text-xs leading-relaxed">
      {diff
        .replace(/\n$/, "")
        .split("\n")
        .map((line, i) => (
          <div
            key={i}
            className={cn(
              "px-3 whitespace-pre-wrap",
              line.startsWith("+") && "bg-(--state-approved) text-(--state-approved-foreground)",
              line.startsWith("-") && "bg-destructive/10 text-destructive",
              (line.startsWith("@@") || line.startsWith("\\")) && "bg-muted text-muted-foreground",
            )}
          >
            {line || " "}
          </div>
        ))}
    </pre>
  );
}
