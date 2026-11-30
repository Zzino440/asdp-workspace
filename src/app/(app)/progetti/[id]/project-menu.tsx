"use client";

import { useTransition } from "react";
import { MoreHorizontal, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { reindexDocuments } from "../actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Menu «⋯» del progetto nell'intestazione (admin e PM): le azioni rare. L'esito della
// reindicizzazione arriva in un toast.
export function ProjectMenu({ projectId }: { projectId: string }) {
  const [pending, startTransition] = useTransition();

  function reindex() {
    startTransition(async () => {
      const result = await reindexDocuments(projectId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`${result.count} file indicizzati.`);
      if (result.invalid?.length) {
        toast.error(`Frontespizio non valido, da correggere su GitLab: ${result.invalid.join(", ")}`);
      }
      if (result.warning) toast.error(result.warning);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button size="icon" variant="ghost" aria-label="Azioni del progetto" disabled={pending} />}
      >
        {pending ? <RefreshCw className="animate-spin" /> : <MoreHorizontal />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48">
        <DropdownMenuItem onClick={reindex}>
          <RefreshCw />
          Reindicizza da GitLab
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
