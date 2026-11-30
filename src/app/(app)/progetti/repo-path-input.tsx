"use client";

import { useEffect, useId, useState } from "react";
import { searchRepositories } from "./actions";
import { Input } from "@/components/ui/input";
import { repoPath } from "@/lib/repo-path";

export const REPO_PATH_HINT =
  "Incolla l'indirizzo della repo da GitLab o scrivi il percorso. I suggerimenti mostrano solo le repo che l'app vede: puoi collegare anche le altre.";

// Campo "percorso GitLab" con i suggerimenti delle repo che l'app vede (lista nativa del browser).
// Si può sempre scrivere a mano o incollare l'indirizzo: uscendo dal campo resta il percorso.
// hint: riga di spiegazione sotto il campo. onValue: il testo a ogni modifica.
export function RepoPathInput({
  hint,
  onValue,
  ...props
}: Omit<React.ComponentProps<"input">, "list" | "onChange" | "onBlur"> & { hint?: boolean; onValue?: (value: string) => void }) {
  const listId = useId();
  const [text, setText] = useState(String(props.defaultValue ?? ""));
  const [options, setOptions] = useState<string[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => searchRepositories(text).then(setOptions), 300);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <>
      <Input
        {...props}
        list={listId}
        autoComplete="off"
        onChange={(e) => {
          setText(e.target.value);
          onValue?.(e.target.value);
        }}
        onBlur={(e) => {
          const path = repoPath(e.currentTarget.value);
          if (path === e.currentTarget.value) return;
          e.currentTarget.value = path;
          setText(path);
          onValue?.(path);
        }}
      />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      {hint && <p className="text-xs text-muted-foreground">{REPO_PATH_HINT}</p>}
    </>
  );
}
