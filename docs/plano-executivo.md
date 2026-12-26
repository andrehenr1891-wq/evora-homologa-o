# Plano executivo revisado — EVORA

Estado: Fase 0 documental aprovada por André; Fase 1 em andamento (parcial, não concluída). Não autoriza avanço automático entre fases.

## Objetivo e limites

Construir o ecossistema integrado Platform, Tickets, Market e Production. Preservar o prompt: funcionalidades reais, dados persistentes, isolamento por organização, dinheiro íntegro, testes e documentação. Não construir todos os módulos de uma vez; não prometer clientes, métricas ou integrações inexistentes.

A base existente é TanStack Start/React/TypeScript/Tailwind com `SiteShell` compartilhado, páginas institucionais iniciais e minutas legais (`/`, `/sobre`, `/planos`, `/contato`, `/ajuda`, `/produtos/$slug`, `/termos`, `/privacidade`, `/cookies`, `/cancelamento`), autenticação única (`/auth`, `/reset-password`) e gestão inicial de organizações (`/organizacoes`). As páginas públicas `/marca` e `/sistema-visual` foram excluídas a pedido explícito do usuário, preservando os arquivos vetoriais em `public/brand/` e o [manual de marca](manual-de-marca.md). Lovable Cloud está ativado no projeto atual (reservado para produção), com as 5 tabelas iniciais (`organizations`, `organization_members`, `profiles`, `user_roles`, `audit_logs`), mas testes com gravação permanecem bloqueados até comprovação da homologação independente (P03 aprovada).

## Arquitetura proposta

Uma aplicação modular, login único, organizações e papéis por vínculo, autorização no servidor e RLS no banco. Manter TanStack Start em vez do Next.js recomendado (P02); adotar Lovable Cloud para PostgreSQL, autenticação e arquivos. Segredos só no servidor, arquivos privados e links temporários. Integrações atrás de adaptadores, configuradas e testadas na fase apropriada. Executor de tarefas longas será escolhido somente quando necessário.

```text
Site público | Organizador | Fornecedor/Parceiro | Participante | Admin EVORA
                              |
                Validação + autorização por ação
                              |
 Identidade -> Eventos -> Financeiro -> Tickets -> Market / Production
                              |
               PostgreSQL/RLS + arquivos + auditoria
                              |
             Integrações reais, quando configuradas
```

Estrutura planejada: `src/routes` para páginas e APIs; `src/modules/<dominio>` para regras e validações; `src/components` para interface/marca; `src/lib` para infraestrutura; `src/test` para testes; `docs` para documentação. Criar módulos apenas na fase em que forem necessários, preservando a estrutura existente.

## Fases, dependências e aceite

| Fase | Escopo e dependências | Critério de aceite verificável |
|---|---|---|
| 0 — Discovery e planejamento | Auditoria documental, visão, arquitetura, mapa completo, modelo inicial, RBAC, riscos, custos, identidade proposta e pendências | Documentos consistentes, propostas identificadas e apresentação para aprovação; sem declarar módulos prontos |
| 1 — Identidade e fundação | Após aprovação da 0: validar marca, SVG/PNG e manual; Design System escuro/claro; site institucional; Lovable Cloud; login, recuperação, organizações, convites, RBAC, Master Admin, auditoria e formulário comercial | Cadastro/verificação/retorno, duas organizações isoladas, permissões recusadas no servidor, convite/revogação testados, lead persistido e visível ao admin; teclado e celular; integração pendente claramente indicada |
| 2 — Core de eventos | Após 1: dashboard, eventos/estados/histórico, categorias, locais, fuso, programação, tarefas/dependências, calendário, equipe/escalas, ocorrências, documentos privados e página pública | Criar/editar/duplicar/arquivar/cancelar evento; transições válidas, tarefas e documentos persistentes; números com origem identificável; sem acesso cruzado |
| 3 — Orçamento e financeiro | Após 2: itens/categorias, previsto/realizado, aprovação, impostos configuráveis, contas, centros de custo, receitas/despesas, pagar/receber, fluxo, conciliação, relatórios e exportações | Cálculos em centavos testados, permissão financeira, histórico/estorno, filtros e arquivos exportados exercitados; não confundir GMV e receita |
| 4 — Fornecedores e patrocinadores | Após 2; integração financeira após 3: perfis, região, serviços, portfólio, documentos, propostas, contratos, cotas e contrapartidas | Solicitar/propor/contratar e acompanhar entregas com registros reais; acesso externo restrito ao vínculo; testes de autorização |
| 5 — Tickets | Após 2/3 e aprovação de contrato/provedor: lotes, estoque, inscrições, cupons, checkout, taxas, pagamentos, webhooks, reembolso, repasse, QR, credenciamento online/offline e área do participante | Compra e credenciamento completos em homologação, assinatura/idempotência, recálculo no servidor, disponibilidade e duplicidade testadas; estoque público só por opção do organizador; limite offline documentado |
| 6 — Market | Após 4; pagamentos/comissões após 5: catálogo, busca/filtros, disponibilidade, orçamento, proposta, contratação, pedidos e avaliações | Jornada persistente de solicitação a conclusão; avaliações e comissões conforme regras aceitas; nenhum split anunciado sem teste |
| 7 — Production e CRM | Após lead da 1 e fornecedores da 4; financeiro conforme 3/5: serviços, profissionais, oportunidades, distribuição, pipeline, propostas, contratos, agenda, atividades e notificações | Lead recebido, distribuído e acompanhado até contratado/perdido/concluído; histórico e permissões; notificações só quando configuradas |
| 8 — Esportes e fotografia | Após 2/5: equipes, idade/modalidade/distância, tamanhos/kits, numeração, etiquetas, retirada, resultados/classificações; galerias, miniaturas, compra e download autorizado | Inscrição, kit e impressão exercitados; compra/entrega de foto autorizada; acesso e comissões testados; sem reconhecimento facial padrão nem cronometragem simulada |
| 9 — IA e automações | Após módulos que fornecerão dados: assistente, planejamento, orçamento, descrições, relatórios, recomendações; Gateway proposto, autorização, custo e falhas | Chamadas reais autorizadas, limites e custo observáveis, falhas tratadas, aprovação humana e proteção de dados; sem envio confidencial não autorizado |
| 10 — Assinaturas | Após 1/5 e regras comerciais aprovadas: planos, recursos/limites, cobrança, upgrade/downgrade, cancelamento, inadimplência, histórico e white-label avançado quando definido | Cobrança em sandbox, direitos por plano e transições testados; preços/taxas configuráveis, vigência documentada; white-label só anunciado se validado |
| 11 — Hardening e lançamento | Após aprovação dos módulos do escopo lançado: segurança, carga, recuperação, backup, observabilidade, suporte, revisão jurídica e checklist | Evidências técnicas, legais e operacionais aprovadas; restauração e fluxos críticos exercitados; publicar só o escopo real e validado |

