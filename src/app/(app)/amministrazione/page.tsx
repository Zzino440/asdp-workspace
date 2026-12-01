import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardsSkeleton } from "@/components/skeletons";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";
import { createClient } from "@/lib/supabase/server";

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
        {ADMIN_SECTIONS.map((s) => (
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
