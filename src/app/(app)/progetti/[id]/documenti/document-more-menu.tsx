"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleHelp, Ellipsis, MessageSquareWarning, SlidersHorizontal } from "lucide-react";
import { FrictionDialog } from "../frictions";
import { ExportMenuItems, type ExportProps, PublishDialog } from "./publish-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type DocumentMore = ExportProps & {
  // Passo e intervento già compilati in «Segnala frizione».
  step: string;
  intervention: string;
  // Pagina della Guida sul tipo di documento, se c'è.
  guideHref: string | null;
};

// Menu «⋯» della pagina del documento: le azioni che non servono a ogni visita. Il pallino dice che
// su Teams c'è una versione vecchia da ripubblicare.
export function DocumentMoreMenu(props: DocumentMore & { onDetails: (() => void) | null }) {
  const [friction, setFriction] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const outdated = props.publication?.outdated ?? false;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" className="relative" />}
          aria-label="Altre azioni"
          title={outdated ? "Altre azioni · su Teams c'è una versione vecchia: da ripubblicare" : "Altre azioni"}
        >
          <Ellipsis />
          {outdated && <span aria-hidden className="absolute top-0.5 right-0.5 size-2 rounded-full bg-(--state-progress-border)" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-64">
          <DropdownMenuGroup>
            {props.onDetails && (
              <DropdownMenuItem onClick={props.onDetails}>
                <SlidersHorizontal />
                Tutti i dettagli
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setFriction(true)}>
              <MessageSquareWarning />
              Segnala frizione
            </DropdownMenuItem>
            {props.guideHref && (
              <DropdownMenuItem render={<Link href={props.guideHref} />}>
                <CircleHelp />
                Cos&apos;è questo documento
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <ExportMenuItems {...props} onPublish={() => setPublishing(true)} />
        </DropdownMenuContent>
      </DropdownMenu>
      <FrictionDialog
        projectId={props.projectId}
        step={props.step}
        documentPath={props.path}
        intervention={props.intervention}
        control={{ open: friction, onOpenChange: setFriction }}
      />
      {props.publish && (
        <PublishDialog
          open={publishing}
          onOpenChange={setPublishing}
          projectId={props.projectId}
          path={props.path}
          locations={props.publish.locations}
          phaseFolder={props.phaseFolder}
          publication={props.publication}
        />
      )}
    </>
  );
}