As fases 4 e 7 não precisam de pagamento para fluxo comercial documental, mas qualquer cobrança depende da Fase 5. A assinatura e recursos avançados não são habilitados antes da Fase 10. Cada fase termina com relatório, evidências e nova aprovação.

## Marca e experiência

O board enviado orienta símbolo E curvo, lettering EVORA, gradiente controlado e ambiente tecnológico. Cores: Midnight #0B1220, Navy #111C32, Cyan #06B6D4, Blue #2563EB, Violet #7C3AED, White #F8FAFC e Muted #94A3B8; cores semânticas conforme prompt. Montserrat para títulos, Inter para interface e JetBrains Mono para dados técnicos. Tema escuro inicial e claro alternativo.

Fase 0 apresentou a direção. Fase 1 aprovou a identidade visual atual e preservou o logotipo horizontal/vertical/isolado/mono/negativo/claro/escuro, favicon, ícone e versão documental em `public/brand/` e o manual v1.0 em `docs/manual-de-marca.md` (prova de impressão pendente; INPI/domínio/redes não verificados). As páginas públicas `/marca` e `/sistema-visual` foram excluídas a pedido do usuário. Os tokens de cor, tipografia e componentes shadcn/ui seguem em `src/styles.css` e `src/components/ui/`. Números e telas ilustrativas do board não são dados reais.

## Banco e permissões

Modelo inicial e dicionário: `docs/modelo-de-dados.md`. Matriz dos 11 perfis: `docs/matriz-rbac.md`. Dados organizacionais, pessoais, globais e comerciais EVORA têm escopos distintos; vínculo a uma organização não dá acesso às demais. Participante vê próprios ingressos; um fornecedor vinculado vê somente itens atribuídos. Sessões e identidade serão integradas ao serviço de autenticação, sem duplicar senhas.

## Propostas e dependências

P01–P12 estão em `docs/decisoes-pendentes.md`, com responsável, impacto e momento. Lançamento após a Fase 4, piloto pagante, Asaas, taxa mínima e acesso somente web não são decisões aprovadas. Aprovar a direção não autoriza contratos ou cobrança. Disponibilidade da marca, domínio, jurídico, orçamento e organizadores pilotos continuam pendentes.

## Custos, riscos e pré-operação

Valores herdados em `docs/custos.md` e `docs/integracoes.md` não foram revalidados: são referências, não orçamento vigente. Antes de contratar, estimar fixos, uso, tarifas, serviços profissionais e contingência com volumes e teto aprovados por André. Não há total mensal confiável ainda.

Antes de qualquer piloto com dados reais: autorização, RLS e arquivos privados testados; monitoramento básico e responsável por incidentes; retenção/privacidade revisadas; cópias de banco/arquivos e restauração em ambiente isolado. Antes de cobrança: contrato e regras de taxas, reembolsos, repasses e conciliação. A Fase 11 aprofunda esses controles; não os adia para depois de um lançamento antecipado.

## Documentação, validação e aprovação

Fase 0: visão, arquitetura, plano completo, modelo/dicionário, RBAC, integrações/custos, riscos, segurança, testes e propostas. Fase 1: manual de marca, componentes, instalação/configuração e Master Admin. Fases 2–10: APIs e manuais por domínio/organizador/fornecedor/participante atualizados com o código. Antes de dados reais: operação, backup e recuperação. Fase 11: guia de publicação e checklist final.

O relatório obrigatório está em `docs/relatorio-de-fase.md`. Cada recurso terá classificação e evidência. Compilação aprovada não comprova funcionamento. Não houve implementação de funcionalidades, mudança de banco, ativação de serviço ou teste E2E nesta revisão documental.

## Aprovação solicitada

Aprovar a conclusão documental da Fase 0 e autorizar a execução da Fase 1 com a arquitetura proposta, respeitando as validações anteriores à implementação de marca e permissões. As decisões comerciais futuras ficam pendentes até seu momento. Nenhuma fase posterior, contratação ou lançamento está automaticamente autorizado.
