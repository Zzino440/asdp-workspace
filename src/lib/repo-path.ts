// Percorso GitLab (gruppo/progetto) da ciò che si incolla nel campo: indirizzo https della repo
// o di una sua pagina, indirizzo di clone (https o SSH) o percorso già scritto.
export function repoPath(text: string) {
  return text
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+\//i, "")
    .replace(/^[^@/\s]+@[^:/\s]+:/, "")
    .replace(/[?#].*$/, "")
    .replace(/\/-\/.*$/, "")
    .replace(/\/+$/, "")
    .replace(/\.git$/, "")
    .replace(/^\/+|\/+$/g, "");
}
