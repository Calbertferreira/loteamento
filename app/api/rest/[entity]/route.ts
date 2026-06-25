import { NextRequest, NextResponse } from "next/server"
import { and, eq, isNull } from "drizzle-orm"
import { db } from "@/lib/db"
import {
  cliente,
  contaPagar,
  contaReceber,
  contrato,
  corretor,
  lead,
  lote,
  loteamento,
  proposta,
  quadra,
  reservaLote,
} from "@/lib/db/schema"
import { requireActiveEmpresa } from "@/lib/session"

const resources = {
  clientes: cliente,
  contas_pagar: contaPagar,
  contas_receber: contaReceber,
  contratos: contrato,
  corretores: corretor,
  leads: lead,
  lotes: lote,
  loteamentos: loteamento,
  propostas: proposta,
  quadras: quadra,
  reservas: reservaLote,
} as const

type Entity = keyof typeof resources

function getTable(entity: string) {
  return resources[entity as Entity]
}

function cleanPayload(payload: Record<string, unknown>, empresaId: number) {
  const { id, createdAt, updatedAt, deletedAt, empresaId: _ignored, ...rest } = payload
  void id
  void createdAt
  void updatedAt
  void deletedAt
  void _ignored
  return { ...rest, empresaId }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ entity: string }> },
) {
  const { entity } = await context.params
  const table = getTable(entity)
  if (!table) return NextResponse.json({ error: "Recurso nao encontrado" }, { status: 404 })

  const { empresaId } = await requireActiveEmpresa()
  const base = eq((table as any).empresaId, empresaId)
  const where = (table as any).deletedAt ? and(base, isNull((table as any).deletedAt)) : base
  const data = await db.select().from(table as any).where(where)
  return NextResponse.json({ data })
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ entity: string }> },
) {
  const { entity } = await context.params
  const table = getTable(entity)
  if (!table) return NextResponse.json({ error: "Recurso nao encontrado" }, { status: 404 })

  const { empresaId } = await requireActiveEmpresa()
  const payload = cleanPayload(await request.json(), empresaId)
  const data = (await db.insert(table as any).values(payload).returning()) as Array<unknown>
  return NextResponse.json({ data: data[0] }, { status: 201 })
}
