# Riscos técnicos e comerciais

| Risco | Impacto | Como reduzir | Quem decide |
|---|---|---|---|
| Vazamento de dados entre organizações | Crítico | RLS em toda tabela, permissão no servidor e teste automático com duas organizações a cada fase | Técnico |
| Custódia de dinheiro de terceiros | Crítico | Divisão feita pelo provedor de pagamento; validar o modelo com advogado antes da Fase 5 | André |
| Nome EVORA indisponível | Alto | Pesquisa no INPI, domínio e redes antes de investir em divulgação | André |
| Piloto esportivo antes do módulo esportivo | Alto | Proposta P01: piloto anterior à Fase 8 usa somente gestão; inscrição esportiva permanece fora da EVORA | André |
| Escopo de 12 fases (0 a 11) consumir caixa antes da receita | Alto | Proposta P01: avaliar lançamento limitado após a Fase 4; piloto pagante não é obrigação e depende de aprovação e controles pré-operacionais | André |
| Mesmo QR aceito em dois aparelhos sem internet | Alto | Impossível impedir com aparelhos isolados; dividir por portão e sincronizar com frequência | Operação do evento |
| Backup sem os arquivos enviados | Alto | O backup automático cobre o banco, não os arquivos; criar cópia de arquivos antes do lançamento | Técnico |
| Pix com tarifa fixa em ingresso barato | Médio | Proposta P05: avaliar mínimo por ingresso ou negociação por volume, sem definir cobrança nesta fase | André |
| Marketplace sem fornecedores | Médio | Cadastrar fornecedores dos pilotos na Fase 4, antes de abrir o catálogo na Fase 6 | André |
| Dependência de uma plataforma de desenvolvimento | Médio | Código sincronizado com GitHub, banco PostgreSQL exportável e integrações atrás de adaptadores | Técnico |
| Erro de sincronização em dia de evento | Médio | Lista de contingência exportada e ensaio antes de cada piloto | Operação do evento |

## Dependências externas

1. Pesquisa e pedido de marca no INPI.
2. Domínio próprio, necessário para e-mail com a marca.
3. Empresa constituída e conta no provedor de pagamento.
4. Revisão jurídica de termos, privacidade, reembolso e intermediação.
5. Organizador disposto a usar a EVORA no primeiro piloto.

## Limite do check-in offline

Dois aparelhos sem conexão não sabem o que o outro leu. O mesmo QR pode ser aceito nos dois até a sincronização. A EVORA vai detectar o conflito depois e registrar os dois usos, mas não consegue impedir a segunda entrada naquele momento. Controles: um portão por grupo de ingressos, sincronização antes da abertura e conferência de documento quando o aparelho estiver offline.
