# Arquitetura técnica

Uma aplicação única, dividida em módulos por domínio, com um banco relacional planejado: dados de organização terão isolamento; dados pessoais, globais e comerciais EVORA terão regras próprias. Nada disso está implementado nesta fase.

## Auditoria do ambiente (26/12/2026)

| Item | Estado encontrado |
|---|---|
| Projeto | Base web, documentos e arquivos de marca existentes; página inicial ainda contém o placeholder do template |
| Base existente | TanStack Start, React 19, TypeScript estrito, Tailwind CSS 4, shadcn/ui |
| Testes | Vitest e Testing Library instalados; Playwright disponível no ambiente de desenvolvimento |
| Banco, login e arquivos | Não ativados. Lovable Cloud disponível, entra na Fase 1 |
| Versionamento | Git ativo |
| Serviços externos | Nenhuma integração operacional comprovada nesta revisão; conexões externas não foram consultadas |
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
    index.tsx            site
    entrar.tsx           login único
    _authenticated/      organizador, fornecedor, participante
    _authenticated/admin painel EVORA
    api/public/          webhooks assinados
  modules/<dominio>/     regras, validação e componentes do domínio
  components/ui/         design system
  components/brand/      logotipo
  lib/                   autorização, auditoria, erros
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

A árvore de diretórios acima é proposta, não inventário de páginas implementadas. A aprovação do plano não confirma disponibilidade de serviços externos.
