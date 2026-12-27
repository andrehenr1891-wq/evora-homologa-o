import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/cancelamento")({
  head: () => ({
    meta: [
      { title: "Cancelamento e reembolso (minuta) — EVORA" },
      {
        name: "description",
        content:
          "Minuta inicial da política de cancelamento e reembolso da EVORA, aguardando definição comercial e jurídica.",
      },
      { property: "og:title", content: "Cancelamento e reembolso (minuta) — EVORA" },
      { property: "og:description", content: "Minuta aguardando revisão jurídica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CancelamentoPage,
});

function CancelamentoPage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · MINUTA"
          title="Política de cancelamento e reembolso"
          description="Estrutura preliminar para ingressos, serviços do marketplace e assinaturas futuras."
          notice="MINUTA AGUARDANDO REVISÃO JURÍDICA E DEFINIÇÃO DO PROVEDOR DE PAGAMENTOS — nenhuma cobrança está ativa na EVORA neste estágio."
        />

        <div className="space-y-8">
          <LegalSection title="1. Ingressos e inscrições (EVORA Tickets)">
            <p>
              Regras de arrependimento legal (CDC), cancelamento por desistência, adiamento ou
              cancelamento de evento pelo organizador serão detalhadas antes da liberação de vendas,
              considerando as regras do gateway de pagamento contratado.
            </p>
          </LegalSection>
          <LegalSection title="2. Marketplace e serviços profissionais (Fases 6 e 7)">
            <p>
              Cancelamentos, retenções e estornos dependerão das condições contratuais aceitas
              explicitamente entre organizador, fornecedor e EVORA no momento da contratação.
            </p>
          </LegalSection>
          <LegalSection title="3. Assinaturas da plataforma (EVORA Assinaturas)">
            <p>
              Upgrade, downgrade, encerramento de ciclo, inadimplência e histórico de cobranças
              serão disciplinados antes da abertura comercial dos planos.
            </p>
          </LegalSection>
          <LegalSection title="4. Registro contábil e estornos">
            <p>
              Reembolsos e chargebacks serão registrados como lançamentos próprios vinculados à
              transação original, sem exclusão do histórico financeiro.
            </p>
          </LegalSection>
        </div>
      </section>
    </SiteShell>
  );
}
