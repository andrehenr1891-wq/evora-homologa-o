# Arquitetura técnica

Uma aplicação única, dividida em módulos por domínio, com um banco relacional planejado: dados de organização terão isolamento; dados pessoais, globais e comerciais EVORA terão regras próprias. Nada disso está implementado nesta fase.

## Auditoria do ambiente (atualizada em 26/12/2026)

| Item | Estado encontrado |
|---|---|
| Projeto | Base web EVORA com páginas institucionais iniciais (`/`, `/sobre`, `/planos`, `/contato`, `/ajuda`, `/produtos/$slug` e minutas legais), `/auth`, `/reset-password` e `/organizacoes`. Páginas `/marca` e `/sistema-visual` excluídas a pedido do usuário |
| Base existente | TanStack Start, React 19, TypeScript estrito, Tailwind CSS 4, shadcn/ui |
| Testes | Vitest e Testing Library (unitários/roteamento/RBAC) e `@playwright/test` configurado em `playwright.config.ts` (`tests/e2e/public-routes.spec.ts`, somente leitura) |
| Banco, login e arquivos | Lovable Cloud ativado no projeto atual (reservado para produção). Tabelas iniciais: `organizations`, `organization_members`, `profiles`, `user_roles` e `audit_logs`, com RLS e RPCs transacionais. Testes com gravação bloqueados até comprovação da homologação independente |
| Versionamento | Git ativo (`.env` com chaves públicas/URL do projeto atualmente versionado; não há `service_role` ou segredos privados no repositório) |
| Serviços externos | Lovable Cloud conectado; e-mail transacional, pagamentos, mapas, WhatsApp, IA e cronometragem ainda não configurados |
| Publicação | Projeto ainda não publicado |

## Stack

| Camada | Documento original | Base existente / proposta | Motivo |
|---|---|---|---|
| Aplicação | Next.js, App Router | TanStack Start | É a base web que a Lovable constrói e hospeda. A adaptação ao framework existente é a proposta P02 e depende de aprovação |
| Interface | React, TypeScript, Tailwind, shadcn/ui | Igual | Sem mudança |
| Servidor | Server Actions, Route Handlers | Funções de servidor e rotas de API do TanStack Start | Papel equivalente, com validação Zod |
| Banco | PostgreSQL, Supabase | PostgreSQL no Lovable Cloud | Mesma tecnologia de banco, com RLS e migrations |
| Login | Supabase Auth | Autenticação do Lovable Cloud | Mesmo papel |
| Arquivos | Supabase Storage | Armazenamento do Lovable Cloud | Buckets privados e links temporários |
| Hospedagem | Vercel | Lovable | Um fornecedor a menos |
| Tarefas longas | Railway | Mecanismo a definir na fase que precisar de tarefas longas | Não contratar nem prometer um executor sem validar limites e disponibilidade |

O código pode ser sincronizado com o GitHub. Se a hospedagem mudar no futuro, as regras de negócio e o banco são reaproveitáveis; rotas e funções de servidor precisariam de adaptação.

## Camadas

```text
Site público      Área do organizador      Painel EVORA      Área do participante
      \                   |                     |                    /
       +------------------+---------------------+-------------------+
                                  |
                     Funções de servidor (Zod + autorização)
                                  |
        identidade | eventos | planejamento | financeiro | ingressos | market
                                  |
              PostgreSQL com RLS   |   Arquivos privados   |   Auditoria
                                  |
          Adaptadores: pagamento, e-mail, mapas, IA, WhatsApp (sob demanda)
```

## Estrutura de diretórios

Evolui a partir da estrutura do documento original, ajustada às convenções do framework. Pastas de módulos nascem na fase em que o módulo é construído.

```text
src/
  routes/                páginas e rotas de API
    index.tsx            site inicial
    sobre.tsx            institucional
    planos.tsx           planos de referência (cobrança indisponível)
    contato.tsx          status do formulário comercial (aguarda crm_leads)
    ajuda.tsx            central de ajuda inicial
    termos.tsx           minuta legal
    privacidade.tsx      minuta LGPD
    cookies.tsx          minuta de cookies
    cancelamento.tsx     minuta de cancelamento e reembolso
    produtos/$slug.tsx   páginas planejadas (platform, tickets, market, production)
    auth.tsx             login único, cadastro e recuperação
    reset-password.tsx   redefinição de senha via link de recuperação
    _authenticated/      layout protegido (organizacoes.tsx iniciado)
    api/public/          webhooks assinados (fases futuras)
  modules/<dominio>/     regras, validação e sessão do domínio (identity iniciado)
  components/ui/         componentes shadcn/ui
  components/brand/      SiteShell e ativos/referências
  components/institutional/ cabeçalhos e seções reutilizáveis das páginas institucionais
  lib/                   server functions, utilitários e catálogo de produtos
docs/                    documentação que reflete o código
scripts/brand/           gerador dos arquivos de marca
```

## Requisitos do prompt e propostas técnicas

1. **Aplicação única, modular.** Quatro aplicações separadas multiplicariam login, permissão e manutenção sem ganho hoje.
2. **Isolamento no banco.** RLS em toda tabela de organização. O servidor verifica a permissão e o banco verifica de novo.
3. **Dinheiro em centavos inteiros.** Nunca número decimal aproximado.
4. **Proposta técnica:** lançamentos financeiros somente acrescentados; correção por estorno, a validar no domínio financeiro.
5. **Integração atrás de adaptador.** Pagamento, e-mail e IA têm uma interface interna, para trocar de fornecedor sem reescrever módulo.
6. **Preços e taxas em tabela de configuração,** com data de vigência.

## Estratégia de ambientes — P03 aprovada em 26/12/2026

| Ambiente | Onde | Dados |
|---|---|---|
| Desenvolvimento | Prévia do projeto de homologação, após criação e conferência | Apenas exemplos fictícios após autorização dos testes |
| Homologação | Projeto independente com Lovable Cloud próprio; criação pendente | Contas e arquivos próprios, credenciais exclusivas de teste |
| Produção | Projeto atual reservado para a versão oficial; ainda não publicado | Nenhuma conta ou organização de teste; dados reais somente após gate pré-operacional |

A prévia e a publicação de um mesmo projeto compartilham dados. Uma prévia ou um rascunho não será tratado como isolamento suficiente de serviços. Antes de testar persistência, comprovar separação de dados, contas, arquivos, credenciais e serviços e obter autorização explícita para os testes. Não usar dados reais sem autorização. A aprovação da estratégia não comprova isolamento nem provisionamento. Procedimento e critérios em [Isolamento de ambientes](isolamento-de-ambientes.md).

A árvore de diretórios acima reflete a base atual em `src/`, indicando explicitamente os itens ainda previstos para fases futuras. A aprovação do plano não confirma disponibilidade de serviços externos.
