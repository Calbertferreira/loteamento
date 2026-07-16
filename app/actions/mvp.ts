"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { and, eq, isNull, lt } from "drizzle-orm"
import { hashPassword } from "better-auth/crypto"
import { db } from "@/lib/db"
import {
  account,
  atendimentoLead,
  aprovacaoProposta,
  cliente,
  comissao,
  contaPagar,
  contaReceber,
  contrato,
  corretor,
  lead,
  logAuditoria,
  lote,
  loteStatusHistorico,
  loteamento,
  proposta,
  propostaHistorico,
  quadra,
  reservaLote,
  user as authUser,
  usuarioEmpresa,
} from "@/lib/db/schema"
import { requireActiveEmpresa } from "@/lib/session"
import {
  addDays,
  formDate,
  formDateTime,
  formInt,
  formNullable,
  formNumberString,
  formText,
} from "@/lib/form"
import { LOTE_STATUS, PAPEIS, PROPOSTA_STATUS, type Papel } from "@/lib/constants"

async function audit(
  empresaId: number,
  userId: string,
  entidade: string,
  entidadeId: number | string,
  acao: string,
  dados?: unknown,
) {
  try {
    await db.insert(logAuditoria).values({
      empresaId,
      userId,
      entidade,
      entidadeId: String(entidadeId),
      acao,
      dados: dados ? JSON.stringify(dados) : null,
    })
  } catch {
    // Auditoria nao deve impedir a operacao principal em ambientes sem migracao.
  }
}

async function setLoteStatus(
  loteId: number,
  empresaId: number,
  userId: string,
  statusNovo: string,
  observacao?: string,
) {
  const [atual] = await db
    .select({ status: lote.status })
    .from(lote)
    .where(and(eq(lote.id, loteId), eq(lote.empresaId, empresaId)))
    .limit(1)

  if (!atual) throw new Error("Lote nao encontrado")
  if (atual.status === statusNovo) return

  await db
    .update(lote)
    .set({ status: statusNovo, updatedAt: new Date() })
    .where(and(eq(lote.id, loteId), eq(lote.empresaId, empresaId)))

  await db.insert(loteStatusHistorico).values({
    loteId,
    empresaId,
    statusAnterior: atual.status,
    statusNovo,
    userId,
    observacao: observacao ?? null,
  })
}

async function getLoteDaEmpresa(loteId: number, empresaId: number) {
  const [registro] = await db
    .select()
    .from(lote)
    .where(and(eq(lote.id, loteId), eq(lote.empresaId, empresaId)))
    .limit(1)
  if (!registro) throw new Error("Lote nao encontrado")
  return registro
}

function redirecionarErroLotes(mensagem: string): never {
  redirect(`/lotes?erro=${encodeURIComponent(mensagem)}`)
}

async function garantirAcessoCorretor({
  empresaId,
  nome,
  email,
  senha,
}: {
  empresaId: number
  nome: string
  email: string | null
  senha?: string
}) {
  if (!email) return null

  const emailNormalizado = email.trim().toLowerCase()
  if (!emailNormalizado) return null

  const [existente] = await db
    .select()
    .from(authUser)
    .where(eq(authUser.email, emailNormalizado))
    .limit(1)

  const userId = existente?.id ?? crypto.randomUUID()

  if (!existente) {
    await db.insert(authUser).values({
      id: userId,
      name: nome,
      email: emailNormalizado,
      emailVerified: true,
      role: PAPEIS.CORRETOR,
    })
  } else {
    const vinculosExistentes = await db
      .select({ papel: usuarioEmpresa.papel })
      .from(usuarioEmpresa)
      .where(eq(usuarioEmpresa.userId, userId))

    const possuiPerfilNaoCorretor =
      existente.role !== PAPEIS.CORRETOR ||
      vinculosExistentes.some((v) => v.papel !== PAPEIS.CORRETOR)

    if (possuiPerfilNaoCorretor) {
      throw new Error(
        "Este e-mail ja pertence a um usuario administrativo. Use outro e-mail para o corretor ou edite o usuario existente.",
      )
    }
  }

  await db
    .insert(usuarioEmpresa)
    .values({
      userId,
      empresaId,
      papel: "CORRETOR",
    })
    .onConflictDoNothing({
      target: [usuarioEmpresa.userId, usuarioEmpresa.empresaId],
    })

  if (!existente && senha) {
    if (senha.length < 8) throw new Error("Senha de acesso deve ter no minimo 8 caracteres")
    const password = await hashPassword(senha)
    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password,
    })
  }

  return userId
}

async function getCorretorIdDoUsuario(empresaId: number, userId: string) {
  const [registro] = await db
    .select({ id: corretor.id })
    .from(corretor)
    .where(and(eq(corretor.empresaId, empresaId), eq(corretor.userId, userId), isNull(corretor.deletedAt)))
    .limit(1)
  return registro?.id ?? null
}

export async function criarLoteamento(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const nome = formText(formData, "nome")
  if (!nome) throw new Error("Nome do loteamento e obrigatorio")

  const [registro] = await db
    .insert(loteamento)
    .values({
      empresaId,
      nome,
      descricao: formNullable(formData, "descricao"),
      endereco: formNullable(formData, "endereco"),
      cidade: formNullable(formData, "cidade"),
      estado: formNullable(formData, "estado"),
      areaTotal: formNumberString(formData, "areaTotal", "0"),
      status: formText(formData, "status") || "ATIVO",
      ativo: true,
    })
    .returning({ id: loteamento.id })

  await audit(empresaId, user.id, "loteamento", registro.id, "criar")
  revalidatePath("/loteamentos")
  revalidatePath("/")
}

export async function atualizarLoteamento(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const nome = formText(formData, "nome")
  if (!nome) throw new Error("Nome do loteamento e obrigatorio")

  await db
    .update(loteamento)
    .set({
      nome,
      descricao: formNullable(formData, "descricao"),
      endereco: formNullable(formData, "endereco"),
      cidade: formNullable(formData, "cidade"),
      estado: formNullable(formData, "estado"),
      areaTotal: formNumberString(formData, "areaTotal", "0"),
      status: formText(formData, "status") || "ATIVO",
      ativo: (formText(formData, "status") || "ATIVO") === "ATIVO",
      updatedAt: new Date(),
    })
    .where(and(eq(loteamento.id, id), eq(loteamento.empresaId, empresaId)))

  await audit(empresaId, user.id, "loteamento", id, "atualizar")
  revalidatePath("/loteamentos")
  revalidatePath("/")
}

