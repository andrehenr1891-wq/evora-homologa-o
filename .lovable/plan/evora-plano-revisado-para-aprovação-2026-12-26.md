# EVORA — plano revisado para aprovação

## Resultado solicitado

Concluir o planejamento da Fase 0, preservando o ecossistema integrado e a execução de uma fase por vez. A revisão documental não inicia funcionalidades da Fase 1.

## Fase 0 revisada

- Visão e arquitetura sem decisões comerciais apresentadas como aprovadas.
- Roadmap completo das fases 0 a 11 com dependências e critérios de aceite.
- Modelo inicial, mapa relacional por domínio e dicionário da fundação, sem criar tabelas agora.
- Matriz proposta dos 11 perfis, com escopo organizacional, de evento, próprio e administrativo.
- Identidade visual proposta pelo board; arquivos existentes sujeitos à validação. Manual e Design System completos ficam na Fase 1.
- Registro P01–P12 com responsáveis, alternativas e momento de decisão.
- Custos herdados explicitamente não revalidados; orçamento depende de volume e teto aprovados.
- Controles de segurança, monitoramento, cópias e restauração antes de qualquer piloto com dados reais.
- Relatório obrigatório de 22 itens e cinco classificações de recursos.

## Arquitetura proposta

Manter TanStack Start, React, TypeScript estrito, Tailwind e interface reutilizável. Usar Lovable Cloud para PostgreSQL, autenticação e arquivos; login único, autorização no servidor e RLS. É uma adaptação explícita ao Next.js recomendado no prompt. Módulos nascem progressivamente; integrações só operam com configuração e testes reais.

## Sequência de execução

| Fase | Entrega | Aceite principal |
|---|---|---|
| 0 | Planejamento e propostas | Documentos consistentes e aprovação explícita |
| 1 | Marca/manual, Design System, site, login, organizações, RBAC, admin, auditoria e formulário | Cadastro e isolamento testados; lead persistido; acesso por teclado/celular |
| 2 | Eventos, tarefas, equipe, documentos e dashboard | Gestão persistente, transições e permissões testadas; métricas reais |
| 3 | Orçamento e financeiro | Cálculos corretos, histórico, exportações e acesso financeiro testados |
| 4 | Fornecedores e patrocinadores | Propostas, contratos e entregas persistentes com acesso restrito |
| 5 | Tickets e pagamentos, QR/check-in online e offline | Compra e credenciamento em homologação; assinatura/idempotência e limite offline comprovados |
| 6 | Market | Solicitação, proposta, contratação e pedidos reais; comissões aceitas |
| 7 | Production e CRM | Oportunidades distribuídas e acompanhadas com histórico |
| 8 | Esportes e fotografia | Inscrição/kit/impressão e compra/download autorizado testados |
| 9 | IA e automações | Uso real autorizado, falhas tratadas e custos monitorados |
| 10 | Assinaturas e comercialização | Cobranças, limites e mudanças de plano testados |
| 11 | Hardening e lançamento | Segurança, recuperação, carga e revisão jurídica aprovadas para o escopo lançado |

Cada fase depende de aprovação da anterior e termina com testes, evidências e relatório. Cobranças dependem da integração de pagamentos; recursos futuros não serão anunciados como disponíveis.

## Decisões que continuam propostas

- P01: avaliar lançamento limitado após a Fase 4; piloto pagante é opcional.
- P02: arquitetura TanStack Start + Lovable Cloud, para aprovação neste plano.
- P03: ambientes efetivamente separados antes de testar persistência na Fase 1; custo a aprovar.
- P04: comparar Asaas, Mercado Pago e Stripe; nenhum provedor escolhido.
- P05: taxas, comissões e eventual mínimo por ingresso; nenhum valor aprovado.
- P06: organização própria ou vínculo restrito para fornecedores e parceiros.
- P07: acesso web inicial; aplicativo de lojas fora do escopo proposto.
- P08: orçamento, volumes, teto mensal e contingência.
- P09: validar identidade pelo board antes de finalizar marca na Fase 1.
- P10: e-mail/senha com verificação, recuperação e Google em login único.
- P11: matriz RBAC mínima, a validar antes de implementar permissões.
- P12: pilotos sequenciais e avaliação de Belo Horizonte/região; organizadores e metas a definir.

Aprovar a direção não aprova automaticamente propostas futuras, preços, contratos ou lançamento. Marca e permissões serão validadas antes de suas implementações. Pendências futuras não bloqueiam partes da fundação que não dependem delas.

## Gate antes de dados reais

Isolamento e permissões testados, arquivos protegidos, monitoramento de erros, responsável por incidentes, retenção e revisão jurídica, cópias de banco/arquivos e restauração comprovadas. Antes de cobrança, validar taxas, contrato, reembolsos, repasses e conciliação. Não esperar a Fase 11 para controles necessários a um piloto antecipado.

## Detalhes técnicos e documentação

O plano executivo em `docs/plano-executivo.md` reúne critérios detalhados e dependências. O modelo e dicionário estão em `docs/modelo-de-dados.md`; a matriz em `docs/matriz-rbac.md`; propostas em `docs/decisoes-pendentes.md`; o relatório em `docs/relatorio-de-fase.md`. APIs e manuais de cada público serão escritos junto aos módulos. Segurança, custos, integrações e testes foram ajustados sem alterar o aplicativo.

## Limites da revisão

Não foram ativados serviços, criadas tabelas ou implementadas funcionalidades. Não houve testes E2E de módulos nem confirmação externa de preços, disponibilidade jurídica da marca ou conexões de serviços. Os valores anteriores são referências não confirmadas, não orçamento aprovado.

## Aprovação solicitada

Aprovar a conclusão documental da Fase 0 e autorizar a Fase 1 nos limites deste plano. Não autoriza fases posteriores, contratos, cobrança ou publicação comercial; cada passagem exige nova aprovação explícita.
