import { and, count, eq, isNull, sql } from "drizzle-orm"
import { MetricCard } from "@/components/metric-card"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { cliente, comissao, contaReceber, contrato, corretor, lead, lote, proposta } from "@/lib/db/schema"
import { formatCurrency, formatDate, LOTE_STATUS, PROPOSTA_STATUS, PAPEIS } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"

export default async function DashboardPage() {
  const { empresaId, user, papel } = await requireActiveEmpresa()
  const isCorretor = papel === PAPEIS.CORRETOR

  const [corretorAtivo] = isCorretor
    ? await db
        .select({ id: corretor.id })
        .from(corretor)
        .where(and(eq(corretor.empresaId, empresaId), eq(corretor.userId, user.id), isNull(corretor.deletedAt)))
        .limit(1)
    : []

  const corretorId = corretorAtivo?.id ?? null
  const escopoCorretor = isCorretor && corretorId !== null

  const [
    disponiveis,
    reservados,
    vendidos,
    leadsAtivos,
    emAnalise,
    vendas,
    comissoesPendentes,
    contasReceber,
    contasAtraso,
    proximasContas,
  ] = await Promise.all([
    db
      .select({ value: count() })
      .from(lote)
      .where(and(eq(lote.empresaId, empresaId), eq(lote.status, LOTE_STATUS.DISPONIVEL), isNull(lote.deletedAt))),
    db
      .select({ value: count() })
      .from(lote)
      .where(and(eq(lote.empresaId, empresaId), eq(lote.status, LOTE_STATUS.RESERVADO), isNull(lote.deletedAt))),
    db
      .select({ value: count() })
      .from(lote)
      .where(and(eq(lote.empresaId, empresaId), eq(lote.status, LOTE_STATUS.VENDIDO), isNull(lote.deletedAt))),
    db
      .select({ value: count() })
      .from(lead)
      .where(
        and(
          eq(lead.empresaId, empresaId),
          isNull(lead.deletedAt),
          escopoCorretor ? eq(lead.responsavelId, corretorId) : undefined,
        ),
      ),
    db
      .select({ value: count() })
      .from(proposta)
      .where(
        and(
          eq(proposta.empresaId, empresaId),
          eq(proposta.status, PROPOSTA_STATUS.EM_ANALISE),
          isNull(proposta.deletedAt),
          escopoCorretor ? eq(proposta.corretorId, corretorId) : undefined,
        ),
      ),
    db
      .select({ value: sql<string>`coalesce(sum(${contrato.valorTotal}), 0)` })
      .from(contrato)
      .where(
        and(
          eq(contrato.empresaId, empresaId),
          eq(contrato.status, "ASSINADO"),
          isNull(contrato.deletedAt),
          escopoCorretor ? eq(contrato.corretorId, corretorId) : undefined,
        ),
      ),
    db
      .select({ value: sql<string>`coalesce(sum(${comissao.valor}), 0)` })
      .from(comissao)
      .where(
        and(
          eq(comissao.empresaId, empresaId),
          eq(comissao.status, "PREVISTA"),
          escopoCorretor ? eq(comissao.corretorId, corretorId) : undefined,
        ),
      ),
    escopoCorretor
      ? db
          .select({ value: sql<string>`coalesce(sum(${contaReceber.valor}), 0)` })
          .from(contaReceber)
          .innerJoin(contrato, eq(contaReceber.contratoId, contrato.id))
          .where(
            and(
              eq(contaReceber.empresaId, empresaId),
              eq(contaReceber.status, "ABERTO"),
              eq(contrato.corretorId, corretorId),
            ),
          )
      : db
          .select({ value: sql<string>`coalesce(sum(${contaReceber.valor}), 0)` })
          .from(contaReceber)
          .where(and(eq(contaReceber.empresaId, empresaId), eq(contaReceber.status, "ABERTO"))),
    escopoCorretor
      ? db
          .select({ value: count() })
          .from(contaReceber)
          .innerJoin(contrato, eq(contaReceber.contratoId, contrato.id))
          .where(
            and(
              eq(contaReceber.empresaId, empresaId),
              eq(contaReceber.status, "ATRASADO"),
              eq(contrato.corretorId, corretorId),
            ),
          )
      : db
          .select({ value: count() })
          .from(contaReceber)
          .where(and(eq(contaReceber.empresaId, empresaId), eq(contaReceber.status, "ATRASADO"))),
    escopoCorretor
      ? db
          .select({
            id: contaReceber.id,
            parcela: contaReceber.parcela,
            vencimento: contaReceber.vencimento,
            valor: contaReceber.valor,
            clienteNome: cliente.nome,
          })
          .from(contaReceber)
          .innerJoin(contrato, eq(contaReceber.contratoId, contrato.id))
          .innerJoin(cliente, eq(contaReceber.clienteId, cliente.id))
          .where(
            and(
              eq(contaReceber.empresaId, empresaId),
              eq(contaReceber.status, "ABERTO"),
              eq(contrato.corretorId, corretorId),
            ),
          )
          .limit(5)
      : db
          .select({
            id: contaReceber.id,
            parcela: contaReceber.parcela,
            vencimento: contaReceber.vencimento,
            valor: contaReceber.valor,
            clienteNome: cliente.nome,
          })
          .from(contaReceber)
          .innerJoin(cliente, eq(contaReceber.clienteId, cliente.id))
          .where(and(eq(contaReceber.empresaId, empresaId), eq(contaReceber.status, "ABERTO")))
          .limit(5),
  ])

  const metricasBase = [
    { label: "Lotes disponiveis", value: disponiveis[0]?.value ?? 0 },
    { label: "Lotes reservados", value: reservados[0]?.value ?? 0 },
    { label: "Lotes vendidos", value: vendidos[0]?.value ?? 0 },
    { label: "Leads ativos", value: leadsAtivos[0]?.value ?? 0 },
    { label: "Propostas em analise", value: emAnalise[0]?.value ?? 0 },
    { label: "Vendas assinadas", value: formatCurrency(vendas[0]?.value ?? "0") },
    { label: "Comissoes pendentes", value: formatCurrency(comissoesPendentes[0]?.value ?? "0") },
    { label: "Contas a receber", value: formatCurrency(contasReceber[0]?.value ?? "0") },
    { label: "Contas em atraso", value: contasAtraso[0]?.value ?? 0 },
  ]

  const metrics =
    isCorretor && !corretorId
      ? metricasBase.filter((metric) => ["Lotes disponiveis", "Lotes reservados", "Lotes vendidos"].includes(metric.label))
      : metricasBase

  const description = isCorretor
    ? "Resumo dos seus leads, propostas, contratos, comissoes e financeiro vinculado."
    : "Resumo comercial e financeiro da empresa ativa."

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description={description} />
      {isCorretor && !corretorId && (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Seu usuario ainda nao esta vinculado a um cadastro de corretor. Os dados individuais ficam disponiveis apos esse vinculo.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} label={metric.label} value={metric.value} />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Proximas contas a receber</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Parcela</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {proximasContas.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.clienteNome}</TableCell>
                  <TableCell>{item.parcela}</TableCell>
                  <TableCell>{formatDate(item.vencimento)}</TableCell>
                  <TableCell>{formatCurrency(item.valor)}</TableCell>
                </TableRow>
              ))}
              {proximasContas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    Nenhuma conta em aberto.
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
