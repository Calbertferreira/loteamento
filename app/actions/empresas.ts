"use server"

import { db } from "@/lib/db"
import { empresa, usuarioEmpresa } from "@/lib/db/schema"
import { and, eq } from "drizzle-orm"
import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import {
  requireUser,
  getUserEmpresas,
  requireActiveEmpresa,
  EMPRESA_COOKIE_NAME,
} from "@/lib/session"
import { PAPEIS } from "@/lib/constants"
import { formNullable, formText } from "@/lib/form"

export async function listarMinhasEmpresas() {
  const user = await requireUser()
  return getUserEmpresas(user.id)
}

export async function criarEmpresa(formData: FormData) {
  const user = await requireUser()

  const razaoSocial = formText(formData, "razaoSocial")
  if (!razaoSocial) throw new Error("Razao social e obrigatoria")

  const [nova] = await db
    .insert(empresa)
    .values({
      razaoSocial,
      nomeFantasia: formNullable(formData, "nomeFantasia"),
      cnpj: formNullable(formData, "cnpj"),
      inscricaoEstadual: formNullable(formData, "inscricaoEstadual"),
      email: formNullable(formData, "email"),
      telefone: formNullable(formData, "telefone"),
      endereco: formNullable(formData, "endereco"),
      cidade: formNullable(formData, "cidade"),
      estado: formNullable(formData, "estado"),
      responsavel: formNullable(formData, "responsavel"),
      banco: formNullable(formData, "banco"),
      agencia: formNullable(formData, "agencia"),
      conta: formNullable(formData, "conta"),
      chavePix: formNullable(formData, "chavePix"),
      status: "ATIVA",
      ativo: true,
    })
    .returning({ id: empresa.id })

  await db.insert(usuarioEmpresa).values({
    userId: user.id,
    empresaId: nova.id,
    papel: PAPEIS.ADMIN_EMPRESA,
  })

  const cookieStore = await cookies()
  cookieStore.set(EMPRESA_COOKIE_NAME, String(nova.id), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })

  revalidatePath("/", "layout")
  return { id: nova.id }
}

export async function atualizarEmpresa(id: number, formData: FormData) {
  const { empresaId, papel } = await requireActiveEmpresa()
  if (id !== empresaId) throw new Error("Empresa nao autorizada")
  if (papel !== PAPEIS.ADMIN_EMPRESA && papel !== PAPEIS.ADMIN_GERAL) {
    throw new Error("Sem permissao para editar a empresa")
  }

  const razaoSocial = formText(formData, "razaoSocial")
  if (!razaoSocial) throw new Error("Razao social e obrigatoria")
  const status = formText(formData, "status") || "ATIVA"

  await db
    .update(empresa)
    .set({
      razaoSocial,
      nomeFantasia: formNullable(formData, "nomeFantasia"),
      cnpj: formNullable(formData, "cnpj"),
      inscricaoEstadual: formNullable(formData, "inscricaoEstadual"),
      email: formNullable(formData, "email"),
      telefone: formNullable(formData, "telefone"),
      endereco: formNullable(formData, "endereco"),
      cidade: formNullable(formData, "cidade"),
      estado: formNullable(formData, "estado"),
      responsavel: formNullable(formData, "responsavel"),
      banco: formNullable(formData, "banco"),
      agencia: formNullable(formData, "agencia"),
      conta: formNullable(formData, "conta"),
      chavePix: formNullable(formData, "chavePix"),
      status,
      ativo: status === "ATIVA",
      updatedAt: new Date(),
    })
    .where(eq(empresa.id, id))

  revalidatePath("/empresa")
  revalidatePath("/", "layout")
}

export async function trocarEmpresaAtiva(empresaId: number) {
  const user = await requireUser()
  const vinculo = await db
    .select({ id: usuarioEmpresa.id })
    .from(usuarioEmpresa)
    .where(
      and(
        eq(usuarioEmpresa.userId, user.id),
        eq(usuarioEmpresa.empresaId, empresaId),
      ),
    )
    .limit(1)

  if (vinculo.length === 0) throw new Error("Empresa nao autorizada")

  const cookieStore = await cookies()
  cookieStore.set(EMPRESA_COOKIE_NAME, String(empresaId), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })

  revalidatePath("/", "layout")
}

export async function obterEmpresaAtiva() {
  const { empresaId } = await requireActiveEmpresa()
  const [e] = await db
    .select()
    .from(empresa)
    .where(eq(empresa.id, empresaId))
    .limit(1)
  return e ?? null
}