export async function arquivarLoteamento(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [quadraVinculada] = await db
    .select({ id: quadra.id })
    .from(quadra)
    .where(and(eq(quadra.loteamentoId, id), eq(quadra.empresaId, empresaId), isNull(quadra.deletedAt)))
    .limit(1)
  const [loteVinculado] = await db
    .select({ id: lote.id })
    .from(lote)
    .where(and(eq(lote.loteamentoId, id), eq(lote.empresaId, empresaId), isNull(lote.deletedAt)))
    .limit(1)
  if (quadraVinculada || loteVinculado) {
    throw new Error("Nao e possivel excluir loteamento com quadras ou lotes vinculados")
  }
  await db
    .update(loteamento)
    .set({ ativo: false, status: "INATIVO", deletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(loteamento.id, id), eq(loteamento.empresaId, empresaId)))
  await audit(empresaId, user.id, "loteamento", id, "arquivar")
  revalidatePath("/loteamentos")
}

export async function criarQuadra(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const loteamentoId = formInt(formData, "loteamentoId")
  const nome = formText(formData, "nome")
  if (!loteamentoId || !nome) throw new Error("Loteamento e nome da quadra sao obrigatorios")

  const [registro] = await db
    .insert(quadra)
    .values({
      empresaId,
      loteamentoId,
      codigo: formNullable(formData, "codigo"),
      nome,
      descricao: formNullable(formData, "descricao"),
      ativo: true,
    })
    .returning({ id: quadra.id })

  await audit(empresaId, user.id, "quadra", registro.id, "criar")
  revalidatePath("/loteamentos")
  revalidatePath("/lotes")
}

export async function atualizarQuadra(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  await db
    .update(quadra)
    .set({
      loteamentoId: formInt(formData, "loteamentoId"),
      codigo: formNullable(formData, "codigo"),
      nome: formText(formData, "nome"),
      descricao: formNullable(formData, "descricao"),
      updatedAt: new Date(),
    })
    .where(and(eq(quadra.id, id), eq(quadra.empresaId, empresaId)))
  await audit(empresaId, user.id, "quadra", id, "atualizar")
  revalidatePath("/loteamentos")
}

export async function arquivarQuadra(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [loteVinculado] = await db
    .select({ id: lote.id })
    .from(lote)
    .where(and(eq(lote.quadraId, id), eq(lote.empresaId, empresaId), isNull(lote.deletedAt)))
    .limit(1)
  if (loteVinculado) {
    throw new Error("Nao e possivel excluir quadra com lotes vinculados")
  }
  await db
    .update(quadra)
    .set({ ativo: false, deletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(quadra.id, id), eq(quadra.empresaId, empresaId)))
  await audit(empresaId, user.id, "quadra", id, "arquivar")
  revalidatePath("/loteamentos")
}

export async function criarLote(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const quadraId = formInt(formData, "quadraId")
  const numero = formText(formData, "numero")
  if (!quadraId || !numero) throw new Error("Quadra e numero do lote sao obrigatorios")

  const [q] = await db
    .select({ loteamentoId: quadra.loteamentoId })
    .from(quadra)
    .where(and(eq(quadra.id, quadraId), eq(quadra.empresaId, empresaId)))
    .limit(1)
  if (!q) throw new Error("Quadra nao encontrada")

  const [registro] = await db
    .insert(lote)
    .values({
      empresaId,
      loteamentoId: q.loteamentoId,
      quadraId,
      numero,
      area: formNumberString(formData, "area", "0"),
      preco: formNumberString(formData, "preco", "0"),
      status: formText(formData, "status") || LOTE_STATUS.DISPONIVEL,
      observacoes: formNullable(formData, "observacoes"),
    })
    .returning({ id: lote.id })

  await audit(empresaId, user.id, "lote", registro.id, "criar")
  revalidatePath("/lotes")
  revalidatePath("/")
}

export async function atualizarLote(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const atual = await getLoteDaEmpresa(id, empresaId)
  if (atual.status === LOTE_STATUS.VENDIDO) {
    redirecionarErroLotes(
      "Este lote está vendido e não pode ser alterado. Para preservar o histórico comercial, mantenha o cadastro como está.",
    )
  }

  const quadraId = formInt(formData, "quadraId")
  const [q] = await db
    .select({ loteamentoId: quadra.loteamentoId })
    .from(quadra)
    .where(and(eq(quadra.id, quadraId), eq(quadra.empresaId, empresaId)))
    .limit(1)
  if (!q) throw new Error("Quadra nao encontrada")

  const statusNovo = formText(formData, "status") || atual.status
  await db
    .update(lote)
    .set({
      loteamentoId: q.loteamentoId,
      quadraId,
      numero: formText(formData, "numero"),
      area: formNumberString(formData, "area", "0"),
      preco: formNumberString(formData, "preco", "0"),
      status: statusNovo,
      observacoes: formNullable(formData, "observacoes"),
      updatedAt: new Date(),
    })
    .where(and(eq(lote.id, id), eq(lote.empresaId, empresaId)))

  if (statusNovo !== atual.status) {
    await db.insert(loteStatusHistorico).values({
      loteId: id,
      empresaId,
      statusAnterior: atual.status,
      statusNovo,
      userId: user.id,
      observacao: "Alteracao manual",
    })
  }

  await audit(empresaId, user.id, "lote", id, "atualizar")
  revalidatePath("/lotes")
  revalidatePath("/")
}

