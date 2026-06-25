import { NextRequest, NextResponse } from "next/server"
import { and, eq } from "drizzle-orm"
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

function cleanPayload(payload: Record<string, unknown>) {
  const { id, empresaId, createdAt, updatedAt, deletedAt, ...rest } = payload
  void id
  void empresaId
  void createdAt
  void updatedAt
  void deletedAt
  return { ...rest, updatedAt: new Date() }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ entity: string; id: string }> },
) {
  const { entity, id } = await context.params
  const table = getTable(entity)
  if (!table) return NextResponse.json({ error: "Recurso nao encontrado" }, { status: 404 })

  const { empresaId } = await requireActiveEmpresa()
  const [data] = await db
    .select()
    .from(table as any)
    .where(and(eq((table as any).id, Number(id)), eq((table as any).empresaId, empresaId)))
    .limit(1)

  if (!data) return NextResponse.json({ error: "Registro nao encontrado" }, { status: 404 })
  return NextResponse.json({ data })
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ entity: string; id: string }> },
) {
  const { entity, id } = await context.params
  const table = getTable(entity)
  if (!table) return NextResponse.json({ error: "Recurso nao encontrado" }, { status: 404 })

  const { empresaId } = await requireActiveEmpresa()
  const payload = cleanPayload(await request.json())
  const data = await db
    .update(table as any)
    .set(payload)
    .where(and(eq((table as any).id, Number(id)), eq((table as any).empresaId, empresaId)))
    .returning()

  if (data.length === 0) return NextResponse.json({ error: "Registro nao encontrado" }, { status: 404 })
  return NextResponse.json({ data: data[0] })
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ entity: string; id: string }> },
) {
  const { entity, id } = await context.params
  const table = getTable(entity)
  if (!table) return NextResponse.json({ error: "Recurso nao encontrado" }, { status: 404 })

  const { empresaId } = await requireActiveEmpresa()
  const values = (table as any).deletedAt
    ? {
        deletedAt: new Date(),
        updatedAt: new Date(),
        ...((table as any).ativo ? { ativo: false } : {}),
      }
    : { updatedAt: new Date() }

  const data = await db
    .update(table as any)
    .set(values)
    .where(and(eq((table as any).id, Number(id)), eq((table as any).empresaId, empresaId)))
    .returning()

  if (data.length === 0) return NextResponse.json({ error: "Registro nao encontrado" }, { status: 404 })
  return NextResponse.json({ data: data[0] })
}
