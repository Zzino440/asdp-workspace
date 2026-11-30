import { ASDP_ROLES, type AsdpRole, ROLE_LABELS } from "./labels";

// A chi tocca un documento: ai ruoli con "edit" sul tipo (Amministrazione → Ruoli e permessi); se nessuno
// ce l'ha, a chi approva (che può anche modificare). Lo usano la scheda «Prossimo passo» del
// Percorso e la Dashboard, così dicono la stessa cosa.

export type Permission = { role: string; document_type: string; level: string };
export type TeamMember = { user_id: string; name: string; roles: AsdpRole[] };
// mine: tocca all'utente; people: persone del team con quei ruoli; roles: i ruoli.
export type StepTurn = { mine: boolean; people: string[]; roles: string[] };

const rolesWith = (permissions: Permission[], documentType: string, level: string) =>
  new Set(permissions.filter((p) => p.document_type === documentType && p.level === level).map((p) => p.role as AsdpRole));

export function workerRoles(permissions: Permission[], documentType: string) {
  const editors = rolesWith(permissions, documentType, "edit");
  return editors.size > 0 ? editors : rolesWith(permissions, documentType, "approve");
}

export const approverRoles = (permissions: Permission[], documentType: string) =>
  rolesWith(permissions, documentType, "approve");

// Ruoli che lavorano i tipi indicati (di solito quelli con un passo aperto) e che nessuno nel team
// ha, con i documenti che restano senza nessuno: "AF" → Requisiti Consolidati, Analisi Funzionale.
export function uncoveredRoles(
  members: { roles: AsdpRole[] }[],
  permissions: Permission[],
  types: { code: string; name: string }[],
) {
  const uncovered = new Map<string, string[]>();
  for (const type of new Map(types.map((t) => [t.code, t])).values()) {
    const roles = workerRoles(permissions, type.code);
    if (roles.size === 0 || members.some((m) => m.roles.some((r) => roles.has(r)))) continue;
    const role = ASDP_ROLES.filter((r) => roles.has(r))
      .map((r) => ROLE_LABELS[r])
      .join(" o ");
    uncovered.set(role, [...(uncovered.get(role) ?? []), type.name]);
  }
  return [...uncovered].map(([role, names]) => ({ role, types: names }));
}

export function turnOf(members: TeamMember[], roles: Set<AsdpRole>, userId: string | undefined): StepTurn {
  const people = members.filter((m) => m.roles.some((r) => roles.has(r)));
  return {
    mine: people.some((m) => m.user_id === userId),
    people: people.map((m) => `${m.name} (${m.roles.filter((r) => roles.has(r)).map((r) => ROLE_LABELS[r]).join(", ")})`),
    roles: ASDP_ROLES.filter((r) => roles.has(r)).map((r) => ROLE_LABELS[r]),
  };
}
