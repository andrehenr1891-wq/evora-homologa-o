# Segurança, LGPD e governança

## Controles por fase

| Controle | Fase |
|---|---|
| RLS em toda tabela, autorização no servidor, validação de entrada | 1 |
| Sessão com expiração, saída e revogação de acesso | 1 |
| Auditoria só de inclusão | 1 |
| Segredos apenas no servidor, fora do repositório | 1 |
| Arquivos privados com link temporário | 2 |
| Webhook assinado e idempotente, sem dados de cartão na EVORA | 5 |
| QR com código aleatório, sem dados pessoais | 5 |
| Logs de erros, monitoramento básico, cópia de banco e arquivos e teste de restauração | Antes de qualquer piloto com dados reais; aprofundamento na 11 |

## Limite de requisições

O documento original pede rate limiting. Proposta: utilizar os controles do serviço de autenticação quando configurado. Para formulários públicos e checkout, a proteção contra abuso será desenhada e testada antes da abertura ao público. Até lá, este item permanece **não implementado**.

## Dados pessoais

| Dado | Finalidade | Cuidado |
|---|---|---|
| Conta e contato | Acesso e comunicação do serviço | Mínimo necessário |
| Participante | Emitir e validar ingresso | Visível só ao organizador daquele evento |
| Documento e idade em evento esportivo | Categoria e segurança da prova | Só quando o evento exigir |
| Dados de pagamento | Processados pelo provedor | EVORA guarda apenas identificador e estado |
| Fotografias | Venda e entrega ao participante | Sem reconhecimento facial |

Bases legais, prazos de retenção e papéis de controlador e operador precisam de validação jurídica antes da operação comercial.

## Direitos dos titulares

Exportação e exclusão de conta entram na Fase 1 como solicitação registrada. Registros financeiros e fiscais podem precisar ser mantidos; o prazo será definido com o jurídico e o contador.

## Incidentes

1. Conter: revogar acesso e chaves afetadas.
2. Entender: usar auditoria e registros para medir o alcance.
3. Comunicar: responsável EVORA avalia, com o jurídico, aviso à ANPD e aos titulares.
4. Corrigir: defeito vira teste automático.

## Backup

A configuração, frequência, retenção e cobertura das cópias serão verificadas após ativar Lovable Cloud. Não há backup operacional comprovado nesta fase. Planejar cópia de banco e arquivos, preservação do código e recuperação das configurações; definir RPO e RTO com o responsável. Executar restauração em ambiente isolado antes de qualquer piloto com dados reais e repetir na Fase 11.

## Revisão de `.env`, segredos e configuração (Fase 1)

- `.env` local contém apenas chaves públicas/identificadores de projeto (`SUPABASE_PROJECT_ID`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`). Nenhum segredo privado (`SUPABASE_SERVICE_ROLE_KEY`, `LOVABLE_API_KEY`, chaves privadas) foi encontrado em arquivos versionados.
- Criado `.env.example` sem valores secretos documentando a separação entre variáveis `VITE_*` (navegador) e exclusivas do servidor.
- `.env` não foi removido do Git neste ciclo para preservar a compatibilidade do preview no Lovable Cloud até confirmação de injeção de variáveis no ambiente de execução.

## Gate pré-operacional

Antes de dados reais: isolamento e permissões testados, monitoramento de erros sem segredos, contato responsável por incidentes, política de retenção e revisão jurídica dos fluxos utilizados, cópias e restauração comprovadas. Antes de cobrança: contrato, taxas, reembolsos, repasses e conciliação validados. Nenhuma fase antecipada dispensa esse gate.
