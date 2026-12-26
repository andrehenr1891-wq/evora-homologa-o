# Mapa de integrações

Nenhuma integração operacional foi comprovada nesta revisão; conexões externas não foram consultadas. Cada uma entra na fase indicada, com adaptador, registro de falhas e teste de conexão.

| Integração | Fase | Depende de | Situação |
|---|---|---|---|
| Lovable Cloud (banco, login, arquivos) | 1 | Aprovação da Fase 1 | Não implementado |
| Entrada com Google | 1 | Lovable Cloud ativo | Não implementado |
| E-mail transacional | 1 | Domínio próprio | Pendente de configuração |
| Mapas e endereços | 2 | Escolha do serviço e chave | Não implementado |
| Pagamentos | 5 | Conta empresarial, contrato e credenciais | Bloqueado por decisão comercial |
| WhatsApp Business | 7 | Contratação e número aprovado | Não implementado |
| Provedores de IA | 9 | Política de uso de dados | Não implementado |
| Cronometragem | 8 | Escolha de parceiro | Não implementado |

## Pagamentos: comparação

Referências herdadas, não revalidadas nesta revisão. Preços e capacidades descritos nesta tabela precisam ser confirmados nas fontes e no contrato; não constituem escolha de fornecedor.

| Critério | Asaas | Mercado Pago | Stripe |
|---|---|---|---|
| Pix | R$ 1,99 por recebimento | Varia por prazo | 1,19% |
| Cartão à vista | 2,99% + R$ 0,49 | Varia por prazo | 3,99% + R$ 0,39 |
| Faixa informada | Tabela por meio | 0,99% a 4,99% | Tabela por meio |
| Boleto | R$ 1,99 | Não verificado | R$ 3,45 |
| Divisão automática | Entre uma ou várias contas Asaas | Um vendedor e o marketplace | Via Connect, com custos próprios quando a plataforma define os preços |

Fontes: [Asaas, preços](https://www.asaas.com/precos-e-taxas), [Asaas, split](https://central.ajuda.asaas.com/hc/pt-br/articles/32108475474331-Split-de-Pagamento), [Mercado Pago, custos](https://www.mercadopago.com.br/blog/quanto-custa-vender-on-line-com-mercado-pago), [Mercado Pago, split 1:1](https://www.mercadopago.com.br/developers/pt/docs/split-payments/split-1-1/overview), [Stripe, preços](https://stripe.com/br/pricing), [Stripe, meios locais](https://stripe.com/br/pricing/local-payment-methods), [Stripe Connect](https://stripe.com/br/connect/pricing).

### Proposta P04 — pendente de aprovação

Avaliar **Asaas**, Mercado Pago e Stripe antes de decidir o provedor. A recomendação anterior de começar pelo Asaas permanece apenas hipótese. A divisão entre várias contas atende ingresso, fornecedor e fotógrafo no mesmo modelo, e o Pix fixo favorece ingressos acima de cerca de R$ 167. Abaixo desse valor, o Pix percentual da Stripe sai mais barato, então a comparação deve ser refeita com o preço médio real do piloto.

O split do Asaas é calculado sobre o valor líquido, depois da tarifa. A taxa EVORA, que deve incidir sobre a regra contratada, precisa considerar isso.

### Ainda não verificado

Prazos de repasse, reembolso com split, contestação, exigências de cadastro para eventos e condições por volume. Serão confirmados com cada provedor antes da Fase 5.

## Contrato técnico de toda integração

- Credenciais só no servidor, separadas por ambiente.
- Webhook com verificação de origem conforme o provedor, chave de idempotência e registro do evento recebido.
- Nova tentativa com intervalo crescente e fila de falhas visível no painel EVORA.
- Sem credencial, a tela mostra "Aguardando configuração". Nunca uma confirmação falsa.

## Critério de escolha e pendências

Antes da Fase 5, documentar taxas vigentes, cadastro/KYC para eventos, suporte contratual, prazos de liquidação, split, reembolso com split, chargeback, repasses, conciliação e evidências em sandbox. André aprova contrato e regras comerciais; a equipe técnica valida a integração. Na Fase 9, a proposta é usar Lovable AI Gateway com autorização de dados e orçamento; não enviar dados confidenciais nem declarar integração pronta antes de testes.
