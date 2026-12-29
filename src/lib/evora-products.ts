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
      "Núcleo de gestão 360° para organizações, eventos, Command Center, equipes, documentos privados, orçamentos, financeiro, esportes, fotografia, IA e assinaturas.",
    phase: "EVORA Platform · Núcleo Integrado",
    status: "Gestão 360° multi-tenant para produtoras e organizadores",
    scope: [
      "Organizações multi-tenant com RBAC granular (19 papéis e 52 permissões) e isolamento RLS.",
      "Command Center e Visão 360° com calculadora de ponto de equilíbrio (break-even) e saúde operacional.",
      "Gestão de eventos com editor rico, imagens, programação, locais, tarefas e documentos privados.",
      "Orçamentos previstos vs. realizados por categoria e fluxo de caixa separado (GMV × Receita).",
      "Gestão de fornecedores, patrocinadores, cotas e controle de contrapartidas.",
      "Especialização para eventos esportivos (peito, kits, tempos) e galerias de fotografia.",
      "Assistente de IA modular com aprovação humana e automações omnichannel.",
    ],
    dependencies: [
      "Configuração de domínio próprio para e-mail transacional e White-label.",
      "Chave opcional de provedor de IA para respostas generativas externas.",
    ],
  },
  {
    slug: "tickets",
    number: "02",
    name: "Tickets",
    title: "EVORATICKETS",
    tagline: "Uma experiência que começa antes da entrada.",
    summary:
      "Sistema completo de ingressos, inscrições gratuitas e pagas, cupons, vitrine pública, carteira com QR Code individual e check-in online/offline.",
    phase: "EVORATICKETS · Ingressos e Credenciamento",
    status: "Vitrine pública, carteira digital e check-in em campo",
    scope: [
      "Vitrine pública (/ingressos) com filtros por categoria, cidade e faixa de preço.",
      "Lotes, cupons percentuais ou fixos e cálculo transparente no checkout.",
      "Carteira do Participante (/meus-ingressos) com QR Code visual escaneável e transferência segura.",
      "Webhooks assinados e máquina de estados para Asaas, Mercado Pago e Stripe.",
      "Check-in em campo online e offline (PWA com IndexedDB e Service Worker).",
    ],
    dependencies: [
      "Credenciais do gateway de pagamento (Asaas, Mercado Pago ou Stripe) para cobranças pagas.",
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
    status: "Catálogo, solicitações e propostas integradas",
    scope: [
      "Catálogo de serviços por categoria, região atendida e faixa de preço.",
      "Solicitação de orçamento vinculada diretamente ao evento da organização.",
      "Envio de propostas comerciais com transparência de comissão e aceite explícito.",
      "Acompanhamento de pedidos até a conclusão e avaliações pós-entrega.",
    ],
    dependencies: ["Ativação de split de pagamento conforme credenciais do gateway conectado."],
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
    status: "Produção executiva e CRM comercial integrado",
    scope: [
      "Catálogo de serviços profissionais (imprensa, produção executiva, audiovisual, marketing e staff).",
      "Captação de leads comerciais (/contato) com rate limiting e consentimento LGPD.",
      "Pipeline CRM completo com registro de atividades, propostas comerciais e distribuição de demandas.",
      "Gestão de projetos executivos vinculados à organização e ao evento.",
    ],
    dependencies: ["Configuração de provedor SMTP/WhatsApp para disparos automáticos externos."],
  },
];

export const PRODUCT_BY_SLUG: Record<ProductSlug, ProductInfo> = {
  platform: PRODUCTS[0]!,
  tickets: PRODUCTS[1]!,
  market: PRODUCTS[2]!,
  production: PRODUCTS[3]!,
};
