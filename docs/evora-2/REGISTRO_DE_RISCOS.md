# EVORA 2.0 — Registro de Riscos (Fase A)

| ID | Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|---|
| **RSK-01** | Emissão de ingresso pago sem confirmação real de webhook | Média | Crítico | Nunca emitir ingresso pago por retorno de browser; processar apenas via webhook assinado (Fase D) |
| **RSK-02** | Sobrevenda em compras simultâneas | Baixa | Alto | Lock `FOR UPDATE` já ativo na RPC; complementar com reserva temporária e testes de concorrência |
| **RSK-03** | Divergência entre `tokens` e `issued_tokens` no checkout público | Alta | Alto | Corrigir imediatamente na Fase B (`COR-01`) |
| **RSK-04** | Check-in offline perder fila ao limpar cache do navegador | Média | Médio | Migrar para IndexedDB + Service Worker na Fase E |
| **RSK-05** | Uso de credenciais de produção por engano | Baixa | Crítico | Manter `wcmedqcbcijaasuuiysd` bloqueada e validar `nphsdnpskxagiycbhuep` antes de qualquer comando |
