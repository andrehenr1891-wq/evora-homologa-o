# Matriz RBAC proposta — P11

Estado: contrato de domínio da Fase 1 implementado em `src/modules/identity/rbac.ts` (com testes unitários em `src/test/rbac.test.ts`); tabelas `roles`, `permissions`, `role_permissions`, `member_roles`, `platform_admins` e `invitations` ainda aguardam migration em homologação (ver [plano de migração](plano-migracao-fase-1.md)). Negar por padrão. Perfis são conjuntos de permissões, não uma escala linear de autoridade. Uma pessoa pode ter diferentes perfis por organização.

Legenda: O = organização ativa; E = evento atribuído; P = próprios dados ou vínculo contratado; G = administração global EVORA; — = negado. C = consultar; A = criar/alterar; AP = aprovar; PUB = publicar; EX = exportar. A não inclui apagar histórico financeiro.

| Perfil | Organização / membros | Eventos / publicação | Planejamento / documentos | Financeiro / aprovação | Exportações | Catálogo / propostas | Ingressos / check-in | Administração |
|---|---|---|---|---|---|---|---|---|
| Master Administrator | C G; gestão específica auditada | Metadados G; sem acesso livre a conteúdo | Somente suporte autorizado | Operações EVORA com permissão específica | Dados EVORA autorizados | Gestão global específica | Suporte autorizado | G auditado |
| Organization Owner | C/A O; delegar membros | C/A/PUB O | C/A O | C/A/AP O | O por domínio | C/A/AP O | C/A O; check-in atribuído | Configuração O |
| Organization Administrator | C/A O; sem promover a Owner | C/A/PUB O | C/A O | C O; A/AP só com permissão financeira | O não financeiro; financeiro separado | C/A O; contratar com permissão | C/A O; check-in atribuído | Configuração O sem transferência de propriedade |
| Event Manager | C equipe E; convite delegado | C/A/PUB E se autorizado | C/A E | C orçamento E; sem movimentar/aprovar dinheiro | E não financeiro | C/A proposta E; sem contratar por padrão | C/A configuração E; sem reembolso | — |
| Financial Operator | C mínimo O | C O | C documentos financeiros O | C/A O; AP por permissão separada | Financeiro O | C valores e contratos O | C pedidos O; reembolso por permissão | — |
| Collaborator | C equipe E mínimo | C E | C/A tarefas próprias E; documentos atribuídos | — | — | — | Check-in somente com permissão E | — |
| Supplier | P | C mínimo evento vinculado | Documentos próprios e atribuídos P | C recebimentos próprios P | P autorizado | C/A catálogo e propostas P | — | — |
| Service Provider | P | C mínimo evento vinculado | Documentos e entregas P | C recebimentos próprios P | P autorizado | C/A serviços e propostas P | — | — |
| Photographer | P | C mínimo evento vinculado | C/A conteúdo próprio autorizado | C vendas/comissões próprias P | P autorizado | C/A propostas P | — | — |
| Sponsor | P | C mínimo evento vinculado | C contrapartidas/contratos P | C contrato próprio P | P autorizado | C patrocínio próprio P | — | — |
| Participant | Próprio perfil, sem membros | C página pública | — | C comprovantes próprios P | Próprios dados P | — | C ingressos P; cancelamento conforme regras; sem check-in operador | — |

## Aplicação técnica proposta

- Permissões por ação e domínio: consultar, criar, alterar, aprovar, publicar, exportar, gerir membros, contratar, reembolsar e operar check-in são independentes.
- Conferir sessão, participação ativa e escopo em cada requisição; RLS reforça acesso aos registros. Alteração de papel não é permitida pela edição do próprio perfil.
- Vínculos externos dão acesso só aos dados explicitamente atribuídos; nunca a toda a organização cliente.
- Reembolso, repasse, alteração de taxa, concessão de papel e suporte exigem permissões específicas e auditoria.
- Convidar exige gestão de membros e conjunto delegável; ninguém concede Owner ou Master Administrator pela rotina de convite.
- Suporte exige autorização, motivo, prazo e escopo; credencial administrativa não equivale a acesso livre a clientes.
- A Fase 1 implementa identidade e membros; permissões de módulos futuros só entram quando esses módulos existirem. Não mostrar ações inexistentes.

## Aceite

Testar todas as permissões positivas e negativas implementadas, acesso cruzado A/B, evento não atribuído, exportação não autorizada, elevação de perfil e revogação na próxima requisição. Conferir também chamadas diretas ao servidor, não só botões. A política de quem aprova despesas e limites monetários permanece decisão comercial pendente, não regra implícita.
