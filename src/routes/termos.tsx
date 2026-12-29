import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de uso — EVORA" },
      {
        name: "description",
        content: "Termos de Uso da plataforma EVORA para organizadores, parceiros e participantes.",
      },
      { property: "og:title", content: "Termos de uso — EVORA" },
      { property: "og:description", content: "Condições gerais de uso do ecossistema EVORA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermosPage,
});

function TermosPage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · EVORA"
          title="Termos de uso"
          description="Condições gerais de acesso e utilização do ecossistema EVORA."
        />

        <div className="space-y-8">
          <LegalSection title="1. Objeto">
            <p>
              Estes termos disciplinam o acesso e o uso do ecossistema EVORA (Platform,
              EVORATICKETS, Market e Production), abrangendo organizadores, produtoras,
              fornecedores, patrocinadores, fotógrafos, colaboradores e participantes.
            </p>
          </LegalSection>
          <LegalSection title="2. Disponibilidade dos recursos">
            <p>
              As funcionalidades são disponibilizadas conforme o plano contratado e o perfil de
              acesso autorizado na organização, com integrações externas ativadas mediante
              credenciais válidas.
            </p>
          </LegalSection>
          <LegalSection title="3. Contas, organizações e segurança">
            <p>
              O acesso é individual por autenticação única. O usuário é responsável pela guarda de
              suas credenciais e pelo uso dentro das permissões concedidas em cada organização.
            </p>
          </LegalSection>
          <LegalSection title="4. Responsabilidades">
            <p>
              Os organizadores são integralmente responsáveis pelas informações dos eventos
              publicados, lotes de ingressos, políticas de atendimento e cumprimento da legislação
              aplicável.
            </p>
          </LegalSection>
        </div>
      </section>
    </SiteShell>
  );
}
