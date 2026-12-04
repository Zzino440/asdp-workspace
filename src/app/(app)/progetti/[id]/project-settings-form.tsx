"use client";

import { RepoPathInput } from "../repo-path-input";
import { useActionState } from "react";
import { updateProject, type FormState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";

type Project = {
  id: string;
  name: string;
  client: string;
  status: string;
  framework_version: string;
  gitlab_project_path: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  icescrum_project_key: string | null;
};

const initialState: FormState = { error: null };
const toItems = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const statusItems = toItems(PROJECT_STATUS_LABELS);

// Impostazioni › Generale: dati del progetto, modificabili da admin e PM (lo decide la RLS). La
// repo documenti la cambia solo l'admin (si verifica e si reindicizza); branch e cartella no. Natura e
// fase sono degli interventi: si gestiscono nella scheda Percorso.
// icescrum: l'integrazione è accesa (Amministrazione → Impostazioni); spenta, il campo non c'è.
// icescrumProjects: i progetti iceScrum dell'utente, se ha collegato il token; altrimenti null e il
// codice si scrive a mano.
export function ProjectSettingsForm({
  project,
  isAdmin,
  icescrum,
  icescrumProjects,
}: {
  project: Project;
  isAdmin: boolean;
  icescrum: boolean;
  icescrumProjects: { pkey: string; name: string }[] | null;
}) {
  const current = project.icescrum_project_key ?? "";
  const icescrumItems = icescrumProjects && [
    { value: "", label: "Nessuno" },
    // Il progetto già impostato resta scelto anche se l'utente non ne fa parte.
    ...(current && !icescrumProjects.some((p) => p.pkey === current) ? [{ value: current, label: current }] : []),
    ...icescrumProjects.map((p) => ({ value: p.pkey, label: `${p.name} (${p.pkey})` })),
  ];
  const [state, formAction, pending] = useActionState(
    (prev: FormState, formData: FormData) => updateProject(project.id, prev, formData),
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Field id="name" label="Nome" defaultValue={project.name} required />
      <Field id="client" label="Cliente" defaultValue={project.client} required />
      <SelectField
        name="status"
        label="Stato"
        items={statusItems}
        defaultValue={project.status}
        hint="Chiuso vale per tutto il progetto: esce da Dashboard, Approvazioni e Notifiche. Per finire un ciclo di lavoro chiudi l'intervento dal Percorso."
      />
      <Field
        id="framework_version"
        label="Versione framework"
        defaultValue={project.framework_version}
        required
        hint="Versione del framework ASDP (plugin asdp) che il progetto segue. È un'annotazione: non cambia il percorso né i permessi."
      />
      <Field id="start_date" label="Inizio previsto" type="date" defaultValue={project.start_date ?? ""} />
      <Field id="end_date" label="Fine prevista" type="date" defaultValue={project.end_date ?? ""} />
      {icescrum &&
        (icescrumItems ? (
          <SelectField
            name="icescrum_project_key"
            label="Progetto iceScrum"
            items={icescrumItems}
            defaultValue={current}
            hint="Lì arriva il backlog con «Invia a iceScrum». L'elenco è quello dei tuoi progetti in iceScrum."
          />
        ) : (
          <Field
            id="icescrum_project_key"
            label="Progetto iceScrum"
            defaultValue={current}
            maxLength={100}
            hint="Codice del progetto in iceScrum (es. ASDPTEST): lì arriva il backlog con «Invia a iceScrum». Dopo aver collegato il tuo token da «Invia a iceScrum» qui lo scegli da un elenco."
          />
        ))}
      <div className="flex flex-col gap-2 sm:col-span-2 xl:col-span-3">
        <Label htmlFor="description">Descrizione</Label>
        <Textarea id="description" name="description" rows={3} defaultValue={project.description ?? ""} />
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2 xl:col-span-3">
        <Label htmlFor="gitlab_project_path">Repo documenti (GitLab)</Label>
        {isAdmin ? (
          <>
            <RepoPathInput id="gitlab_project_path" name="gitlab_project_path" defaultValue={project.gitlab_project_path ?? ""} placeholder="dst/cliente/adsp" hint />
            <p className="text-xs text-muted-foreground">
              Se la cambi l&apos;app la verifica e reindicizza. Il webhook sulla repo vecchia va tolto a mano da GitLab.
            </p>
          </>
        ) : (
          <>
            <Input id="gitlab_project_path" value={project.gitlab_project_path ?? "Nessuna"} readOnly disabled />
            <p className="text-xs text-muted-foreground">La cambia l&apos;amministratore.</p>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 xl:col-span-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvataggio…" : "Salva"}
        </Button>
        {state.error && <p className="text-sm text-destructive">{state.error}</p>}
        {state.ok && !state.error && <p className="text-sm text-muted-foreground">{state.warning ?? "Salvato."}</p>}
      </div>
    </form>
  );
}

function Field({ id, label, hint, ...props }: { id: string; label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} {...props} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SelectField({
  name,
  label,
  items,
  defaultValue,
  disabled,
  hint,
}: {
  name: string;
  label: string;
  items: { value: string; label: string }[];
  defaultValue: string;
  disabled?: (value: string) => boolean;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <Select name={name} items={items} defaultValue={defaultValue}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} disabled={disabled?.(item.value)}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
