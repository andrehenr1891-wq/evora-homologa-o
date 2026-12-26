import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";

const FAQ_ITEMS = [
  {
    question: "A EVORA já está disponível para uso comercial?",
    answer:
      "Não. O projeto está na Fase 1 (fundação). Módulos de gestão de eventos, financeiro, fornecedores, ingressos, marketplace, produção, esportes, fotografia, IA e assinaturas ainda não foram liberados.",
  },
  {
    question: "Preciso escolher meu perfil (organizador, fornecedor ou participante) para entrar?",
    answer:
      "Não. A autenticação é única: após entrar, o sistema identificará automaticamente suas organizações e permissões em cada vínculo. Na Fase 1, apenas a estrutura inicial de organizações foi iniciada.",
  },
  {
    question: "Posso criar contas ou organizações de teste agora?",
    answer:
      "Os fluxos estão implementados, porém os testes com gravação permanecem bloqueados até que o ambiente independente de homologação seja criado, o isolamento seja comprovado e haja autorização explícita.",
  },
  {
    question: "Como funciona a separação de dados entre organizações?",
    answer:
      "A arquitetura adota multi-tenancy com verificação de permissões no servidor e políticas Row Level Security (RLS) no PostgreSQL. Um usuário não pode consultar nem alterar dados de outra organização.",
  },
  {
    question: "A EVORA guarda dados completos de cartão de crédito?",
    answer:
      "Não. Quando o módulo de pagamentos (Fase 5) for implementado, todo processamento de cartão será feito diretamente pelo provedor contratado, com webhooks assinados e idempotentes.",
  },
  {
    question: "Os documentos legais publicados já estão valendo?",
    answer:
      "Não. Termos de uso, privacidade, cookies e política de cancelamento/reembolso estão publicados como minutas de referência e dependem de revisão jurídica profissional antes da operação comercial.",
  },
];

export const Route = createFileRoute("/ajuda")({
  head: () => ({
    meta: [
      { title: "Central de ajuda — EVORA" },
      {
        name: "description",
        content:
          "Perguntas frequentes sobre o estágio atual, acesso único, segurança e próximos passos da EVORA.",
      },
      { property: "og:title", content: "Central de ajuda — EVORA" },
      { property: "og:description", content: "Respostas diretas sobre o ecossistema EVORA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AjudaPage,
});

function AjudaPage() {
  return (
    <SiteShell>
      <section className="section-wrap">
        <InstitutionalHeader
          eyebrow="CENTRAL DE AJUDA"
          title="Perguntas frequentes."
          description="Documentação inicial voltada ao estágio atual do projeto. Os manuais operacionais de organizador, fornecedor, participante e Master Admin serão publicados junto com cada módulo validado."
        />

        <div className="space-y-4">
          {FAQ_ITEMS.map((item) => (
            <article key={item.question} className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-display text-lg font-semibold">{item.question}</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{item.answer}</p>
            </article>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to="/contato">Status do canal comercial</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/sobre">Conhecer o escopo EVORA</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
