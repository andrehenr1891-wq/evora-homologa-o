import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader, LegalSection } from "@/components/institutional/page-header";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Política de cookies (minuta) — EVORA" },
      {
        name: "description",
        content:
          "Minuta inicial da Política de Cookies da EVORA, aguardando revisão jurídica antes da operação comercial.",
      },
      { property: "og:title", content: "Política de cookies (minuta) — EVORA" },
      { property: "og:description", content: "Minuta aguardando revisão jurídica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CookiesPage,
});

function CookiesPage() {
  return (
    <SiteShell>
      <section className="section-wrap max-w-4xl">
        <InstitutionalHeader
          eyebrow="DOCUMENTO LEGAL · MINUTA"
          title="Política de cookies"
          description="Resumo preliminar dos mecanismos de armazenamento local e cookies utilizados pela aplicação."
          notice="MINUTA AGUARDANDO REVISÃO JURÍDICA — caso ferramentas de analytics ou marketing sejam adicionadas no futuro, o mecanismo de consentimento deverá ser implementado antes da ativação."
        />

        <div className="space-y-8">
          <LegalSection title="1. Cookies e armazenamento essenciais">
            <p>
              Na fundação atual, apenas mecanismos estritamente necessários à autenticação e
              manutenção segura da sessão são utilizados pelo cliente de acesso.
            </p>
          </LegalSection>
          <LegalSection title="2. Ferramentas de análise e publicidade">
            <p>
              Nenhuma ferramenta externa de publicidade ou rastreamento comportamental está ativada
              nesta etapa.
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
