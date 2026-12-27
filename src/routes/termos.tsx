import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de uso (minuta) — EVORA" },
      {
        name: "description",
        content:
          "Minuta inicial dos Termos de Uso da EVORA, aguardando revisão jurídica antes da operação comercial.",
      },
      { property: "og:title", content: "Termos de uso (minuta) — EVORA" },
      { property: "og:description", content: "Minuta aguardando revisão jurídica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TermosPage,
});

function TermosPage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · MINUTA"
          title="Termos de uso"
          description="Versão preliminar para revisão jurídica. Não produz efeito contratual nem autoriza operação comercial até validação formal."
          notice="MINUTA AGUARDANDO REVISÃO JURÍDICA — definição de razão social, CNPJ, foro, limites de responsabilidade e escopo contratual ainda pendentes."
        />

        <div className="space-y-8">
          <LegalSection title="1. Objeto">
            <p>
              Estes termos disciplinarão o acesso e o uso do ecossistema EVORA (Platform, Tickets,
              Market e Production), abrangendo organizadores, produtoras, fornecedores,
              patrocinadores, fotógrafos, colaboradores e participantes, conforme os módulos
              efetivamente lançados.
            </p>
          </LegalSection>
          <LegalSection title="2. Estágio atual do serviço">
            <p>
              Apenas as áreas expressamente habilitadas e autorizadas estão disponíveis para uso,
              sem simulação de cobranças ou integrações externas sem credenciais configuradas.
            </p>
          </LegalSection>
          <LegalSection title="3. Contas, organizações e segurança">
            <p>
              O acesso será individual por autenticação única. O usuário é responsável pela guarda
              de suas credenciais e pelo uso dentro das permissões concedidas em cada organização.
            </p>
            <p>
              O acesso a dados de outras organizações, tentativas de escalada de privilégios,
              adulteração de valores ou abuso técnico são estritamente proibidos e sujeitos a
              bloqueio e auditoria.
            </p>
          </LegalSection>
          <LegalSection title="4. Pagamentos, taxas e intermediação">
            <p>
              Regras de cobrança, split de pagamentos, comissões do marketplace, taxas por ingresso,
              assinaturas e repasses são formalizadas com tabela de vigência antes da abertura
              comercial de EVORA Tickets e EVORA Assinaturas.
            </p>
          </LegalSection>
          <LegalSection title="5. Marca e propriedade intelectual">
            <p>
              A disponibilidade jurídica da marca EVORA, domínios e registros no INPI ainda será
              verificada e concluída pelo responsável do projeto.
            </p>
          </LegalSection>
        </div>
      </section>
    </SiteShell>
  );
}
