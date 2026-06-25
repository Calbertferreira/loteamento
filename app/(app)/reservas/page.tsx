import { and, eq, isNull } from "drizzle-orm"
import { cancelarReserva, criarReserva } from "@/app/actions/mvp"
import { Field, SelectField, SubmitButton, TextAreaField, SecondaryButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { cliente, corretor, lote, reservaLote } from "@/lib/db/schema"
import { formatDateTime, LOTE_STATUS } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"

export default async function ReservasPage() {
  const { empresaId } = await requireActiveEmpresa()
  const [reservas, lotes, clientes, corretores] = await Promise.all([
    db.select().from(reservaLote).where(eq(reservaLote.empresaId, empresaId)),
    db.select().from(lote).where(and(eq(lote.empresaId, empresaId), isNull(lote.deletedAt))),
    db.select().from(cliente).where(and(eq(cliente.empresaId, empresaId), isNull(cliente.deletedAt))),
    db.select().from(corretor).where(and(eq(corretor.empresaId, empresaId), isNull(corretor.deletedAt))),
  ])

  const loteOptions = [
    { value: "", label: "Selecione" },
    ...lotes.filter((l) => l.status === LOTE_STATUS.DISPONIVEL).map((l) => ({ value: l.id, label: `Lote ${l.numero}` })),
  ]
  const clienteOptions = [{ value: "", label: "Selecione" }, ...clientes.map((c) => ({ value: c.id, label: c.nome }))]
  const corretorOptions = [{ value: "", label: "Selecione" }, ...corretores.map((c) => ({ value: c.id, label: c.nome }))]

  return (
    <div className="space-y-6">
      <PageHeader title="Reservas" description="Reserve lotes disponíveis para clientes com prazo de expiração." />
      <Card>
        <CardHeader><CardTitle>Nova reserva</CardTitle></CardHeader>
        <CardContent>
          <form action={criarReserva} className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Lote" name="loteId" required options={loteOptions} />
            <SelectField label="Cliente" name="clienteId" required options={clienteOptions} />
            <SelectField label="Corretor" name="corretorId" required options={corretorOptions} />
            <Field label="Prazo em dias" name="prazoDias" type="number" defaultValue={7} />
            <TextAreaField label="Observações" name="observacoes" className="sm:col-span-3" />
            <div className="sm:col-span-3"><SubmitButton>Criar reserva</SubmitButton></div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Reservas cadastradas</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Lote</TableHead><TableHead>Cliente</TableHead><TableHead>Corretor</TableHead><TableHead>Expiração</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
            <TableBody>
              {reservas.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{lotes.find((l) => l.id === item.loteId)?.numero ?? "-"}</TableCell>
                  <TableCell>{clientes.find((c) => c.id === item.clienteId)?.nome ?? "-"}</TableCell>
                  <TableCell>{corretores.find((c) => c.id === item.corretorId)?.nome ?? "-"}</TableCell>
                  <TableCell>{formatDateTime(item.dataExpiracao)}</TableCell>
                  <TableCell><StatusBadge value={item.status} /></TableCell>
                  <TableCell>
                    {item.status === "ATIVA" ? (
                      <form action={cancelarReserva.bind(null, item.id)}>
                        <SecondaryButton>Cancelar</SecondaryButton>
                      </form>
                    ) : "-"}
                  </TableCell>
                </TableRow>
              ))}
              {reservas.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">Nenhuma reserva cadastrada.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
