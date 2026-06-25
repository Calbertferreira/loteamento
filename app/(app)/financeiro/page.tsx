import { eq } from "drizzle-orm"
import { atualizarContaPagarStatus, atualizarContaReceberStatus, criarContaPagar, criarContaReceber } from "@/app/actions/mvp"
import { Field, SelectField, SubmitButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { cliente, contaPagar, contaReceber, contrato } from "@/lib/db/schema"
import { FINANCEIRO_STATUS_LABEL, formatCurrency, formatDate } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"

export default async function FinanceiroPage() {
  const { empresaId } = await requireActiveEmpresa()
  const [receber, pagar, clientes, contratos] = await Promise.all([
    db.select().from(contaReceber).where(eq(contaReceber.empresaId, empresaId)),
    db.select().from(contaPagar).where(eq(contaPagar.empresaId, empresaId)),
    db.select().from(cliente).where(eq(cliente.empresaId, empresaId)),
    db.select().from(contrato).where(eq(contrato.empresaId, empresaId)),
  ])

  const clienteOptions = [{ value: "", label: "Selecione" }, ...clientes.map((c) => ({ value: c.id, label: c.nome }))]
  const contratoOptions = [{ value: "", label: "Sem contrato" }, ...contratos.map((c) => ({ value: c.id, label: c.numero }))]
  const receberStatus = ["ABERTO", "RECEBIDO", "ATRASADO"].map((value) => ({ value, label: FINANCEIRO_STATUS_LABEL[value] }))
  const pagarStatus = ["ABERTO", "PAGO", "CANCELADO"].map((value) => ({ value, label: FINANCEIRO_STATUS_LABEL[value] }))

  return (
    <div className="space-y-6">
      <PageHeader title="Financeiro" description="Controle contas a receber e contas a pagar por empresa." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Nova conta a receber</CardTitle></CardHeader>
          <CardContent>
            <form action={criarContaReceber} className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Cliente" name="clienteId" required options={clienteOptions} />
              <SelectField label="Contrato" name="contratoId" options={contratoOptions} />
              <Field label="Parcela" name="parcela" type="number" defaultValue={1} />
              <Field label="Vencimento" name="vencimento" type="date" required />
              <Field label="Valor" name="valor" type="number" required />
              <SelectField label="Status" name="status" defaultValue="ABERTO" options={receberStatus} />
              <div className="sm:col-span-2"><SubmitButton>Cadastrar recebível</SubmitButton></div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Nova conta a pagar</CardTitle></CardHeader>
          <CardContent>
            <form action={criarContaPagar} className="grid gap-4 sm:grid-cols-2">
              <Field label="Descrição" name="descricao" required />
              <Field label="Favorecido" name="favorecido" />
              <Field label="Vencimento" name="vencimento" type="date" required />
              <Field label="Valor" name="valor" type="number" required />
              <SelectField label="Status" name="status" defaultValue="ABERTO" options={pagarStatus} />
              <div className="sm:col-span-2"><SubmitButton>Cadastrar pagamento</SubmitButton></div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Contas a receber</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Parcela</TableHead><TableHead>Vencimento</TableHead><TableHead>Valor</TableHead><TableHead>Status</TableHead><TableHead>Atualizar</TableHead></TableRow></TableHeader>
            <TableBody>
              {receber.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{clientes.find((c) => c.id === item.clienteId)?.nome ?? "-"}</TableCell>
                  <TableCell>{item.parcela}</TableCell>
                  <TableCell>{formatDate(item.vencimento)}</TableCell>
                  <TableCell>{formatCurrency(item.valor)}</TableCell>
                  <TableCell><StatusBadge value={item.status} labels={FINANCEIRO_STATUS_LABEL} /></TableCell>
                  <TableCell>
                    <form action={atualizarContaReceberStatus.bind(null, item.id)} className="flex gap-2">
                      <SelectField label="Status" name="status" defaultValue={item.status} options={receberStatus} />
                      <div className="self-end"><SubmitButton>Salvar</SubmitButton></div>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
              {receber.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">Nenhuma conta a receber.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Contas a pagar</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Descrição</TableHead><TableHead>Favorecido</TableHead><TableHead>Vencimento</TableHead><TableHead>Valor</TableHead><TableHead>Status</TableHead><TableHead>Atualizar</TableHead></TableRow></TableHeader>
            <TableBody>
              {pagar.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.descricao}</TableCell>
                  <TableCell>{item.favorecido || "-"}</TableCell>
                  <TableCell>{formatDate(item.vencimento)}</TableCell>
                  <TableCell>{formatCurrency(item.valor)}</TableCell>
                  <TableCell><StatusBadge value={item.status} labels={FINANCEIRO_STATUS_LABEL} /></TableCell>
                  <TableCell>
                    <form action={atualizarContaPagarStatus.bind(null, item.id)} className="flex gap-2">
                      <SelectField label="Status" name="status" defaultValue={item.status} options={pagarStatus} />
                      <div className="self-end"><SubmitButton>Salvar</SubmitButton></div>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
              {pagar.length === 0 && <TableRow><TableCell colSpan={6} className="text-muted-foreground">Nenhuma conta a pagar.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
