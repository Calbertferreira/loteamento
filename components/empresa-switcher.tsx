"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react"
import { trocarEmpresaAtiva } from "@/app/actions/empresas"
import { toast } from "sonner"
import Link from "next/link"

type EmpresaItem = {
  id: number
  razaoSocial: string
  nomeFantasia: string | null
  papel: string
}

export function EmpresaSwitcher({
  empresas,
  ativaId,
}: {
  empresas: EmpresaItem[]
  ativaId: number
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const ativa = empresas.find((e) => e.id === ativaId) ?? empresas[0]

  function selecionar(id: number) {
    if (id === ativaId) return
    startTransition(async () => {
      try {
        await trocarEmpresaAtiva(id)
        toast.success("Empresa alterada")
        router.refresh()
      } catch {
        toast.error("Não foi possível trocar de empresa")
      }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        className="flex w-full items-center gap-2 rounded-md bg-sidebar-accent px-3 py-2 text-left text-sm transition-colors hover:bg-sidebar-accent/80 disabled:opacity-60"
      >
        <div className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
          <Building2 className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sidebar-foreground">
            {ativa?.nomeFantasia || ativa?.razaoSocial || "Empresa"}
          </p>
          <p className="truncate text-xs text-sidebar-foreground/60">
            {empresas.length} empresa{empresas.length !== 1 ? "s" : ""}
          </p>
        </div>
        <ChevronsUpDown className="size-4 text-sidebar-foreground/60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Suas empresas</DropdownMenuLabel>
        {empresas.map((e) => (
          <DropdownMenuItem
            key={e.id}
            onClick={() => selecionar(e.id)}
            className="cursor-pointer"
          >
            <Building2 className="size-4 text-muted-foreground" />
            <span className="flex-1 truncate">
              {e.nomeFantasia || e.razaoSocial}
            </span>
            {e.id === ativaId && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          render={<Link href="/empresa/nova" />}
          className="cursor-pointer"
        >
          <Plus className="size-4" />
          Nova empresa
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
