# EVORA — estratégia de isolamento

P03 aprovada por André em 26/12/2026, considerando possíveis custos adicionais de uso. Esta aprovação define a estratégia; não comprova a criação do ambiente, não autoriza os testes com gravação nem um piloto real.

## Separação escolhida

- Produção: reservar o projeto atual para a versão oficial. Não criar contas nem organizações de teste nele.
- Homologação: criar um projeto independente por Remix, com Lovable Cloud próprio. Copiar apenas código e estrutura, nunca dados reais.
- Desenvolvimento com dados: trabalhar na prévia do projeto de homologação após conferir o isolamento e receber autorização para os testes.
- A prévia e a versão publicada de um mesmo projeto compartilham dados; endereços diferentes não bastam.
- Rascunhos não são a estratégia aprovada: podem compartilhar dados oficiais e reutilizar segredos ou serviços reais.

## Criação e responsabilidades

1. André usa o nome do projeto no editor → Settings → General → Project actions → Remix project. Nome sugerido, não escolhido: EVORA — Homologação.
2. André informa o nome ou link do projeto criado. A conferência de Lovable Cloud, contas, arquivos e serviços deve ocorrer no chat desse projeto; leitura de código de outro projeto não comprova isolamento dos dados.
3. A equipe técnica confere a cópia e registra evidências sem inserir contas ou dados de teste. Se qualquer separação estiver incerta, mantém o bloqueio.
4. Após apresentar o resultado, solicita autorização explícita de André para os testes com gravação.

Remix não sincroniza automaticamente com o original. A documentação informa que a estrutura é copiada sem registros ou contas; os valores de segredos e as conexões externas precisam de configuração própria. Isso deve ser conferido, não presumido. Não publicar a cópia como aplicação oficial.

## Conferência obrigatória antes de gravar

| Item | Evidência necessária | Situação nesta decisão |
|---|---|---|
| Projetos e Lovable Cloud | Identificar recursos distintos, incluindo destinos efetivos das chamadas da aplicação | Pendente |
| Contas e sessões | Confirmar serviço de acesso próprio e configurações de login, confirmação e recuperação destinadas à homologação | Pendente |
| Dados e estrutura | Confirmar estrutura esperada e ausência de registros reais copiados | Pendente |
| Arquivos | Confirmar armazenamento próprio e ausência de referências a arquivos privados de produção | Pendente |
| Credenciais e conexões | Revisar nomes e destinos sem expor valores; configurar apenas credenciais de teste | Pendente |
| E-mail | Restringir envios a destinatários de teste autorizados; nenhum contato com clientes reais | Pendente |
| Pagamentos e outros serviços | Manter cobrança real desativada; sandbox exclusivo quando aplicável | Pendente |
| Automação | Conferir tarefas e destinos externos; nenhuma execução real não autorizada | Pendente |
| Liberação | Relatório de conferência e autorização explícita de André para os testes | Pendente |

Qualquer item não comprovado mantém os testes com gravação bloqueados. Não usar segredo, conexão ou dados de produção como atalho.

## Testes depois da autorização

Somente na homologação, com dados fictícios identificados e contas de teste autorizadas:

- Cadastro, confirmação, entrada, saída e recuperação de senha.
- Criação e alteração de organizações; vínculo do criador e auditoria.
- Duas organizações A/B e usuários com papéis distintos: comprovar que A não lê nem altera B; usuário sem vínculo não acessa a organização.
- Recusa de alterações de papel não autorizadas e efeitos de revogação nos fluxos disponíveis.
- Registrar cenário, ambiente, resultado e evidência, sem tratar teste não executado como aprovado.

## Promoção para produção

Levar apenas alterações aprovadas de código e estrutura, nunca contas, dados ou arquivos de teste. Revisar configurações próprias do destino e compatibilidade das alterações; não substituir o banco de produção pela cópia de homologação. Exigir relatório, plano de recuperação e aprovação explícita antes da aplicação e do piloto real. O gate pré-operacional do plano de segurança permanece obrigatório.

## Custos e limites

O uso de outro Lovable Cloud pode consumir créditos adicionais. A aprovação considera essa possibilidade, mas não define teto, não revalida preços nem autoriza contratação de serviços externos. Orçamento P08 permanece pendente.

## Checklist rápido de criação (ação manual do proprietário)

1. No editor do Lovable, abra o projeto atual → **Settings → General → Project actions → Remix project**.
2. Crie um projeto independente (sugestão: `EVORA — Homologação`) e confirme que possui **Lovable Cloud próprio** (outro `SUPABASE_PROJECT_ID`, URL e chaves).
3. Confira separadamente: banco vazio de registros reais, Auth (URLs de redirecionamento e OAuth Google próprios), Storage vazio, segredos de teste e e-mail restrito a caixas de teste.
4. Informe o nome/link do projeto criado para executarmos as migrations de [plano-migracao-fase-1.md](plano-migracao-fase-1.md) e, somente após autorização explícita, a bateria de testes A/B.

## Fontes de plataforma

- [Prévia e publicação](https://docs.lovable.dev/features/projects/preview)
- [Remix de projeto](https://docs.lovable.dev/features/projects/remix)
- [Rascunhos e uso de dados](https://docs.lovable.dev/features/drafts#which-backend-a-draft-uses)