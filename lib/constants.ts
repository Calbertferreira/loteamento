export const PAPEIS = {
  ADMIN_GERAL: "ADMIN_GERAL",
  ADMIN_EMPRESA: "ADMIN_EMPRESA",
  GERENTE: "GERENTE",
  CORRETOR: "CORRETOR",
} as const

export type Papel = (typeof PAPEIS)[keyof typeof PAPEIS]

export const PAPEL_LABEL: Record<string, string> = {
  ADMIN_GERAL: "Administrador Geral",
  ADMIN_EMPRESA: "Administrador da Empresa",
  GERENTE: "Gerente Comercial",
  CORRETOR: "Corretor",
}

export const STATUS_ATIVO_LABEL: Record<string, string> = {
  ATIVA: "Ativa",
  ATIVO: "Ativo",
  INATIVA: "Inativa",
  INATIVO: "Inativo",
}

export const LOTE_STATUS = {
  DISPONIVEL: "DISPONIVEL",
  RESERVADO: "RESERVADO",
  EM_PROPOSTA: "EM_PROPOSTA",
  PROPOSTA_APROVADA: "PROPOSTA_APROVADA",
  VENDIDO: "VENDIDO",
  CANCELADO: "CANCELADO",
  BLOQUEADO: "BLOQUEADO",
} as const

export type LoteStatus = (typeof LOTE_STATUS)[keyof typeof LOTE_STATUS]

export const LOTE_STATUS_LABEL: Record<string, string> = {
  DISPONIVEL: "Disponível",
  RESERVADO: "Reservado",
  EM_PROPOSTA: "Em proposta",
  PROPOSTA_APROVADA: "Proposta aprovada",
  VENDIDO: "Vendido",
  CANCELADO: "Cancelado",
  BLOQUEADO: "Bloqueado",
}

export const PROPOSTA_STATUS = {
  EM_ELABORACAO: "EM_ELABORACAO",
  ENVIADA: "ENVIADA",
  EM_ANALISE: "EM_ANALISE",
  APROVADA: "APROVADA",
  REJEITADA: "REJEITADA",
  CANCELADA: "CANCELADA",
} as const

export type PropostaStatus =
  (typeof PROPOSTA_STATUS)[keyof typeof PROPOSTA_STATUS]

export const PROPOSTA_STATUS_LABEL: Record<string, string> = {
  EM_ELABORACAO: "Em elaboração",
  ENVIADA: "Enviada",
  EM_ANALISE: "Em análise",
  APROVADA: "Aprovada",
  REJEITADA: "Rejeitada",
  CANCELADA: "Cancelada",
}

export const CONTRATO_STATUS_LABEL: Record<string, string> = {
  GERADO: "Gerado",
  ASSINADO: "Assinado",
  CANCELADO: "Cancelado",
}

export const COMISSAO_STATUS_LABEL: Record<string, string> = {
  PREVISTA: "Prevista",
  LIBERADA: "Liberada",
  PAGA: "Paga",
}

export const FINANCEIRO_STATUS_LABEL: Record<string, string> = {
  ABERTO: "Aberto",
  RECEBIDO: "Recebido",
  ATRASADO: "Atrasado",
  PAGO: "Pago",
  CANCELADO: "Cancelado",
}

export const LEAD_ORIGEM = {
  SITE: "SITE",
  FACEBOOK: "FACEBOOK",
  INSTAGRAM: "INSTAGRAM",
  WHATSAPP: "WHATSAPP",
  INDICACAO: "INDICACAO",
  FEIRAO: "FEIRAO",
  OUTROS: "OUTROS",
} as const

export const LEAD_ORIGEM_LABEL: Record<string, string> = {
  SITE: "Site",
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  WHATSAPP: "WhatsApp",
  INDICACAO: "Indicação",
  FEIRAO: "Feirão",
  OUTROS: "Outros",
}

export const LEAD_ETAPA = {
  LEAD_RECEBIDO: "LEAD_RECEBIDO",
  PRIMEIRO_CONTATO: "PRIMEIRO_CONTATO",
  VISITA_AGENDADA: "VISITA_AGENDADA",
  VISITA_REALIZADA: "VISITA_REALIZADA",
  INTERESSE: "INTERESSE",
  PROPOSTA: "PROPOSTA",
  VENDA: "VENDA",
  PERDIDO: "PERDIDO",
} as const

export const LEAD_ETAPA_LABEL: Record<string, string> = {
  LEAD_RECEBIDO: "Lead recebido",
  PRIMEIRO_CONTATO: "Primeiro contato",
  VISITA_AGENDADA: "Visita agendada",
  VISITA_REALIZADA: "Visita realizada",
  INTERESSE: "Interesse",
  PROPOSTA: "Proposta",
  VENDA: "Venda",
  PERDIDO: "Perdido",
}

export const TIPO_PESSOA_LABEL: Record<string, string> = {
  FISICA: "Pessoa Física",
  JURIDICA: "Pessoa Jurídica",
}

export function formatCurrency(value: number | string | null | undefined) {
  const n = typeof value === "string" ? Number.parseFloat(value) : (value ?? 0)
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(n as number) ? (n as number) : 0)
}

export function formatNumber(value: number | string | null | undefined) {
  const n = typeof value === "string" ? Number.parseFloat(value) : (value ?? 0)
  return new Intl.NumberFormat("pt-BR").format(
    Number.isFinite(n as number) ? (n as number) : 0,
  )
}

export function formatPercent(value: number | string | null | undefined) {
  const n = typeof value === "string" ? Number.parseFloat(value) : (value ?? 0)
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n as number) ? (n as number) : 0) + "%"
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "-"
  const d = typeof value === "string" ? new Date(value) : value
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d)
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "-"
  const d = typeof value === "string" ? new Date(value) : value
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d)
}
