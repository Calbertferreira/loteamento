import { redirect } from "next/navigation"
import { getSessionUser, getUserEmpresas, getActiveEmpresaId } from "@/lib/session"
import { AppShell } from "@/components/app-shell"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getSessionUser()
  if (!user) redirect("/sign-in")

  const empresas = await getUserEmpresas(user.id)
  if (empresas.length === 0) redirect("/onboarding")

  const empresaAtivaId = (await getActiveEmpresaId(user.id)) as number
  const ativa = empresas.find((e) => e.id === empresaAtivaId) ?? empresas[0]

  return (
    <AppShell
      empresas={empresas}
      empresaAtivaId={empresaAtivaId}
      user={{ name: user.name, email: user.email }}
      papelAtivo={ativa.papel}
    >
      {children}
    </AppShell>
  )
}
