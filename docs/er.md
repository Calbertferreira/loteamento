# Diagrama ER

```mermaid
erDiagram
  USER ||--o{ USUARIO_EMPRESA : possui
  EMPRESA ||--o{ USUARIO_EMPRESA : vincula
  EMPRESA ||--o{ LOTEAMENTO : possui
  LOTEAMENTO ||--o{ QUADRA : contem
  QUADRA ||--o{ LOTE : contem
  EMPRESA ||--o{ CLIENTE : possui
  EMPRESA ||--o{ CORRETOR : possui
  EMPRESA ||--o{ LEAD : possui
  LEAD ||--o{ ATENDIMENTO_LEAD : registra
  LOTE ||--o{ LOTE_STATUS_HISTORICO : movimenta
  LOTE ||--o{ RESERVA_LOTE : reservado_em
  CLIENTE ||--o{ RESERVA_LOTE : solicita
  CORRETOR ||--o{ RESERVA_LOTE : realiza
  LOTE ||--o{ PROPOSTA : negociado_em
  CLIENTE ||--o{ PROPOSTA : recebe
  CORRETOR ||--o{ PROPOSTA : vende
  PROPOSTA ||--o{ PROPOSTA_HISTORICO : movimenta
  PROPOSTA ||--o{ APROVACAO_PROPOSTA : aprova
  PROPOSTA ||--o{ CONTRATO : gera
  CONTRATO ||--o{ COMISSAO : calcula
  CONTRATO ||--o{ CONTA_RECEBER : parcela
  EMPRESA ||--o{ CONTA_PAGAR : paga
  EMPRESA ||--o{ LOG_AUDITORIA : audita
```

## Escopo Multiempresa

As tabelas operacionais possuem `empresaId` e todas as telas/rotas REST filtram os registros pela empresa ativa do usuário autenticado. O vínculo de acesso fica em `usuario_empresa`, com o papel do usuário naquela empresa.
