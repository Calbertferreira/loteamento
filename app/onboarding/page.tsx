import { redirect } from "next/navigation"
import { getSessionUser, getUserEmpresas } from "@/lib/session"
import { Card } from "@/components/ui/card"
import { EmpresaForm } from "@/components/empresa-form"
import { MapPinned } from "lucide-react"

export default async function OnboardingPage() {
  const user = await getSessionUser()
  if (!user) redirect("/sign-in")

  const empresas = await getUserEmpresas(user.id)
  if (empresas.length > 0) redirect("/")

  return (
    <main className="min-h-svh bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <MapPinned className="size-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance">
            Bem-vindo ao TerraGestão
          </h1>
          <p className="mt-1 text-muted-foreground text-pretty">
            Para começar, cadastre a sua primeira empresa. Você poderá criar ou
            participar de outras empresas depois.
          </p>
        </div>
        <Card className="p-6">
          <EmpresaForm redirectTo="/" />
        </Card>
      </div>
    </main>
  )
}
