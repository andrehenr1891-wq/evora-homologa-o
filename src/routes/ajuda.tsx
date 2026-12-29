import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";

const FAQ_ITEMS = [
  {
    question: "Quais módulos já estão implementados na EVORA?",
    answer:
      "A plataforma integra quatro produtos completos: EVORA Platform (organizações, eventos, Command Center, tarefas, documentos privados, orçamentos, fluxo de caixa, fornecedores, patrocinadores, esportes, fotografia, IA e assinaturas), EVORATICKETS (vitrine pública, lotes, cupons, carteira com QR Code e check-in online/offline), EVORA Market (catálogo, orçamentos e propostas) e EVORA Production (serviços executivos e CRM).",
  },
  {
    question: "Preciso escolher meu perfil (organizador, fornecedor ou participante) para entrar?",
    answer:
      "Não. A autenticação é única: após entrar, o sistema identifica automaticamente suas organizações, assinaturas e permissões RBAC em cada vínculo.",
  },
  {
    question: "Como funciona a contratação e o pagamento de planos ou ingressos?",
    answer:
      "Os planos organizacionais e os ingressos pagos utilizam integração com provedores de pagamento certificados (Asaas, Mercado Pago e Stripe), com confirmação via webhooks assinados e emissão automática.",
  },
  {
    question: "Como funciona a separação de dados entre organizações?",
    answer:
      "A arquitetura adota multi-tenancy com verificação de permissões no servidor e políticas Row Level Security (RLS) no PostgreSQL 17. Um usuário não pode consultar nem alterar dados de outra organização.",
  },
  {
    question: "A EVORA guarda dados completos de cartão de crédito?",
    answer:
      "Não. Todo processamento financeiro de cartão e PIX é delegado diretamente aos provedores de pagamento contratados, com webhooks assinados e idempotentes.",
  },
  {
    question: "Onde consulto os termos legais e políticas de privacidade?",
    answer:
      "Os documentos completos de Termos de Uso, Política de Privacidade (LGPD), Política de Cookies e Política de Cancelamento e Reembolso estão disponíveis no rodapé da plataforma.",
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