export async function arquivarLote(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const atual = await getLoteDaEmpresa(id, empresaId)
  if (atual.status === LOTE_STATUS.VENDIDO) {
    redirecionarErroLotes(
      "Este lote está vendido e não pode ser excluído. Para manter o histórico comercial, ele deve permanecer cadastrado.",
    )
  }

  const [historico] = await db
    .select({ id: loteStatusHistorico.id })
    .from(loteStatusHistorico)
    .where(and(eq(loteStatusHistorico.loteId, id), eq(loteStatusHistorico.empresaId, empresaId)))
    .limit(1)
  const [reserva] = await db
    .select({ id: reservaLote.id })
    .from(reservaLote)
    .where(and(eq(reservaLote.loteId, id), eq(reservaLote.empresaId, empresaId)))
    .limit(1)
  const [propostaVinculada] = await db
    .select({ id: proposta.id })
    .from(proposta)
    .where(and(eq(proposta.loteId, id), eq(proposta.empresaId, empresaId)))
    .limit(1)
  const [contratoVinculado] = await db
    .select({ id: contrato.id })
    .from(contrato)
    .where(and(eq(contrato.loteId, id), eq(contrato.empresaId, empresaId)))
    .limit(1)

  if (historico || reserva || propostaVinculada || contratoVinculado) {
    redirecionarErroLotes(
      "Este lote possui histórico comercial, reserva, proposta ou contrato vinculado. Por isso, ele não pode ser excluído.",
    )
  }

  await db
    .update(lote)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(lote.id, id), eq(lote.empresaId, empresaId)))
  await audit(empresaId, user.id, "lote", id, "excluir")
  revalidatePath("/lotes")
  revalidatePath("/")
}

export async function criarCliente(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const nome = formText(formData, "nome")
  if (!nome) throw new Error("Nome do cliente e obrigatorio")

  const [registro] = await db.insert(cliente).values({
    empresaId,
    nome,
    tipoPessoa: formText(formData, "tipoPessoa") || "FISICA",
    cpfCnpj: formNullable(formData, "cpfCnpj"),
    dataNascimento: formDate(formData, "dataNascimento"),
    estadoCivil: formNullable(formData, "estadoCivil"),
    email: formNullable(formData, "email"),
    telefone: formNullable(formData, "telefone"),
    endereco: formNullable(formData, "endereco"),
    cidade: formNullable(formData, "cidade"),
    estado: formNullable(formData, "estado"),
    profissao: formNullable(formData, "profissao"),
    renda: formNumberString(formData, "renda", "0"),
    observacoes: formNullable(formData, "observacoes"),
    ativo: true,
  }).returning({ id: cliente.id })

  await audit(empresaId, user.id, "cliente", registro.id, "criar")
  revalidatePath("/clientes")
}

export async function atualizarCliente(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  await db.update(cliente).set({
    nome: formText(formData, "nome"),
    tipoPessoa: formText(formData, "tipoPessoa") || "FISICA",
    cpfCnpj: formNullable(formData, "cpfCnpj"),
    dataNascimento: formDate(formData, "dataNascimento"),
    estadoCivil: formNullable(formData, "estadoCivil"),
    email: formNullable(formData, "email"),
    telefone: formNullable(formData, "telefone"),
    endereco: formNullable(formData, "endereco"),
    cidade: formNullable(formData, "cidade"),
    estado: formNullable(formData, "estado"),
    profissao: formNullable(formData, "profissao"),
    renda: formNumberString(formData, "renda", "0"),
    observacoes: formNullable(formData, "observacoes"),
    updatedAt: new Date(),
  }).where(and(eq(cliente.id, id), eq(cliente.empresaId, empresaId)))
  await audit(empresaId, user.id, "cliente", id, "atualizar")
  revalidatePath("/clientes")
}

export async function arquivarCliente(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [reserva] = await db.select({ id: reservaLote.id }).from(reservaLote)
    .where(and(eq(reservaLote.clienteId, id), eq(reservaLote.empresaId, empresaId))).limit(1)
  const [propostaVinculada] = await db.select({ id: proposta.id }).from(proposta)
    .where(and(eq(proposta.clienteId, id), eq(proposta.empresaId, empresaId))).limit(1)
  const [contratoVinculado] = await db.select({ id: contrato.id }).from(contrato)
    .where(and(eq(contrato.clienteId, id), eq(contrato.empresaId, empresaId))).limit(1)
  const [conta] = await db.select({ id: contaReceber.id }).from(contaReceber)
    .where(and(eq(contaReceber.clienteId, id), eq(contaReceber.empresaId, empresaId))).limit(1)
  if (reserva || propostaVinculada || contratoVinculado || conta) {
    throw new Error("Nao e possivel excluir cliente com historico comercial ou financeiro")
  }
  await db.update(cliente).set({ ativo: false, deletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(cliente.id, id), eq(cliente.empresaId, empresaId)))
  await audit(empresaId, user.id, "cliente", id, "arquivar")
  revalidatePath("/clientes")
}

export async function criarCorretor(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const nome = formText(formData, "nome")
  if (!nome) throw new Error("Nome do corretor e obrigatorio")
  const email = formNullable(formData, "email")
  const userId = await garantirAcessoCorretor({
    empresaId,
    nome,
    email,
    senha: formText(formData, "senhaAcesso") || "Corretor123",
  })
  const [registro] = await db.insert(corretor).values({
    empresaId,
    userId,
    nome,
    cpf: formNullable(formData, "cpf"),
    creci: formNullable(formData, "creci"),
    email,
    telefone: formNullable(formData, "telefone"),
    comissaoPercentual: formNumberString(formData, "comissaoPercentual", "0"),
    ativo: true,
  }).returning({ id: corretor.id })
  await audit(empresaId, user.id, "corretor", registro.id, "criar")
  revalidatePath("/corretores")
}

export async function atualizarCorretor(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const nome = formText(formData, "nome")
  const email = formNullable(formData, "email")
  const senhaAcesso = formText(formData, "senhaAcesso")
  const userId = await garantirAcessoCorretor({
    empresaId,
    nome,
    email,
    senha: senhaAcesso || undefined,
  })
  await db.update(corretor).set({
    nome,
    userId,
    cpf: formNullable(formData, "cpf"),
    creci: formNullable(formData, "creci"),
    email,
    telefone: formNullable(formData, "telefone"),
    comissaoPercentual: formNumberString(formData, "comissaoPercentual", "0"),
    updatedAt: new Date(),
  }).where(and(eq(corretor.id, id), eq(corretor.empresaId, empresaId)))
  await audit(empresaId, user.id, "corretor", id, "atualizar")
  revalidatePath("/corretores")
}

