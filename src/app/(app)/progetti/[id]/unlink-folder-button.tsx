"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { unlinkFolder } from "../file-actions";

// «Scollega» una cartella Teams: chiede conferma e dice com'è andata. Su Teams non cambia niente.
export function UnlinkFolderButton({ projectId, locationId, label }: { projectId: string; locationId: string; label: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      title="Su Teams non cambia niente"
      onClick={() => {
        if (!window.confirm(`Scollegare «${label}» dal progetto? I file restano su Teams; dall'app non si vedranno più.`)) return;
        startTransition(async () => {
          const { error } = await unlinkFolder(projectId, locationId);
          if (error) toast.error(error);
          else toast.success(`«${label}» scollegata.`);
        });
      }}
    >
      {pending ? "Scollego…" : "Scollega"}
    </Button>
  );
}
