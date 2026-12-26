# Plano de testes

Uma compilação aprovada não prova que o sistema funciona. Cada critério de aceite tem um teste ou uma evidência ligada a ele.

| Camada | O que cobre | Ferramenta | Desde |
|---|---|---|---|
| Unidade | Cálculos, permissões, estados, validações | Vitest | Fase 0 |
| Integração | Banco, RLS, login, arquivos, webhooks | Vitest com banco de teste | Fase 1 |
| Ponta a ponta | Jornadas completas no navegador | Playwright | Fase 1 |
| Segurança | Acesso cruzado, elevação de perfil, valor alterado | Roteiro próprio e revisão | Fase 1 |
| Carga e recuperação | Pico de vendas, restauração de backup | A definir | Restauração antes de dados reais; carga e revisão na 11 |

## Provas obrigatórias da Fase 1

1. Com duas organizações reais de teste, pessoa da A tenta ler e gravar em cada tabela da B. Toda tentativa falha.
2. Colaborador chama diretamente a função de convidar. Recebe recusa.
3. Pessoa removida tenta usar a sessão aberta. Recebe recusa.
4. Convite usado, vencido ou com e-mail diferente é recusado.
5. Ninguém consegue se tornar Master Administrator pela aplicação.
6. Formulário de demonstração com dados inválidos é recusado no servidor.

## Provas das fases de dinheiro

- O valor enviado pelo navegador é ignorado; o servidor recalcula.
- O mesmo webhook recebido duas vezes gera um lançamento só.
- Webhook com assinatura inválida é recusado e registrado.
- GMV, receita EVORA e repasse fecham em centavos.
- QR já utilizado é recusado quando o aparelho está online.

## Regras

- Dados de teste têm marca própria e ficam fora da produção.
- Defeito corrigido ganha um teste que falhava antes da correção.
- Recurso sem evidência é classificado como "Implementado, não validado".

## Atualização técnica (Fase 1 em andamento)

- **Unitários e roteamento (`bun run test --maxWorkers=2`):** cobrem validação de organizações (`identity.test.ts`), roteamento ativo/negativo das rotas excluídas (`app-routing.test.tsx`) e catálogo/autorização RBAC dos 11 perfis (`rbac.test.ts`).
- **E2E (`playwright.config.ts` e `tests/e2e/public-routes.spec.ts`):** Chromium instalado e suíte somente leitura **executada em 26/12/2026** com `PLAYWRIGHT_BASE_URL=http://localhost:8080 bun run test:e2e --workers=1` — **5/5 testes aprovados** (home sem links removidos, 404 em `/marca` e `/sistema-visual`, 12 rotas institucionais/produtos/minutas legais, redirecionamento de `/organizacoes` sem sessão para `/auth`, orientação em `/reset-password` sem link). **Testes E2E com gravação (cadastro, login real, organizações A/B, convites, Master Admin e auditoria) permanecem bloqueados até comprovação da homologação independente.**

## Evidência por fase

Aplicar os critérios do plano executivo e registrar resultado, data, ambiente e evidência no relatório de fase. Nesta revisão documental não foram executados testes de funcionalidades, RLS ou E2E. O teste existente de roteamento não comprova os módulos. Cada regra implementada terá teste específico; não testar proposta como se já fosse recurso pronto.