export async function arquivarCorretor(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [leadVinculado] = await db.select({ id: lead.id }).from(lead)
    .where(and(eq(lead.responsavelId, id), eq(lead.empresaId, empresaId), isNull(lead.deletedAt))).limit(1)
  const [reserva] = await db.select({ id: reservaLote.id }).from(reservaLote)
    .where(and(eq(reservaLote.corretorId, id), eq(reservaLote.empresaId, empresaId))).limit(1)
  const [propostaVinculada] = await db.select({ id: proposta.id }).from(proposta)
    .where(and(eq(proposta.corretorId, id), eq(proposta.empresaId, empresaId))).limit(1)
  const [contratoVinculado] = await db.select({ id: contrato.id }).from(contrato)
    .where(and(eq(contrato.corretorId, id), eq(contrato.empresaId, empresaId))).limit(1)
  const [comissaoVinculada] = await db.select({ id: comissao.id }).from(comissao)
    .where(and(eq(comissao.corretorId, id), eq(comissao.empresaId, empresaId))).limit(1)
  if (leadVinculado || reserva || propostaVinculada || contratoVinculado || comissaoVinculada) {
    throw new Error("Nao e possivel excluir corretor com historico comercial")
  }
  await db.update(corretor).set({ ativo: false, deletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(corretor.id, id), eq(corretor.empresaId, empresaId)))
  await audit(empresaId, user.id, "corretor", id, "arquivar")
  revalidatePath("/corretores")
}

export async function criarLead(formData: FormData) {
  const { empresaId, user, papel } = await requireActiveEmpresa()
  const nome = formText(formData, "nome")
  if (!nome) throw new Error("Nome do lead e obrigatorio")
  const corretorId = papel === PAPEIS.CORRETOR
    ? await getCorretorIdDoUsuario(empresaId, user.id)
    : formInt(formData, "responsavelId") || null
  if (papel === PAPEIS.CORRETOR && !corretorId) {
    throw new Error("Usuario sem cadastro de corretor vinculado")
  }
  const [registro] = await db.insert(lead).values({
    empresaId,
    nome,
    telefone: formNullable(formData, "telefone"),
    email: formNullable(formData, "email"),
    origem: formText(formData, "origem") || "OUTROS",
    etapa: formText(formData, "etapa") || "LEAD_RECEBIDO",
    responsavelId: corretorId,
    proximoContato: formDateTime(formData, "proximoContato"),
    observacoes: formNullable(formData, "observacoes"),
    ativo: true,
  }).returning({ id: lead.id })
  await audit(empresaId, user.id, "lead", registro.id, "criar")
  revalidatePath("/leads")
}

export async function atualizarLead(id: number, formData: FormData) {
  const { empresaId, user, papel } = await requireActiveEmpresa()
  const corretorId = papel === PAPEIS.CORRETOR
    ? await getCorretorIdDoUsuario(empresaId, user.id)
    : null
  if (papel === PAPEIS.CORRETOR && !corretorId) {
    throw new Error("Usuario sem cadastro de corretor vinculado")
  }
  const responsavelId = papel === PAPEIS.CORRETOR ? (corretorId as number) : formInt(formData, "responsavelId") || null
  const values = {
    nome: formText(formData, "nome"),
    telefone: formNullable(formData, "telefone"),
    email: formNullable(formData, "email"),
    origem: formText(formData, "origem") || "OUTROS",
    etapa: formText(formData, "etapa") || "LEAD_RECEBIDO",
    responsavelId,
    proximoContato: formDateTime(formData, "proximoContato"),
    observacoes: formNullable(formData, "observacoes"),
    updatedAt: new Date(),
  }

  if (papel === PAPEIS.CORRETOR) {
    await db
      .update(lead)
      .set(values)
      .where(and(eq(lead.id, id), eq(lead.empresaId, empresaId), eq(lead.responsavelId, responsavelId as number)))
  } else {
    await db.update(lead).set(values).where(and(eq(lead.id, id), eq(lead.empresaId, empresaId)))
  }
  await audit(empresaId, user.id, "lead", id, "atualizar")
  revalidatePath("/leads")
}

export async function adicionarAtendimentoLead(leadId: number, formData: FormData) {
  const { empresaId, user, papel } = await requireActiveEmpresa()
  const corretorId = papel === PAPEIS.CORRETOR
    ? await getCorretorIdDoUsuario(empresaId, user.id)
    : null
  if (papel === PAPEIS.CORRETOR && !corretorId) {
    throw new Error("Usuario sem cadastro de corretor vinculado")
  }
  if (papel === PAPEIS.CORRETOR) {
    const responsavelId = corretorId as number
    const [registro] = await db
      .select({ id: lead.id })
      .from(lead)
      .where(and(eq(lead.id, leadId), eq(lead.empresaId, empresaId), eq(lead.responsavelId, responsavelId)))
      .limit(1)
    if (!registro) throw new Error("Lead nao autorizado")
  }
  const descricao = formText(formData, "descricao")
  if (!descricao) throw new Error("Descricao do atendimento e obrigatoria")
  await db.insert(atendimentoLead).values({
    empresaId,
    leadId,
    userId: user.id,
    descricao,
    proximoContato: formDateTime(formData, "proximoContato"),
  })
  await db.update(lead).set({
    proximoContato: formDateTime(formData, "proximoContato"),
    updatedAt: new Date(),
  }).where(and(eq(lead.id, leadId), eq(lead.empresaId, empresaId)))
  await audit(empresaId, user.id, "lead", leadId, "atendimento")
  revalidatePath("/leads")
}

export async function arquivarLead(id: number) {
  const { empresaId, user, papel } = await requireActiveEmpresa()
  const corretorId = papel === PAPEIS.CORRETOR
    ? await getCorretorIdDoUsuario(empresaId, user.id)
    : null
  if (papel === PAPEIS.CORRETOR && !corretorId) {
    throw new Error("Usuario sem cadastro de corretor vinculado")
  }
  const [atendimento] = await db
    .select({ id: atendimentoLead.id })
    .from(atendimentoLead)
    .where(and(eq(atendimentoLead.leadId, id), eq(atendimentoLead.empresaId, empresaId)))
    .limit(1)
  if (atendimento) {
    throw new Error("Nao e possivel excluir lead com historico de atendimentos")
  }

  if (papel === PAPEIS.CORRETOR) {
    await db
      .update(lead)
      .set({ ativo: false, deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(lead.id, id), eq(lead.empresaId, empresaId), eq(lead.responsavelId, corretorId as number)))
  } else {
    await db
      .update(lead)
      .set({ ativo: false, deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(lead.id, id), eq(lead.empresaId, empresaId)))
  }

  await audit(empresaId, user.id, "lead", id, "excluir")
  revalidatePath("/leads")
  revalidatePath("/")
}

