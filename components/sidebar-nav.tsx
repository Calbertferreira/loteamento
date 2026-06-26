"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Map,
  LandPlot,
  Users,
  Briefcase,
  FileText,
  Building2,
  Handshake,
  ReceiptText,
  WalletCards,
  Target,
  UserCog,
} from "lucide-react"

const ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/loteamentos", label: "Loteamentos", icon: Map, roles: ["ADMIN_GERAL", "ADMIN_EMPRESA", "GERENTE"] },
  { href: "/lotes", label: "Lotes", icon: LandPlot },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/corretores", label: "Corretores", icon: Briefcase, roles: ["ADMIN_GERAL", "ADMIN_EMPRESA", "GERENTE"] },
  { href: "/leads", label: "Leads", icon: Target },
  { href: "/reservas", label: "Reservas", icon: Handshake },
  { href: "/propostas", label: "Propostas", icon: FileText },
  { href: "/contratos", label: "Contratos", icon: ReceiptText },
  { href: "/financeiro", label: "Financeiro", icon: WalletCards, roles: ["ADMIN_GERAL", "ADMIN_EMPRESA"] },
  { href: "/empresa", label: "Empresa", icon: Building2 },
  { href: "/usuarios", label: "Usuarios", icon: UserCog, roles: ["ADMIN_GERAL", "ADMIN_EMPRESA"] },
]

export function SidebarNav({ papel }: { papel: string }) {
  const pathname = usePathname()
  const items = ITEMS.filter((item) => !item.roles || item.roles.includes(papel))

  return (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(item.href + "/")
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
