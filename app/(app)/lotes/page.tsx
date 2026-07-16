import { and, eq, isNull } from "drizzle-orm"
import { arquivarLote, atualizarLote, criarLote } from "@/app/actions/mvp"
import { Field, SelectField, SubmitButton, TextAreaField, SecondaryButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { lote, loteamento, quadra } from "@/lib/db/schema"
import { formatCurrency, formatNumber, LOTE_STATUS, LOTE_STATUS_LABEL } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"

type LotesPageProps = {
  searchParams?: Promise<{
    erro?: string | string[]
  }>
}

export default async function LotesPage({ searchParams }: LotesPageProps) {
  const params = await searchParams
  const erro = Array.isArray(params?.erro) ? params.erro[0] : params?.erro
  const { empresaId } = await requireActiveEmpresa()
  const [lotes, quadras, loteamentos] = await Promise.all([
    db.select().from(lote).where(and(eq(lote.empresaId, empresaId), isNull(lote.deletedAt))),
    db.select().from(quadra).where(and(eq(quadra.empresaId, empresaId), isNull(quadra.deletedAt))),
    db.select().from(loteamento).where(and(eq(loteamento.empresaId, empresaId), isNull(loteamento.deletedAt))),
  ])
  const quadraOptions = [
    { value: "", label: "Selecione" },
    ...quadras.map((q) => ({
      value: q.id,
      label: `${q.codigo || q.nome} - ${loteamentos.find((l) => l.id === q.loteamentoId)?.nome ?? ""}`,
    })),
  ]
  const statusOptions = Object.entries(LOTE_STATUS_LABEL).map(([value, label]) => ({ value, label }))

  return (
    <div className="space-y-6">
      <PageHeader title="Lotes" description="Controle disponibilidade, preco, area e historico comercial dos lotes." />
      {erro && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <p className="font-medium">Não foi possível concluir a ação</p>
          <p className="mt-1">{erro}</p>
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Novo lote</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={criarLote} className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Quadra" name="quadraId" required options={quadraOptions} className="sm:col-span-2" />
            <Field label="Numero" name="numero" required />
            <Field label="Area" name="area" type="number" />
            <Field label="Valor" name="preco" type="number" />
            <SelectField label="Status" name="status" defaultValue={LOTE_STATUS.DISPONIVEL} options={statusOptions} />
            <TextAreaField label="Observacoes" name="observacoes" className="sm:col-span-3" />
            <div className="sm:col-span-3">
              <SubmitButton>Cadastrar lote</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lotes cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead>Quadra</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lotes.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.numero}</TableCell>
                  <TableCell>{quadras.find((q) => q.id === item.quadraId)?.nome ?? "-"}</TableCell>
                  <TableCell>{formatNumber(item.area)} m2</TableCell>
                  <TableCell>{formatCurrency(item.preco)}</TableCell>
                  <TableCell><StatusBadge value={item.status} labels={LOTE_STATUS_LABEL} /></TableCell>
                  <TableCell>
                    <details className="min-w-64">
                      <summary className="cursor-pointer text-sm text-primary">Editar</summary>
                      <form action={atualizarLote.bind(null, item.id)} className="mt-3 grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                        <SelectField label="Quadra" name="quadraId" defaultValue={item.quadraId} required options={quadraOptions} className="sm:col-span-2" />
                        <Field label="Numero" name="numero" defaultValue={item.numero} required />
                        <Field label="Area" name="area" type="number" defaultValue={item.area} />
                        <Field label="Valor" name="preco" type="number" defaultValue={item.preco} />
                        <SelectField label="Status" name="status" defaultValue={item.status} options={statusOptions} />
                        <TextAreaField label="Observacoes" name="observacoes" defaultValue={item.observacoes} className="sm:col-span-2" />
                        <SubmitButton>Salvar</SubmitButton>
                      </form>
                      <form action={arquivarLote.bind(null, item.id)} className="mt-2">
                        <SecondaryButton>Excluir</SecondaryButton>
                      </form>
                    </details>
                  </TableCell>
                </TableRow>
              ))}
              {lotes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    Nenhum lote cadastrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
