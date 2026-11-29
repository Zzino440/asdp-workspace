"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { interventionCookie } from "@/lib/interventions";

// Ricorda l'ultimo intervento guardato nel progetto (cookie letto dal Percorso), così tornando dalla
// lista Progetti non si finisce su un altro intervento. Con syncUrl mette ?intervento= nell'URL se
// manca: le schede e il selettore dell'intestazione lo leggono da lì.
export function RememberIntervention({ projectId, code, syncUrl }: { projectId: string; code: string; syncUrl?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    document.cookie = `${interventionCookie(projectId)}=${code}; path=/; max-age=31536000; SameSite=Lax`;
    if (!syncUrl || searchParams.get("intervento") === code) return;
    const params = new URLSearchParams(searchParams);
    params.set("intervento", code);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }, [projectId, code, syncUrl, searchParams, pathname, router]);

  return null;
}