export async function criarReserva(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const loteId = formInt(formData, "loteId")
  const clienteId = formInt(formData, "clienteId")
  const corretorId = formInt(formData, "corretorId")
  if (!loteId || !clienteId || !corretorId) throw new Error("Lote, cliente e corretor sao obrigatorios")

  const loteAtual = await getLoteDaEmpresa(loteId, empresaId)
  if (loteAtual.status !== LOTE_STATUS.DISPONIVEL) {
    throw new Error("Somente lotes disponiveis podem ser reservados")
  }

  const dias = formInt(formData, "prazoDias", 7) || 7
  const [registro] = await db.insert(reservaLote).values({
    empresaId,
    loteId,
    clienteId,
    corretorId,
    dataExpiracao: addDays(new Date(), dias),
    status: "ATIVA",
    observacoes: formNullable(formData, "observacoes"),
  }).returning({ id: reservaLote.id })

  await setLoteStatus(loteId, empresaId, user.id, LOTE_STATUS.RESERVADO, "Reserva criada")
  await audit(empresaId, user.id, "reserva_lote", registro.id, "criar")
  revalidatePath("/reservas")
  revalidatePath("/lotes")
  revalidatePath("/")
}

export async function cancelarReserva(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [reserva] = await db.select().from(reservaLote)
    .where(and(eq(reservaLote.id, id), eq(reservaLote.empresaId, empresaId)))
    .limit(1)
  if (!reserva) throw new Error("Reserva nao encontrada")
  await db.update(reservaLote).set({ status: "CANCELADA", updatedAt: new Date() })
    .where(and(eq(reservaLote.id, id), eq(reservaLote.empresaId, empresaId)))
  const loteAtual = await getLoteDaEmpresa(reserva.loteId, empresaId)
  if (loteAtual.status === LOTE_STATUS.RESERVADO) {
    await setLoteStatus(reserva.loteId, empresaId, user.id, LOTE_STATUS.DISPONIVEL, "Reserva cancelada")
  }
  await audit(empresaId, user.id, "reserva_lote", id, "cancelar")
  revalidatePath("/reservas")
  revalidatePath("/lotes")
}

export async function criarProposta(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const loteId = formInt(formData, "loteId")
  const clienteId = formInt(formData, "clienteId")
  if (!loteId || !clienteId) throw new Error("Lote e cliente sao obrigatorios")

  const loteAtual = await getLoteDaEmpresa(loteId, empresaId)
  if (loteAtual.status !== LOTE_STATUS.DISPONIVEL) {
    throw new Error("Somente lote disponivel pode receber proposta")
  }

  const valorLote = Number.parseFloat(String(loteAtual.preco ?? "0")) || 0
  const valorProposto = Number.parseFloat(formNumberString(formData, "valorProposto", "0")) || 0
  const entrada = Number.parseFloat(formNumberString(formData, "valorEntrada", "0")) || 0
  const parcelas = formInt(formData, "numParcelas")
  const saldo = Math.max(valorProposto - entrada, 0)
  const valorParcela = parcelas > 0 ? saldo / parcelas : 0
  const desconto = valorLote > 0 ? Math.max(((valorLote - valorProposto) / valorLote) * 100, 0) : 0

  const [registro] = await db.insert(proposta).values({
    empresaId,
    loteId,
    clienteId,
    corretorId: formInt(formData, "corretorId") || null,
    valorLote: valorLote.toFixed(2),
    valorProposto: valorProposto.toFixed(2),
    valorEntrada: entrada.toFixed(2),
    numParcelas: parcelas,
    valorParcela: valorParcela.toFixed(2),
    descontoPercentual: desconto.toFixed(2),
    condicoesPagamento: formNullable(formData, "condicoesPagamento"),
    status: PROPOSTA_STATUS.EM_ELABORACAO,
    observacoes: formNullable(formData, "observacoes"),
    criadoPor: user.id,
  }).returning({ id: proposta.id })

  await setLoteStatus(loteId, empresaId, user.id, LOTE_STATUS.EM_PROPOSTA, "Proposta criada")
  await db.insert(propostaHistorico).values({
    propostaId: registro.id,
    empresaId,
    statusAnterior: null,
    statusNovo: PROPOSTA_STATUS.EM_ELABORACAO,
    userId: user.id,
    observacao: "Proposta criada",
  })
  await audit(empresaId, user.id, "proposta", registro.id, "criar")
  revalidatePath("/propostas")
  revalidatePath("/lotes")
}

export async function submeterProposta(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [p] = await db.select().from(proposta)
    .where(and(eq(proposta.id, id), eq(proposta.empresaId, empresaId)))
    .limit(1)
  if (!p) throw new Error("Proposta nao encontrada")

  const desconto = Number.parseFloat(String(p.descontoPercentual ?? "0")) || 0
  const statusNovo = desconto <= 5 ? PROPOSTA_STATUS.APROVADA : PROPOSTA_STATUS.EM_ANALISE
  const nivel = desconto <= 5 ? "AUTOMATICA" : desconto <= 10 ? "GERENTE" : "DIRETORIA"

  await db.update(proposta).set({
    status: statusNovo,
    aprovadoPor: statusNovo === PROPOSTA_STATUS.APROVADA ? user.id : null,
    updatedAt: new Date(),
  }).where(and(eq(proposta.id, id), eq(proposta.empresaId, empresaId)))

  await db.insert(propostaHistorico).values({
    propostaId: id,
    empresaId,
    statusAnterior: p.status,
    statusNovo,
    userId: user.id,
    observacao: statusNovo === PROPOSTA_STATUS.APROVADA ? "Aprovacao automatica por desconto ate 5%" : "Enviada para aprovacao",
  })
  await db.insert(aprovacaoProposta).values({
    empresaId,
    propostaId: id,
    nivel,
    status: statusNovo === PROPOSTA_STATUS.APROVADA ? "APROVADA" : "PENDENTE",
    aprovadoPor: statusNovo === PROPOSTA_STATUS.APROVADA ? user.id : null,
    observacao: "Regra de desconto aplicada",
  })

  if (statusNovo === PROPOSTA_STATUS.APROVADA) {
    await setLoteStatus(p.loteId, empresaId, user.id, LOTE_STATUS.PROPOSTA_APROVADA, "Proposta aprovada")
  }

  await audit(empresaId, user.id, "proposta", id, "submeter")
  revalidatePath("/propostas")
  revalidatePath("/")
}

