# Login, organizações e isolamento

## Login único

1. A pessoa entra por uma tela só, sem escolher se é organizador, fornecedor ou participante.
2. O servidor busca as organizações e os perfis dela.
3. Uma organização: abre direto. Mais de uma: mostra o seletor. Nenhuma: oferece criar uma organização; área de ingressos somente a partir da Fase 5.
4. A organização ativa fica visível no topo e pode ser trocada a qualquer momento.

Métodos propostos para a Fase 1: e-mail e senha com verificação de e-mail, recuperação de senha e entrada com Google.

## Isolamento entre organizações

- Toda consulta passa pela regra do banco: a pessoa só lê linhas de organizações em que é participante ativa.
- A permissão é verificada por função no servidor. Esconder um botão é conforto visual, não segurança.
- O identificador da organização enviado pelo navegador nunca é aceito sem conferência.
- Ao remover alguém, o acesso cai na próxima requisição, porque a participação é conferida no banco.

## Convites

- Código aleatório de uso único, com validade proposta de 7 dias, a validar na Fase 1.
- O banco guarda apenas o resumo criptográfico do código.
- O e-mail de quem aceita precisa ser o mesmo do convite.
- Não há hierarquia linear suficiente entre perfis: convite exige permissão de gestão de membros e não pode conceder permissões além das delegáveis pelo emissor.

## Master Administrator

- Não existe senha fixa nem conta padrão. A primeira pessoa é promovida uma única vez, por operação no servidor, usando uma conta real já verificada.
- A equipe EVORA não abre os dados de clientes livremente. O acesso de suporte exige motivo, tem prazo e fica na auditoria.

## Fornecedores e participantes

Proposta P06: fornecedor, prestador e fotógrafo operam por organização própria ou vínculo restrito ao evento, conforme o modelo aprovado. O vínculo com um evento dá acesso só àquele evento e aos itens atribuídos. O perfil Participant não concede acesso organizacional: vê apenas seus próprios ingressos e inscrições. A mesma pessoa pode ter outros perfis em organizações.

A [matriz RBAC proposta](matriz-rbac.md) define os limites por ação. Todas as regras desta seção descrevem comportamento planejado, não funcionamento já validado.

## Estado implementado em 26/12/2026

- `/auth`: e-mail/senha, Google, cadastro com confirmação e recuperação. `/reset-password`: atualização por sessão de recuperação, sem exigir senha atual.
- `/organizacoes`: página protegida com listagem, seleção pela URL, criação e alteração de nome. Uma única organização é selecionada automaticamente; múltiplas exigem escolha.
- `profiles`: nome e preferências privados, criado no cadastro por trigger; papéis separados em `user_roles`.
- Organização criada em transação com membro proprietário e auditoria. Alteração exige proprietário/administrador ativo; navegador não altera papéis ou membros diretamente.
- Políticas e grants instalados; funcionamento de permissões e trigger NÃO validado por gravação. Nenhuma conta ou organização de teste foi criada nesta entrega.
- Convites, gerenciamento de equipe, RBAC completo, Master Admin e suporte seguem não implementados. Não existe conta administrativa padrão.

Os métodos e transações estão implementados, não comprovados de ponta a ponta. O isolamento de ambientes continua pendente e testes de persistência permanecem adiados por André.
