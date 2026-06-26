import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { usuarioEmpresa, empresa, user as authUser } from "@/lib/db/schema"
import { and, eq } from "drizzle-orm"
import { headers, cookies } from "next/headers"

const EMPRESA_COOKIE = "empresa_ativa"

export type SessionUser = {
  id: string
  name: string
  email: string
  role: string
}

function resolveEffectivePapel(globalRole?: string | null, vinculoPapel?: string | null) {
  if (globalRole === "ADMIN_GERAL") return "ADMIN_GERAL"
  return vinculoPapel ?? globalRole ?? "CORRETOR"
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: (session.user as { role?: string }).role ?? "CORRETOR",
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) throw new Error("Unauthorized")
  return user
}

export async function getUserId(): Promise<string> {
  const user = await requireUser()
  return user.id
}

/** Empresas às quais o usuário tem vínculo (com seu papel em cada uma). */
export async function getUserEmpresas(userId: string) {
  const rows = await db
    .select({
      id: empresa.id,
      razaoSocial: empresa.razaoSocial,
      nomeFantasia: empresa.nomeFantasia,
      papel: usuarioEmpresa.papel,
      globalRole: authUser.role,
    })
    .from(usuarioEmpresa)
    .innerJoin(empresa, eq(usuarioEmpresa.empresaId, empresa.id))
    .innerJoin(authUser, eq(authUser.id, usuarioEmpresa.userId))
    .where(and(eq(usuarioEmpresa.userId, userId), eq(empresa.ativo, true)))

  return rows.map(({ globalRole, papel, ...row }) => ({
    ...row,
    papel: resolveEffectivePapel(globalRole, papel),
  }))
}

/**
 * Resolve a empresa ativa para a requisição atual.
 * Lê o cookie de empresa ativa e valida que o usuário tem vínculo com ela.
 * Se inválido/ausente, cai para a primeira empresa vinculada.
 */
export async function getActiveEmpresaId(userId: string): Promise<number | null> {
  const empresas = await getUserEmpresas(userId)
  if (empresas.length === 0) return null

  const cookieStore = await cookies()
  const raw = cookieStore.get(EMPRESA_COOKIE)?.value
  const cookieId = raw ? Number.parseInt(raw, 10) : Number.NaN

  if (!Number.isNaN(cookieId) && empresas.some((e) => e.id === cookieId)) {
    return cookieId
  }
  return empresas[0].id
}

/** Garante que existe uma empresa ativa válida; lança se não houver vínculo. */
export async function requireActiveEmpresa() {
  const user = await requireUser()
  const empresaId = await getActiveEmpresaId(user.id)
  if (empresaId == null) {
    throw new Error("Usuário sem empresa vinculada")
  }
  const vinculo = await db
    .select({ papel: usuarioEmpresa.papel })
    .from(usuarioEmpresa)
    .where(
      and(
        eq(usuarioEmpresa.userId, user.id),
        eq(usuarioEmpresa.empresaId, empresaId),
      ),
    )
    .limit(1)

  return {
    user,
    empresaId,
    papel: resolveEffectivePapel(user.role, vinculo[0]?.papel),
  }
}

export const EMPRESA_COOKIE_NAME = EMPRESA_COOKIE