export async function aprovarProposta(id: number, formData?: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [p] = await db.select().from(proposta)
    .where(and(eq(proposta.id, id), eq(proposta.empresaId, empresaId)))
    .limit(1)
  if (!p) throw new Error("Proposta nao encontrada")

  await db.update(proposta).set({ status: PROPOSTA_STATUS.APROVADA, aprovadoPor: user.id, updatedAt: new Date() })
    .where(and(eq(proposta.id, id), eq(proposta.empresaId, empresaId)))
  await db.insert(propostaHistorico).values({
    propostaId: id,
    empresaId,
    statusAnterior: p.status,
    statusNovo: PROPOSTA_STATUS.APROVADA,
    userId: user.id,
    observacao: formData ? formNullable(formData, "observacao") : "Aprovada",
  })
  await db.insert(aprovacaoProposta).values({
    empresaId,
    propostaId: id,
    nivel: "MANUAL",
    status: "APROVADA",
    aprovadoPor: user.id,
    observacao: formData ? formNullable(formData, "observacao") : "Aprovada manualmente",
  })
  await setLoteStatus(p.loteId, empresaId, user.id, LOTE_STATUS.PROPOSTA_APROVADA, "Proposta aprovada")
  await audit(empresaId, user.id, "proposta", id, "aprovar")
  revalidatePath("/propostas")
  revalidatePath("/")
}

export async function rejeitarProposta(id: number, formData?: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [p] = await db.select().from(proposta)
    .where(and(eq(proposta.id, id), eq(proposta.empresaId, empresaId)))
    .limit(1)
  if (!p) throw new Error("Proposta nao encontrada")
  const motivo = formData ? formNullable(formData, "motivoRecusa") : "Rejeitada"
  await db.update(proposta).set({ status: PROPOSTA_STATUS.REJEITADA, motivoRecusa: motivo, updatedAt: new Date() })
    .where(and(eq(proposta.id, id), eq(proposta.empresaId, empresaId)))
  await db.insert(propostaHistorico).values({
    propostaId: id,
    empresaId,
    statusAnterior: p.status,
    statusNovo: PROPOSTA_STATUS.REJEITADA,
    userId: user.id,
    observacao: motivo,
  })
  const loteAtual = await getLoteDaEmpresa(p.loteId, empresaId)
  if (loteAtual.status === LOTE_STATUS.EM_PROPOSTA) {
    await setLoteStatus(p.loteId, empresaId, user.id, LOTE_STATUS.DISPONIVEL, "Proposta rejeitada")
  }
  await audit(empresaId, user.id, "proposta", id, "rejeitar")
  revalidatePath("/propostas")
  revalidatePath("/lotes")
}

export async function gerarContrato(propostaId: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [p] = await db.select().from(proposta)
    .where(and(eq(proposta.id, propostaId), eq(proposta.empresaId, empresaId)))
    .limit(1)
  if (!p) throw new Error("Proposta nao encontrada")
  if (p.status !== PROPOSTA_STATUS.APROVADA) throw new Error("Somente propostas aprovadas geram contrato")

  const numero = "CT-" + empresaId + "-" + propostaId + "-" + Date.now().toString().slice(-6)
  const [registro] = await db.insert(contrato).values({
    empresaId,
    propostaId,
    clienteId: p.clienteId,
    loteId: p.loteId,
    corretorId: p.corretorId,
    numero,
    valorTotal: String(p.valorProposto),
    status: "GERADO",
  }).returning({ id: contrato.id })

  if (Number(p.valorEntrada) > 0) {
    await db.insert(contaReceber).values({
      empresaId,
      clienteId: p.clienteId,
      contratoId: registro.id,
      parcela: 0,
      vencimento: new Date().toISOString().slice(0, 10),
      valor: String(p.valorEntrada),
      status: "ABERTO",
    })
  }

  await audit(empresaId, user.id, "contrato", registro.id, "gerar")
  revalidatePath("/contratos")
  revalidatePath("/propostas")
}

export async function assinarContrato(id: number) {
  const { empresaId, user } = await requireActiveEmpresa()
  const [c] = await db.select().from(contrato)
    .where(and(eq(contrato.id, id), eq(contrato.empresaId, empresaId)))
    .limit(1)
  if (!c) throw new Error("Contrato nao encontrado")

  await db.update(contrato).set({ status: "ASSINADO", updatedAt: new Date() })
    .where(and(eq(contrato.id, id), eq(contrato.empresaId, empresaId)))
  await setLoteStatus(c.loteId, empresaId, user.id, LOTE_STATUS.VENDIDO, "Contrato assinado")

  if (c.corretorId) {
    const [corretorRegistro] = await db.select().from(corretor)
      .where(and(eq(corretor.id, c.corretorId), eq(corretor.empresaId, empresaId)))
      .limit(1)
    const percentual = Number.parseFloat(String(corretorRegistro?.comissaoPercentual ?? "0")) || 0
    const valorTotal = Number.parseFloat(String(c.valorTotal ?? "0")) || 0
    await db.insert(comissao).values({
      empresaId,
      corretorId: c.corretorId,
      contratoId: id,
      percentual: percentual.toFixed(2),
      valor: ((valorTotal * percentual) / 100).toFixed(2),
      status: "PREVISTA",
    })
  }

  await audit(empresaId, user.id, "contrato", id, "assinar")
  revalidatePath("/contratos")
  revalidatePath("/lotes")
  revalidatePath("/")
}

