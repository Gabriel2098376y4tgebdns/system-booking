import { CopyPublicLink } from "@/components/CopyPublicLink";

async function getClinicSlug(): Promise<string> {
  // TODO: trocar por fetch Supabase (SELECT slug FROM clinicas WHERE user=…)
  return "clinica-exemplo";
}

export default async function Page() {
  const slug = await getClinicSlug();
  return (
    <main className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Configurações da Clínica</h1>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Agenda pública</h2>
        <p className="text-sm text-muted-foreground">
          Compartilhe seu link de agendamento com os pacientes.
        </p>
        <CopyPublicLink slug={slug} />
      </section>
    </main>
  );
}
