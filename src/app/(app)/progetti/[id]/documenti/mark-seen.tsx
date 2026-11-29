"use client";

import { useEffect } from "react";
import { markDocumentSeenAction } from "./actions";

// Aprire il documento ne segna come lette le notifiche (a ogni apertura e cambio di documento).
export function MarkSeen({ projectId, path }: { projectId: string; path: string }) {
  useEffect(() => {
    void markDocumentSeenAction({ projectId, path });
  }, [projectId, path]);
  return null;
}
