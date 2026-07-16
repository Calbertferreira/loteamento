import { Badge } from "@/components/ui/badge"

const positive = new Set(["ATIVA", "ATIVO", "DISPONIVEL", "APROVADA", "ASSINADO", "RECEBIDO", "PAGO", "PAGA", "VENDA"])
const warning = new Set(["EM_PROPOSTA", "PROPOSTA_APROVADA", "EM_ANALISE", "ENVIADA", "ABERTO", "ATRASADO", "PREVISTA", "LIBERADA"])
const danger = new Set(["INATIVA", "INATIVO", "CANCELADO", "BLOQUEADO", "REJEITADA", "PERDIDO"])

export function StatusBadge({
  value,
  labels = {},
}: {
  value: string | null | undefined
  labels?: Record<string, string>
}) {
  const current = value ?? "-"
  if (current === "RESERVADO") {
    return (
      <Badge className="border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-300">
        {labels[current] ?? current}
      </Badge>
    )
  }

  const variant = danger.has(current)
    ? "destructive"
    : positive.has(current)
      ? "default"
      : warning.has(current)
        ? "secondary"
        : "outline"

  return <Badge variant={variant}>{labels[current] ?? current}</Badge>
}
