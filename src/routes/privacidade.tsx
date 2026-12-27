import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de privacidade (minuta) — EVORA" },
      {
        name: "description",
        content:
          "Minuta inicial da Política de Privacidade da EVORA (LGPD), aguardando validação jurídica.",
      },
      { property: "og:title", content: "Política de privacidade (minuta) — EVORA" },
      { property: "og:description", content: "Minuta LGPD aguardando revisão jurídica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · LGPD · MINUTA"
          title="Política de privacidade"
          description="Diretrizes preliminares de proteção de dados pessoais, alinhadas à Lei Geral de Proteção de Dados (Lei nº 13.709/2018)."
          notice="MINUTA AGUARDANDO REVISÃO JURÍDICA — papéis de controlador/operador, bases legais, prazos de retenção e canal do encarregado (DPO) devem ser definidos antes do tratamento de dados reais."
        />

        <div className="space-y-8">
          <LegalSection title="1. Dados coletados por finalidade">
            <p>
              <strong>Conta e acesso:</strong> e-mail, nome de exibição e identificadores de sessão
              estritamente necessários à autenticação e ao controle de acesso.
            </p>
            <p>
              <strong>Operação de eventos (fases futuras):</strong> dados de participantes serão
              visíveis apenas ao organizador autorizado do respectivo evento. Dados de pagamento
              serão processados exclusivamente pelo provedor contratado.
            </p>
            <p>
              <strong>Fotografias digitais:</strong> sem reconhecimento facial biométrico padrão;
              qualquer uso biométrico exigiria avaliação jurídica, base legal específica e relatório
              de impacto.
            </p>
          </LegalSection>
          <LegalSection title="2. Inteligência artificial">
            <p>
              Dados pessoais, financeiros ou documentos confidenciais não serão enviados a
              provedores externos de IA sem autorização explícita e controles adequados.
            </p>
          </LegalSection>
          <LegalSection title="3. Segurança e isolamento">
            <p>
              A EVORA prevê isolamento por organização via RLS no banco de dados, verificação de
              permissões no servidor, auditoria imutável e armazenamento privado de arquivos com
              URLs temporárias.
            </p>
          </LegalSection>
          <LegalSection title="4. Direitos dos titulares">
            <p>
              O fluxo de solicitações de exportação e exclusão de dados (entidade{" "}
              <code>privacy_requests</code>) permite o registro direto pelo titular e o tratamento
              auditado pela equipe de privacidade, sujeito apenas à retenção legal/fiscal aplicável.
            </p>
          </LegalSection>
          <LegalSection title="5. Incidentes e retenção">
            <p>
              O plano de resposta a incidentes prevê contenção, análise por auditoria, avaliação
              jurídica para comunicação à ANPD e aos titulares e correção com teste automatizado.
            </p>
          </LegalSection>
        </div>
      </section>
    </SiteShell>
  );
}
