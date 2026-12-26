# Backlog e mapa de módulos

O roadmap completo das fases 0 a 11 está no [plano executivo](plano-executivo.md). Cada fase exige relatório e aprovação explícita antes da seguinte. Aqui estão o detalhamento inicial e as dependências.

## Dependências

```text
Identidade e organizações (1)
  -> Eventos e equipes (2)
       -> Orçamento e financeiro (3)
       |    -> Ingressos e pagamentos (5)
       |         -> Esportes e fotografia (8)
       |         -> Assinaturas (10)
       -> Fornecedores e patrocinadores (4)
            -> Market (6)
Site e formulário de demonstração (1)
  -> Production e CRM (7)
IA (9) lê os módulos prontos e respeita as mesmas permissões
Hardening (11) fecha o escopo que será lançado
```

## Fase 1: ordem de trabalho

1. Validar marca e manual, concluir Design System; depois ativar Lovable Cloud, login e arquivos. Implementar o modelo aprovado da fundação, com RLS e permissões, sem criar módulos futuros.
2. Login único, verificação de e-mail, recuperação de senha e saída.
3. Criar organização, seletor de organização e convites.
4. Perfis e permissões verificados no servidor e no banco.
5. Painel EVORA: organizações, pessoas, solicitações e auditoria.
6. Design system: componentes, tema escuro e claro (página pública de referência `/sistema-visual` removida a pedido do usuário).
7. Site: início, sobre, quatro produtos (`/produtos/$slug`), planos (referência), contato (status aguardando `crm_leads`), ajuda e páginas legais marcadas como minuta até a revisão jurídica.
8. "Solicitar demonstração" gravando em `crm_leads`.
9. Testes de permissão, isolamento e fluxo de cadastro.
10. Relatório da fase e pedido de aprovação.

## Fase 1: critérios de aceite

- Uma pessoa nova cria conta, confirma o e-mail, cria a organização e volta a entrar.
- Quem participa de duas organizações escolhe qual abrir e vê só os dados dela.
- Uma pessoa da organização A não lê, altera nem descobre dados da B, inclusive chamando o servidor diretamente.
- Um perfil sem permissão recebe recusa do servidor, não só um botão escondido.
- O pedido de demonstração aparece no painel EVORA.
- Toda mudança de perfil, convite e acesso de suporte aparece na auditoria.
- As telas funcionam em celular e computador, por teclado e nos dois temas.

## Fase 2: ordem de trabalho

1. Criar, editar, duplicar, arquivar e cancelar evento, com estados e histórico.
2. Local, datas, fuso horário, categoria e programação.
3. Tarefas com responsável, prazo, prioridade e dependência.
4. Calendário, linha do tempo e ocorrências.
5. Equipe do evento, funções e escala.
6. Documentos em armazenamento privado.
7. Painel inicial só com números calculados do banco.
8. Página pública do evento.

## Gates de aprovação

- Fase 0: documentação revisada e decisões pendentes identificadas; aguarda aprovação.
- Fases 1 a 11: usar os critérios do plano executivo e o [relatório obrigatório](relatorio-de-fase.md).
- Não abrir piloto com dados reais nem operação comercial sem os controles pré-operacionais, mesmo em lançamento antecipado.
