import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardsSkeleton } from "@/components/skeletons";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

const SECTIONS = [
  { href: "/amministrazione/utenti", title: "Utenti", description: "Inviti, admin, stato e ruoli per progetto." },
  {
    href: "/amministrazione/permessi",
    title: "Ruoli e permessi",
    description: "Cosa ogni ruolo ASDP può vedere, modificare e approvare.",
  },
  { href: "/amministrazione/impostazioni", title: "Impostazioni", description: "Funzioni AI integrate nell'app." },
  { href: "/amministrazione/frizioni", title: "Frizioni", description: "Le frizioni del framework segnalate in tutti i progetti." },
  { href: "/amministrazione/segnalazioni", title: "Segnalazioni", description: "I problemi dell'app segnalati dagli utenti." },
];

export const metadata = { title: "Amministrazione" };

export default function AmministrazionePage() {
  return (
    <Suspense fallback={<CardsSkeleton count={5} grid />}>
      <Sections />
    </Suspense>
  );
}

// Pagina solo per admin, come le sottopagine (i dati li protegge comunque la RLS).
async function Sections() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) notFound();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Amministrazione</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="h-full hover:bg-accent">
              <CardHeader>
                <CardTitle>{s.title}</CardTitle>
                <CardDescription>{s.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
