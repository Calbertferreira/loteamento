import { EmpresaForm } from "@/components/empresa-form"
import { PageHeader } from "@/components/page-header"
import { Card } from "@/components/ui/card"

export default function NovaEmpresaPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Nova empresa"
        description="Cadastre outra empresa proprietária e alterne entre empresas pelo seletor lateral."
      />
      <Card className="p-6">
        <EmpresaForm redirectTo="/empresa" />
      </Card>
    </div>
  )
}
