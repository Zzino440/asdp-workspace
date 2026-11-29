"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

// Pulsante del consenso disattivato durante l'invio: un doppio clic decideva due volte e il
// secondo tentativo finiva su ?errore=1.
export function SubmitButton({ children, variant }: { children: React.ReactNode; variant?: "outline" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending}>
      {children}
    </Button>
  );
}
