"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setWelcomeDismissed } from "../preferenze/actions";

export function DismissWelcomeButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        size="sm"
        disabled={pending}
        onClick={() => startTransition(async () => setError((await setWelcomeDismissed(true)).error))}
      >
        Ho capito
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </>
  );
}
