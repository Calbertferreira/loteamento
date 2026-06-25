"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MaskedInput } from "@/components/masked-input"
import { criarEmpresa, atualizarEmpresa } from "@/app/actions/empresas"
import { toast } from "sonner"

type Empresa = {
  id: number
  razaoSocial: string
  nomeFantasia: string | null
  cnpj: string | null
  inscricaoEstadual?: string | null
  email: string | null
  telefone: string | null
  endereco: string | null
  cidade: string | null
  estado: string | null
  responsavel?: string | null
  banco?: string | null
  agencia?: string | null
  conta?: string | null
  chavePix?: string | null
  status?: string | null
}

export function EmpresaForm({
  empresa,
  redirectTo,
}: {
  empresa?: Empresa
  redirectTo?: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const isEdit = !!empresa

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        if (isEdit) {
          await atualizarEmpresa(empresa.id, formData)
          toast.success("Empresa atualizada")
        } else {
          await criarEmpresa(formData)
          toast.success("Empresa criada")
        }
        router.push(redirectTo ?? "/empresa")
        router.refresh()
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Erro ao salvar"
        setError(msg)
        toast.error(msg)
      }
    })
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput label="Razão social" name="razaoSocial" required defaultValue={empresa?.razaoSocial} className="sm:col-span-2" />
        <FormInput label="Nome fantasia" name="nomeFantasia" defaultValue={empresa?.nomeFantasia} />
        <FormInput label="CNPJ" name="cnpj" defaultValue={empresa?.cnpj} mask="cnpj" />
        <FormInput label="Inscrição estadual" name="inscricaoEstadual" defaultValue={empresa?.inscricaoEstadual} />
        <FormInput label="Responsável" name="responsavel" defaultValue={empresa?.responsavel} />
        <FormInput label="E-mail" name="email" type="email" defaultValue={empresa?.email} />
        <FormInput label="Telefone" name="telefone" defaultValue={empresa?.telefone} mask="phone" />
        <FormInput label="Endereço" name="endereco" defaultValue={empresa?.endereco} className="sm:col-span-2" />
        <FormInput label="Cidade" name="cidade" defaultValue={empresa?.cidade} />
        <FormInput label="Estado (UF)" name="estado" maxLength={2} defaultValue={empresa?.estado} />
        <FormInput label="Banco" name="banco" defaultValue={empresa?.banco} />
        <FormInput label="Agência" name="agencia" defaultValue={empresa?.agencia} />
        <FormInput label="Conta" name="conta" defaultValue={empresa?.conta} />
        <FormInput label="Chave PIX" name="chavePix" defaultValue={empresa?.chavePix} />
        {isEdit && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="status">Status</Label>
            <select
              id="status"
              name="status"
              defaultValue={empresa?.status ?? "ATIVA"}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option value="ATIVA">Ativa</option>
              <option value="INATIVA">Inativa</option>
            </select>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : isEdit ? "Salvar alterações" : "Criar empresa"}
        </Button>
      </div>
    </form>
  )
}

function FormInput({
  label,
  name,
  defaultValue,
  className,
  type = "text",
  required,
  maxLength,
  mask,
}: {
  label: string
  name: string
  defaultValue?: string | null
  className?: string
  type?: string
  required?: boolean
  maxLength?: number
  mask?: "phone" | "cpf" | "cnpj" | "cpfCnpj"
}) {
  return (
    <div className={"flex flex-col gap-2 " + (className ?? "")}>
      <Label htmlFor={name}>{label}{required ? " *" : ""}</Label>
      {mask ? (
        <MaskedInput
          id={name}
          name={name}
          type={type}
          required={required}
          maxLength={maxLength}
          defaultValue={defaultValue ?? ""}
          mask={mask}
        />
      ) : (
        <Input
          id={name}
          name={name}
          type={type}
          required={required}
          maxLength={maxLength}
          defaultValue={defaultValue ?? ""}
        />
      )}
    </div>
  )
}
