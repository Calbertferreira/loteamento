import { and, eq, isNull } from "drizzle-orm"
import { assinarContrato, atualizarComissaoStatus } from "@/app/actions/mvp"
import { SelectField, SubmitButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { cliente, comissao, contrato, corretor, lote } from "@/lib/db/schema"
import { COMISSAO_STATUS_LABEL, CONTRATO_STATUS_LABEL, formatCurrency, formatDate } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"

export default async function ContratosPage() {
  const { empresaId } = await requireActiveEmpresa()
  const [contratos, clientes, lotes, corretores, comissoes] = await Promise.all([
    db.select().from(contrato).where(and(eq(contrato.empresaId, empresaId), isNull(contrato.deletedAt))),
    db.select().from(cliente).where(and(eq(cliente.empresaId, empresaId), isNull(cliente.deletedAt))),
    db.select().from(lote).where(and(eq(lote.empresaId, empresaId), isNull(lote.deletedAt))),
    db.select().from(corretor).where(and(eq(corretor.empresaId, empresaId), isNull(corretor.deletedAt))),
    db.select().from(comissao).where(eq(comissao.empresaId, empresaId)),
  ])
  const comissaoStatusOptions = Object.entries(COMISSAO_STATUS_LABEL).map(([value, label]) => ({ value, label }))

  return (
    <div className="space-y-6">
      <PageHeader title="Contratos e comissões" description="Acompanhe contratos gerados, assinatura e comissões dos corretores." />

      <Card>
        <CardHeader><CardTitle>Contratos</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Número</TableHead><TableHead>Cliente</TableHead><TableHead>Lote</TableHead><TableHead>Data</TableHead><TableHead>Valor</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
            <TableBody>
              {contratos.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.numero}</TableCell>
                  <TableCell>{clientes.find((c) => c.id === item.clienteId)?.nome ?? "-"}</TableCell>
                  <TableCell>{lotes.find((l) => l.id === item.loteId)?.numero ?? "-"}</TableCell>
                  <TableCell>{formatDate(item.dataContrato)}</TableCell>
                  <TableCell>{formatCurrency(item.valorTotal)}</TableCell>
                  <TableCell><StatusBadge value={item.status} labels={CONTRATO_STATUS_LABEL} /></TableCell>
                  <TableCell>{item.status === "GERADO" ? <form action={assinarContrato.bind(null, item.id)}><SubmitButton>Assinar</SubmitButton></form> : "-"}</TableCell>
                </TableRow>
              ))}
              {contratos.length === 0 && <TableRow><TableCell colSpan={7} className="text-muted-foreground">Nenhum contrato gerado.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Comissões</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Corretor</TableHead><TableHead>Contrato</TableHead><TableHead>Percentual</TableHead><TableHead>Valor</TableHead><TableHead>Status</TableHead><TableHead>Atualizar</TableHead></TableRow></TableHeader>
            <TableBody>
              {comissoes.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{corretores.find((c) => c.id === item.corretorId)?.nome ?? "-"}</TableCell>
                  <TableCell>{contratos.find((c) => c.id === item.contratoId)?.numero ?? "-"}</TableCell>
                  <TableCell>{item.percentual}%</TableCell>
                  <TableCell>{formatCurrency(item.valor)}</TableCell>
                  <TableCell><StatusBadge value={item.status} labels={COMISSAO_STATUS_LABEL} /></TableCell>
                  <TableCell>
                    <form action={atualizarComissaoStatus.bind(null, item.id)} className="flex gap-2">
                      <SelectField label="Status" name="status" defaultValue={item.status} options={comissaoStatusOptions} />
                      <div className="self-end"><SubmitButton>Salvar</SubmitButton></div>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
              {comissoes.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">Nenhuma comissão registrada.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