export async function atualizarComissaoStatus(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  await db.update(comissao).set({ status: formText(formData, "status"), updatedAt: new Date() })
    .where(and(eq(comissao.id, id), eq(comissao.empresaId, empresaId)))
  await audit(empresaId, user.id, "comissao", id, "atualizar_status")
  revalidatePath("/contratos")
  revalidatePath("/")
}

export async function criarContaReceber(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  await db.insert(contaReceber).values({
    empresaId,
    clienteId: formInt(formData, "clienteId"),
    contratoId: formInt(formData, "contratoId") || null,
    parcela: formInt(formData, "parcela", 1),
    vencimento: formDate(formData, "vencimento") ?? new Date().toISOString().slice(0, 10),
    valor: formNumberString(formData, "valor", "0"),
    status: formText(formData, "status") || "ABERTO",
  })
  await audit(empresaId, user.id, "conta_receber", "nova", "criar")
  revalidatePath("/financeiro")
  revalidatePath("/")
}

export async function criarContaPagar(formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  await db.insert(contaPagar).values({
    empresaId,
    descricao: formText(formData, "descricao"),
    favorecido: formNullable(formData, "favorecido"),
    vencimento: formDate(formData, "vencimento") ?? new Date().toISOString().slice(0, 10),
    valor: formNumberString(formData, "valor", "0"),
    status: formText(formData, "status") || "ABERTO",
  })
  await audit(empresaId, user.id, "conta_pagar", "nova", "criar")
  revalidatePath("/financeiro")
  revalidatePath("/")
}

export async function atualizarContaReceberStatus(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  await db.update(contaReceber).set({ status: formText(formData, "status"), updatedAt: new Date() })
    .where(and(eq(contaReceber.id, id), eq(contaReceber.empresaId, empresaId)))
  await audit(empresaId, user.id, "conta_receber", id, "atualizar_status")
  revalidatePath("/financeiro")
  revalidatePath("/")
}

export async function atualizarContaPagarStatus(id: number, formData: FormData) {
  const { empresaId, user } = await requireActiveEmpresa()
  await db.update(contaPagar).set({ status: formText(formData, "status"), updatedAt: new Date() })
    .where(and(eq(contaPagar.id, id), eq(contaPagar.empresaId, empresaId)))
  await audit(empresaId, user.id, "conta_pagar", id, "atualizar_status")
  revalidatePath("/financeiro")
}

export async function expirarReservasVencidas() {
  const { empresaId, user } = await requireActiveEmpresa()
  const vencidas = await db
    .select()
    .from(reservaLote)
    .where(
      and(
        eq(reservaLote.empresaId, empresaId),
        eq(reservaLote.status, "ATIVA"),
        lt(reservaLote.dataExpiracao, new Date()),
      ),
    )

  for (const reserva of vencidas) {
    await db
      .update(reservaLote)
      .set({ status: "VENCIDA", updatedAt: new Date() })
      .where(and(eq(reservaLote.id, reserva.id), eq(reservaLote.empresaId, empresaId)))

    const loteAtual = await getLoteDaEmpresa(reserva.loteId, empresaId)
    if (loteAtual.status === LOTE_STATUS.RESERVADO) {
      await setLoteStatus(reserva.loteId, empresaId, user.id, LOTE_STATUS.DISPONIVEL, "Reserva vencida")
    }
  }

  revalidatePath("/reservas")
  revalidatePath("/lotes")
  revalidatePath("/")
  return { expiradas: vencidas.length }
}

// ---------------------------------------------------------------------------
// Gestão de Usuários
// ---------------------------------------------------------------------------

export async function listarUsuariosEmpresa() {
  const { empresaId, papel } = await requireActiveEmpresa()

  if (papel !== PAPEIS.ADMIN_GERAL && papel !== PAPEIS.ADMIN_EMPRESA) {
    throw new Error("Acesso negado")
  }

  return db
    .select({
      userId: usuarioEmpresa.userId,
      papel: usuarioEmpresa.papel,
      createdAt: usuarioEmpresa.createdAt,
      name: authUser.name,
      email: authUser.email,
    })
    .from(usuarioEmpresa)
    .innerJoin(authUser, eq(usuarioEmpresa.userId, authUser.id))
    .where(eq(usuarioEmpresa.empresaId, empresaId))
    .orderBy(usuarioEmpresa.createdAt)
}

export async function criarUsuario(formData: FormData) {
  const { empresaId, papel, user } = await requireActiveEmpresa()

  if (papel !== PAPEIS.ADMIN_GERAL && papel !== PAPEIS.ADMIN_EMPRESA) {
    throw new Error("Acesso negado")
  }

  const nome = formText(formData, "nome")
  const email = formText(formData, "email")
  const senha = formText(formData, "senha")
  const papelNovo = formText(formData, "papel")

  if (!nome) throw new Error("Nome é obrigatório")
  if (!email) throw new Error("E-mail é obrigatório")
  if (!senha || senha.length < 8) throw new Error("Senha deve ter no mínimo 8 caracteres")

  // Restrição de papel: ADMIN_EMPRESA não pode criar outro ADMIN_GERAL
  const papeisPermitidos =
    papel === PAPEIS.ADMIN_GERAL
      ? [PAPEIS.ADMIN_GERAL, PAPEIS.ADMIN_EMPRESA, PAPEIS.GERENTE, PAPEIS.CORRETOR]
      : [PAPEIS.ADMIN_EMPRESA, PAPEIS.GERENTE, PAPEIS.CORRETOR]

  if (!papeisPermitidos.includes(papelNovo as typeof PAPEIS[keyof typeof PAPEIS])) {
    throw new Error("Papel inválido")
  }

  const emailNormalizado = email.trim().toLowerCase()

  // Verifica se usuário já existe
  const [existente] = await db
    .select()
    .from(authUser)
    .where(eq(authUser.email, emailNormalizado))
    .limit(1)

  const userId = existente?.id ?? crypto.randomUUID()

  if (!existente) {
    await db.insert(authUser).values({
      id: userId,
      name: nome,
      email: emailNormalizado,
      emailVerified: true,
      role: papelNovo,
    })
  } else {
    await db
      .update(authUser)
      .set({ name: nome, role: papelNovo, updatedAt: new Date() })
      .where(eq(authUser.id, userId))
  }

  // Cria/atualiza credencial de senha
  const password = await hashPassword(senha)
  const [credential] = await db
    .select()
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
    .limit(1)

  if (credential) {
    await db
      .update(account)
      .set({ password, updatedAt: new Date() })
      .where(eq(account.id, credential.id))
  } else {
    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password,
    })
  }

  // Vincula à empresa com o papel escolhido (ou atualiza se já vinculado)
  const [vinculoExistente] = await db
    .select()
    .from(usuarioEmpresa)
    .where(and(eq(usuarioEmpresa.userId, userId), eq(usuarioEmpresa.empresaId, empresaId)))
    .limit(1)

  if (vinculoExistente) {
    await db
      .update(usuarioEmpresa)
      .set({ papel: papelNovo })
      .where(and(eq(usuarioEmpresa.userId, userId), eq(usuarioEmpresa.empresaId, empresaId)))
  } else {
    await db.insert(usuarioEmpresa).values({
      userId,
      empresaId,
      papel: papelNovo,
    })
  }

  await audit(empresaId, user.id, "usuario", userId, "CRIAR", { email: emailNormalizado, papelNovo })
  revalidatePath("/usuarios")
}

