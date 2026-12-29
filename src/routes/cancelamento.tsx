import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/cancelamento")({
  head: () => ({
    meta: [
      { title: "Cancelamento e reembolso — EVORA" },
      {
        name: "description",
        content:
          "Política de cancelamento e reembolso para ingressos, marketplace e assinaturas EVORA.",
      },
      { property: "og:title", content: "Cancelamento e reembolso — EVORA" },
      { property: "og:description", content: "Regras de cancelamento, estorno e reembolso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CancelamentoPage,
});

function CancelamentoPage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · EVORA"
          title="Política de cancelamento e reembolso"
          description="Regras aplicáveis a ingressos, serviços do marketplace e assinaturas organizacionais."
        />

        <div className="space-y-8">
          <LegalSection title="1. Ingressos e inscrições (EVORATICKETS)">
            <p>
              Respeitamos o direito de arrependimento previsto no Código de Defesa do Consumidor
              (CDC) e as regras definidas pelo organizador para adiamento ou cancelamento do evento,
              com estorno processado via gateway de pagamento autorizado.
            </p>
          </LegalSection>
          <LegalSection title="2. Marketplace e serviços profissionais">
            <p>
              Cancelamentos, retenções e estornos seguem as condições contratuais aceitas
              explicitamente entre organizador, fornecedor e EVORA no momento da contratação.
            </p>
          </LegalSection>
          <LegalSection title="3. Assinaturas da plataforma">
            <p>
              Upgrade, downgrade, encerramento de ciclo e regras de carência são gerenciados
              diretamente na área Plano &amp; Assinatura da organização.
            </p>
          </LegalSection>
          <LegalSection title="4. Registro contábil e estornos">
            <p>
              Todas as movimentações de reembolso e estorno são registradas de forma auditável para
              conciliação financeira transparente.
            </p>
          </LegalSection>
        </div>
      </section>
    </SiteShell>
  );
}
