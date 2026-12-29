import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de privacidade — EVORA" },
      {
        name: "description",
        content:
          "Política de Privacidade da EVORA em conformidade com a LGPD (Lei nº 13.709/2018).",
      },
      { property: "og:title", content: "Política de privacidade — EVORA" },
      { property: "og:description", content: "Diretrizes de proteção de dados pessoais (LGPD)." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · LGPD"
          title="Política de privacidade"
          description="Diretrizes de proteção de dados pessoais, alinhadas à Lei Geral de Proteção de Dados (Lei nº 13.709/2018)."
        />

        <div className="space-y-8">
          <LegalSection title="1. Dados coletados por finalidade">
            <p>
              <strong>Conta e acesso:</strong> e-mail, nome completo, telefone e identificadores de
              sessão estritamente necessários à autenticação e ao controle de acesso.
            </p>
            <p>
              <strong>Operação de eventos e ingressos:</strong> dados de participantes são visíveis
              apenas ao organizador autorizado do respectivo evento. Dados de pagamento são
              processados exclusivamente pelo provedor contratado.
            </p>
            <p>
              <strong>Fotografias digitais:</strong> sem reconhecimento facial biométrico padrão,
              preservando a privacidade dos participantes.
            </p>
          </LegalSection>
          <LegalSection title="2. Inteligência artificial">
            <p>
              Dados pessoais, financeiros ou documentos confidenciais não são enviados a provedores
              externos de IA sem autorização explícita e controles adequados.
            </p>
          </LegalSection>
          <LegalSection title="3. Direitos do titular">
            <p>
              O titular pode solicitar confirmação, acesso, correção ou exclusão de seus dados
              pessoais pelos canais oficiais da EVORA, observadas as obrigações legais de retenção.
            </p>
          </LegalSection>
        </div>
      </section>
    </SiteShell>
  );
}
