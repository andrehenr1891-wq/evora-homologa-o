export type ProductSlug = "platform" | "tickets" | "market" | "production";

export interface ProductInfo {
  slug: ProductSlug;
  number: string;
  name: string;
  title: string;
  tagline: string;
  summary: string;
  phase: string;
  status: string;
  scope: string[];
  dependencies: string[];
}

export const PRODUCTS: ProductInfo[] = [
  {
    slug: "platform",
    number: "01",
    name: "Platform",
    title: "EVORA Platform",
    tagline: "Do primeiro plano ao último detalhe.",
    summary:
      "Núcleo de gestão 360° para organizações, eventos, planejamento operacional, equipes, documentos privados, orçamentos, financeiro, esportes, fotografia, IA e assinaturas.",
    phase: "EVORA Platform · Núcleo Integrado",
    status: "Implementado em homologação — pronto para validação operacional",
    scope: [
      "Organizações multi-tenant com RBAC granular (19 papéis e 52 permissões) e isolamento RLS.",
      "Visão 360° com calculadora de ponto de equilíbrio (break-even) e gráficos em tempo real.",
      "Gestão de eventos com estados, programação, locais, tarefas operacionais e documentos privados.",
      "Orçamentos previstos vs. realizados por categoria e fluxo de caixa separado (GMV × Receita).",
      "Gestão de fornecedores, patrocinadores, cotas e controle de contrapartidas.",
      "Especialização para eventos esportivos (peito, kits, tempos) e galerias de fotografia sem biometria facial.",
      "Assistente de IA modular com aprovação humana e controle de limites por plano.",
    ],
    dependencies: [
      "Credenciais de produção e definição de domínio próprio para e-mail transacional.",
      "Configuração opcional de chave de provedor de IA para respostas generativas externas.",
    ],
  },
  {
    slug: "tickets",
    number: "02",
    name: "Tickets",
    title: "EVORA Tickets",
    tagline: "Uma experiência que começa antes da entrada.",
    summary:
      "Sistema completo de ingressos, inscrições gratuitas e pagas, cupons, checkout, QR Code individual com hash SHA-256 e credenciamento.",
    phase: "EVORA Tickets · Ingressos e Credenciamento",
    status: "Implementado em homologação — gateway pago aguarda credenciais",
    scope: [
      "Lotes, categorias, cupons percentuais ou fixos e ocultação de estoque por padrão.",
      "Checkout transparente sem armazenamento de números completos de cartão.",
      "Emissão imediata de QR Code seguro (sem PII) para inscrições gratuitas.",
      "Estrutura de transações com chave de idempotência pronta para Asaas, Mercado Pago e Stripe.",
      "Check-in atômico no servidor com bloqueio contra reutilização e histórico de leituras.",
    ],
    dependencies: [
      "Credenciais reais do gateway de pagamento (Asaas, Mercado Pago ou Stripe) e webhooks assinados.",
      "Política comercial definitiva de taxas por ingresso antes da operação paga.",
    ],
  },
  {
    slug: "market",
    number: "03",
    name: "Market",
    title: "EVORA Market",
    tagline: "As conexões certas para fazer acontecer.",
    summary:
      "Marketplace integrado para conectar organizadores a fornecedores, prestadores, fotógrafos e empresas especializadas do setor de eventos.",
    phase: "EVORA Market · Marketplace de Serviços",
    status: "Implementado em homologação — pronto para validação operacional",
    scope: [
      "Catálogo de serviços por categoria, região atendida e faixa de preço.",
      "Solicitação de orçamento vinculada diretamente ao evento da organização.",
      "Envio de propostas comerciais com transparência de comissão e aceite explícito.",
      "Acompanhamento de pedidos até a conclusão e avaliações pós-entrega.",
    ],
    dependencies: [
      "Ativação de repasses automáticos via split de pagamento quando o gateway estiver conectado.",
    ],
  },
  {
    slug: "production",
    number: "04",
    name: "Production",
    title: "EVORA Production",
    tagline: "Estratégia e execução, lado a lado.",
    summary:
      "Área de serviços profissionais de produção executiva, assessoria de imprensa, planejamento estratégico e CRM comercial integrado.",
    phase: "EVORA Production · Serviços Executivos & CRM",
    status: "Implementado em homologação — pronto para validação operacional",
    scope: [
      "Catálogo de serviços profissionais (imprensa, produção executiva, audiovisual, marketing e staff).",
      "Captação de leads comerciais (/contato) com rate limiting e consentimento LGPD.",
      "Pipeline CRM completo com registro de atividades, propostas comerciais e distribuição de demandas.",
      "Gestão de projetos executivos vinculados à organização e ao evento.",
    ],
    dependencies: [
      "Configuração de domínio próprio para disparos automáticos de e-mail transacional.",
    ],
  },
];

export const PRODUCT_BY_SLUG: Record<ProductSlug, ProductInfo> = {
  platform: PRODUCTS[0]!,
  tickets: PRODUCTS[1]!,
  market: PRODUCTS[2]!,
  production: PRODUCTS[3]!,
};
