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
      "Núcleo de gestão para organizações, eventos, planejamento operacional, equipes, documentos, orçamentos e financeiro.",
    phase: "Fundação na Fase 1 · Gestão a partir da Fase 2 · Financeiro na Fase 3",
    status: "Em desenvolvimento — indisponível para operação comercial",
    scope: [
      "Organizações, vínculos multi-tenant e controle de acesso por permissões (RBAC).",
      "Gestão de eventos com estados, histórico, programação, locais e fuso horário.",
      "Cronogramas, tarefas com dependências, equipes, escalas e ocorrências.",
      "Orçamentos previstos vs. realizados, centros de custo e controle financeiro separado.",
      "Armazenamento privado de contratos e documentos com links temporários.",
      "Relatórios operacionais e financeiros derivados exclusivamente de dados reais.",
    ],
    dependencies: [
      "Comprovação de isolamento do ambiente de homologação antes dos testes com gravação.",
      "Migrations de RBAC completo, convites e auditoria expandida.",
      "Módulos das Fases 2, 3 e 4 ainda não iniciados.",
    ],
  },
  {
    slug: "tickets",
    number: "02",
    name: "Tickets",
    title: "EVORA Tickets",
    tagline: "Uma experiência que começa antes da entrada.",
    summary:
      "Módulo planejado de venda de ingressos, inscrições gratuitas e pagas, cupons, checkout, QR Code individual e credenciamento.",
    phase: "Planejado para a Fase 5",
    status: "Planejado — indisponível",
    scope: [
      "Lotes, categorias, setores, cupons, limites e regras configuráveis de cancelamento.",
      "Checkout responsivo com taxas discriminadas e sem armazenamento de dados completos de cartão.",
      "Integração real com gateway de pagamento via webhooks assinados e idempotentes.",
      "Separação contábil entre GMV, taxa de pagamento, receita EVORA e repasse ao organizador.",
      "QR Code individual com validação no servidor e sem dados pessoais expostos no código.",
      "Credenciamento online e offline (com documentação das limitações de aparelhos desconectados).",
    ],
    dependencies: [
      "Conclusão das Fases 2 e 3 (eventos e financeiro).",
      "Comparação e contratação de provedor de pagamento (proposta P04) e revisão jurídica.",
      "Definição de política comercial de taxas e reembolsos (proposta P05).",
    ],
  },
  {
    slug: "market",
    number: "03",
    name: "Market",
    title: "EVORA Market",
    tagline: "As conexões certas para fazer acontecer.",
    summary:
      "Marketplace planejado para conectar organizadores a fornecedores, prestadores, fotógrafos e empresas especializadas.",
    phase: "Planejado para a Fase 6",
    status: "Planejado — indisponível",
    scope: [
      "Cadastro e perfis comerciais de fornecedores, portfólio e catálogo de serviços.",
      "Busca e filtros por categoria, localidade, tipo de serviço, disponibilidade e avaliação.",
      "Fluxo completo de solicitação de orçamento, proposta, negociação e contratação.",
      "Registro de pedidos, documentos, contratos e avaliações verificadas.",
      "Estrutura configurável de comissões e planos de fornecedores, com aceite explícito.",
    ],
    dependencies: [
      "Conclusão da Fase 4 (fornecedores e patrocinadores).",
      "Pagamentos e regras de comissão validados na Fase 5 para intermediação financeira.",
    ],
  },
  {
    slug: "production",
    number: "04",
    name: "Production",
    title: "EVORA Production",
    tagline: "Estratégia e execução, lado a lado.",
    summary:
      "Área planejada para serviços profissionais de produção executiva, assessoria, comunicação e CRM comercial da própria EVORA.",
    phase: "Planejado para a Fase 7",
    status: "Planejado — indisponível",
    scope: [
      "Catálogo de serviços de produção executiva, consultoria, imprensa e cobertura.",
      "Captação e qualificação de oportunidades comerciais (leads).",
      "Pipeline com etapas comerciais, distribuição de demandas, propostas e contratos.",
      "Agenda operacional, atividades e histórico completo de relacionamento.",
      "Notificações por e-mail e canais contratados quando devidamente configurados.",
    ],
    dependencies: [
      "Persistência do formulário comercial (crm_leads) prevista na Fase 1.",
      "Conclusão da Fase 4 para vínculo de fornecedores e prestadores.",
      "Configuração de domínio próprio e serviço de e-mail transacional.",
    ],
  },
];

export const PRODUCT_BY_SLUG: Record<ProductSlug, ProductInfo> = {
  platform: PRODUCTS[0]!,
  tickets: PRODUCTS[1]!,
  market: PRODUCTS[2]!,
  production: PRODUCTS[3]!,
};
