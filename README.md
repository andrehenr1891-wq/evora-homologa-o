# EVORA — O ecossistema completo de eventos

Planeje. Conecte. Gerencie. Monetize.

## Estado atual

Fase 0 documental aprovada. Fase 1 em andamento (parcial, não concluída): site institucional inicial (`/`, `/sobre`, `/planos`, `/contato`, `/ajuda`, `/produtos/$slug` e minutas legais), ativos SVG/PNG em `public/brand/` e tokens nos dois temas. As páginas públicas `/marca` (Identidade) e `/sistema-visual` (Sistema visual) foram excluídas a pedido do usuário. Lovable Cloud está ativado com estrutura inicial (`organizations`, `organization_members`, `profiles`, `user_roles`, `audit_logs`). Login, cadastro, recuperação, saída, seleção/criação e alteração de organizações estão implementados, mas não validados com persistência. André aprovou homologação em projeto independente; criação e comprovação de isolamento ainda pendentes. Testes com gravação continuam bloqueados até essa comprovação e autorização explícita. Não anunciar recursos futuros como disponíveis.

## Planejamento

- [Plano executivo e roadmap 0–11](docs/plano-executivo.md)
- [Propostas e decisões pendentes](docs/decisoes-pendentes.md)
- [Matriz RBAC](docs/matriz-rbac.md)
- [Arquitetura](docs/arquitetura.md)
- [Estratégia de isolamento aprovada](docs/isolamento-de-ambientes.md)
- [Modelo e dicionário inicial](docs/modelo-de-dados.md)
- [Visão](docs/visao-do-produto.md)
- [Backlog](docs/backlog.md)
- [Segurança](docs/plano-de-seguranca.md)
- [Testes](docs/plano-de-testes.md)
- [Custos não revalidados](docs/custos.md)
- [Integrações](docs/integracoes.md)
- [Riscos](docs/riscos.md)
- [Relatório obrigatório](docs/relatorio-de-fase.md)

## Desenvolvimento local

Base existente: TanStack Start, React, TypeScript e Tailwind CSS 4.

```sh
bun install
bun run dev
bun run test --maxWorkers=2
```

O teste de roteamento existente não comprova funcionalidades de produto. Manuais de configuração dos serviços, APIs e operação serão documentados quando implementados. Não configurar produção nem inserir dados reais antes das validações previstas no plano.
