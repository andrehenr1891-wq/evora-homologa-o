import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Política de cookies — EVORA" },
      {
        name: "description",
        content: "Política de Cookies e armazenamento local da plataforma EVORA.",
      },
      { property: "og:title", content: "Política de cookies — EVORA" },
      { property: "og:description", content: "Uso de cookies e armazenamento essencial na EVORA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CookiesPage,
});

function CookiesPage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · EVORA"
          title="Política de cookies"
          description="Resumo transparente dos mecanismos de armazenamento local e cookies utilizados pela plataforma."
        />

        <div className="space-y-8">
          <LegalSection title="1. Cookies e armazenamento essenciais">
            <p>
              Utilizamos mecanismos estritamente necessários à autenticação, manutenção segura da
              sessão e operação offline do check-in em campo via IndexedDB.
            </p>
          </LegalSection>
          <LegalSection title="2. Ferramentas de análise e publicidade">
            <p>
              Nenhuma ferramenta externa de publicidade ou rastreamento comportamental invasivo é
              ativada sem consentimento explícito.
            </p>
          </LegalSection>
          <LegalSection title="3. Controle pelo usuário">
            <p>
              O usuário pode limpar ou bloquear cookies diretamente nas configurações do navegador;
              o bloqueio de armazenamento essencial pode impedir o funcionamento do login.
            </p>
          </LegalSection>
        </div>
      </section>
    </SiteShell>
  );
}
