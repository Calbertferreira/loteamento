import { and, eq, isNull } from "drizzle-orm"
import { aprovarProposta, criarProposta, gerarContrato, rejeitarProposta, submeterProposta } from "@/app/actions/mvp"
import { Field, SelectField, SubmitButton, TextAreaField, SecondaryButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { cliente, corretor, lote, proposta } from "@/lib/db/schema"
import { formatCurrency, PROPOSTA_STATUS, PROPOSTA_STATUS_LABEL, LOTE_STATUS } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"

export default async function PropostasPage() {
  const { empresaId } = await requireActiveEmpresa()
  const [propostas, lotes, clientes, corretores] = await Promise.all([
    db.select().from(proposta).where(and(eq(proposta.empresaId, empresaId), isNull(proposta.deletedAt))),
    db.select().from(lote).where(and(eq(lote.empresaId, empresaId), isNull(lote.deletedAt))),
    db.select().from(cliente).where(and(eq(cliente.empresaId, empresaId), isNull(cliente.deletedAt))),
    db.select().from(corretor).where(and(eq(corretor.empresaId, empresaId), isNull(corretor.deletedAt))),
  ])

  const loteOptions = [{ value: "", label: "Selecione" }, ...lotes.filter((l) => l.status === LOTE_STATUS.DISPONIVEL).map((l) => ({ value: l.id, label: `Lote ${l.numero} - ${formatCurrency(l.preco)}` }))]
  const clienteOptions = [{ value: "", label: "Selecione" }, ...clientes.map((c) => ({ value: c.id, label: c.nome }))]
  const corretorOptions = [{ value: "", label: "Sem corretor" }, ...corretores.map((c) => ({ value: c.id, label: c.nome }))]

  return (
    <div className="space-y-6">
      <PageHeader title="Propostas" description="Crie propostas, submeta para aprovação e gere contratos." />
      <Card>
        <CardHeader><CardTitle>Nova proposta</CardTitle></CardHeader>
        <CardContent>
          <form action={criarProposta} className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Lote" name="loteId" required options={loteOptions} />
            <SelectField label="Cliente" name="clienteId" required options={clienteOptions} />
            <SelectField label="Corretor" name="corretorId" options={corretorOptions} />
            <Field label="Valor proposto" name="valorProposto" type="number" required />
            <Field label="Entrada" name="valorEntrada" type="number" defaultValue={0} />
            <Field label="Parcelas" name="numParcelas" type="number" defaultValue={0} />
            <TextAreaField label="Condições de pagamento" name="condicoesPagamento" className="sm:col-span-3" />
            <TextAreaField label="Observações" name="observacoes" className="sm:col-span-3" />
            <div className="sm:col-span-3"><SubmitButton>Criar proposta</SubmitButton></div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Propostas cadastradas</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Lote</TableHead><TableHead>Valor</TableHead><TableHead>Desconto</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
            <TableBody>
              {propostas.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{clientes.find((c) => c.id === item.clienteId)?.nome ?? "-"}</TableCell>
                  <TableCell>{lotes.find((l) => l.id === item.loteId)?.numero ?? "-"}</TableCell>
                  <TableCell>{formatCurrency(item.valorProposto)}</TableCell>
                  <TableCell>{item.descontoPercentual}%</TableCell>
                  <TableCell><StatusBadge value={item.status} labels={PROPOSTA_STATUS_LABEL} /></TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-2">
                      {item.status === PROPOSTA_STATUS.EM_ELABORACAO && <form action={submeterProposta.bind(null, item.id)}><SubmitButton>Submeter</SubmitButton></form>}
                      {item.status === PROPOSTA_STATUS.EM_ANALISE && <form action={aprovarProposta.bind(null, item.id)}><SubmitButton>Aprovar</SubmitButton></form>}
                      {(item.status === PROPOSTA_STATUS.EM_ANALISE || item.status === PROPOSTA_STATUS.EM_ELABORACAO) && <form action={rejeitarProposta.bind(null, item.id)}><SecondaryButton>Rejeitar</SecondaryButton></form>}
                      {item.status === PROPOSTA_STATUS.APROVADA && <form action={gerarContrato.bind(null, item.id)}><SubmitButton>Gerar contrato</SubmitButton></form>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {propostas.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">Nenhuma proposta cadastrada.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
