import { obterEmpresaAtiva } from "@/app/actions/empresas"
import { requireActiveEmpresa } from "@/lib/session"
import { Card } from "@/components/ui/card"
import { EmpresaForm } from "@/components/empresa-form"
import { PageHeader } from "@/components/page-header"
import { PAPEIS, PAPEL_LABEL } from "@/lib/constants"

export default async function EmpresaPage() {
  const [empresa, { papel }] = await Promise.all([
    obterEmpresaAtiva(),
    requireActiveEmpresa(),
  ])

  const podeEditar =
    papel === PAPEIS.ADMIN_EMPRESA || papel === PAPEIS.ADMIN_GERAL

  if (!empresa) {
    return <p className="text-muted-foreground">Empresa não encontrada.</p>
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Dados da empresa"
        description={`Seu papel nesta empresa: ${PAPEL_LABEL[papel] ?? papel}`}
      />
      <Card className="p-6">
        {podeEditar ? (
          <EmpresaForm empresa={empresa} />
        ) : (
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Razão social" value={empresa.razaoSocial} />
            <Field label="Nome fantasia" value={empresa.nomeFantasia} />
            <Field label="CNPJ" value={empresa.cnpj} />
            <Field label="E-mail" value={empresa.email} />
            <Field label="Telefone" value={empresa.telefone} />
            <Field label="Cidade" value={empresa.cidade} />
            <Field label="Estado" value={empresa.estado} />
          </dl>
        )}
      </Card>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground">{value || "-"}</dd>
    </div>
  )
}