export async function atualizarUsuario(userId: string, formData: FormData) {
  const { empresaId, papel, user } = await requireActiveEmpresa()
  if (papel !== PAPEIS.ADMIN_GERAL && papel !== PAPEIS.ADMIN_EMPRESA) {
    throw new Error("Sem permissao para editar usuarios")
  }
  if (userId === user.id) {
    throw new Error("Edite seus dados pessoais pelo menu da conta")
  }

  const nome = formText(formData, "nome")
  const email = formText(formData, "email").toLowerCase()
  const papelNovo = formText(formData, "papel")
  const senha = formText(formData, "senha")

  if (!nome) throw new Error("Nome e obrigatorio")
  if (!email || !email.includes("@")) throw new Error("E-mail invalido")
  if (!Object.values(PAPEIS).includes(papelNovo as Papel)) {
    throw new Error("Papel invalido")
  }
  if (papel !== PAPEIS.ADMIN_GERAL && papelNovo === PAPEIS.ADMIN_GERAL) {
    throw new Error("Somente o administrador geral pode atribuir esse papel")
  }
  if (senha && senha.length < 8) {
    throw new Error("A senha deve ter pelo menos 8 caracteres")
  }

  const [vinculo] = await db
    .select({ id: usuarioEmpresa.id })
    .from(usuarioEmpresa)
    .where(and(eq(usuarioEmpresa.userId, userId), eq(usuarioEmpresa.empresaId, empresaId)))
    .limit(1)

  if (!vinculo) throw new Error("Usuario nao pertence a empresa ativa")

  const [emailExistente] = await db
    .select({ id: authUser.id })
    .from(authUser)
    .where(eq(authUser.email, email))
    .limit(1)

  if (emailExistente && emailExistente.id !== userId) {
    throw new Error("Ja existe outro usuario com este e-mail")
  }

  await db
    .update(authUser)
    .set({ name: nome, email, role: papelNovo, updatedAt: new Date() })
    .where(eq(authUser.id, userId))

  await db
    .update(usuarioEmpresa)
    .set({ papel: papelNovo })
    .where(and(eq(usuarioEmpresa.userId, userId), eq(usuarioEmpresa.empresaId, empresaId)))

  if (senha) {
    const password = await hashPassword(senha)
    const [credential] = await db
      .select({ id: account.id })
      .from(account)
      .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
      .limit(1)

    if (credential) {
      await db
        .update(account)
        .set({ password, updatedAt: new Date() })
        .where(eq(account.id, credential.id))
    } else {
      await db.insert(account).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password,
      })
    }
  }

  await audit(empresaId, user.id, "usuario", userId, "EDITAR", { email, papelNovo })
  revalidatePath("/usuarios")
}

export async function removerUsuarioEmpresa(userId: string) {
  const { empresaId, papel, user } = await requireActiveEmpresa()

  if (papel !== PAPEIS.ADMIN_GERAL && papel !== PAPEIS.ADMIN_EMPRESA) {
    throw new Error("Acesso negado")
  }

  if (userId === user.id) {
    throw new Error("Você não pode remover a si mesmo")
  }

  await db
    .delete(usuarioEmpresa)
    .where(and(eq(usuarioEmpresa.userId, userId), eq(usuarioEmpresa.empresaId, empresaId)))

  await audit(empresaId, user.id, "usuario", userId, "REMOVER_VINCULO")
  revalidatePath("/usuarios")
}

export async function alterarPapelUsuario(userId: string, papelNovo: string) {
  const { empresaId, papel, user } = await requireActiveEmpresa()

  if (papel !== PAPEIS.ADMIN_GERAL && papel !== PAPEIS.ADMIN_EMPRESA) {
    throw new Error("Acesso negado")
  }

  if (userId === user.id) {
    throw new Error("Você não pode alterar seu próprio papel")
  }

  const papeisPermitidos =
    papel === PAPEIS.ADMIN_GERAL
      ? [PAPEIS.ADMIN_GERAL, PAPEIS.ADMIN_EMPRESA, PAPEIS.GERENTE, PAPEIS.CORRETOR]
      : [PAPEIS.ADMIN_EMPRESA, PAPEIS.GERENTE, PAPEIS.CORRETOR]

  if (!papeisPermitidos.includes(papelNovo as typeof PAPEIS[keyof typeof PAPEIS])) {
    throw new Error("Papel inválido")
  }

  await db
    .update(usuarioEmpresa)
    .set({ papel: papelNovo })
    .where(and(eq(usuarioEmpresa.userId, userId), eq(usuarioEmpresa.empresaId, empresaId)))

  await db
    .update(authUser)
    .set({ role: papelNovo, updatedAt: new Date() })
    .where(eq(authUser.id, userId))

  await audit(empresaId, user.id, "usuario", userId, "ALTERAR_PAPEL", { papelNovo })
  revalidatePath("/usuarios")
}
