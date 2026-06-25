# API REST

As rotas REST ficam sob `/api/rest/:entity` e exigem sessão autenticada. Todas filtram automaticamente pela empresa ativa.

Entidades disponíveis:

- `clientes`
- `contas_pagar`
- `contas_receber`
- `contratos`
- `corretores`
- `leads`
- `lotes`
- `loteamentos`
- `propostas`
- `quadras`
- `reservas`

Operações:

- `GET /api/rest/:entity`
- `POST /api/rest/:entity`
- `GET /api/rest/:entity/:id`
- `PUT /api/rest/:entity/:id`
- `DELETE /api/rest/:entity/:id`

Endpoint operacional:

- `POST /api/reservas/expirar`: marca reservas vencidas como `VENCIDA` e devolve o lote para `DISPONIVEL` quando aplicável.

O corpo de `POST` e `PUT` é JSON com os campos da entidade. `empresaId`, `id`, `createdAt`, `updatedAt` e `deletedAt` são controlados pelo servidor.
