"use client"

import { useState } from "react"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Menu, MapPinned } from "lucide-react"
import { SidebarNav } from "@/components/sidebar-nav"
import { EmpresaSwitcher } from "@/components/empresa-switcher"
import { UserMenu } from "@/components/user-menu"

type EmpresaItem = {
  id: number
  razaoSocial: string
  nomeFantasia: string | null
  papel: string
}

export function AppShell({
  children,
  empresas,
  empresaAtivaId,
  user,
  papelAtivo,
}: {
  children: React.ReactNode
  empresas: EmpresaItem[]
  empresaAtivaId: number
  user: { name: string; email: string }
  papelAtivo: string
}) {
  const [open, setOpen] = useState(false)

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex items-center gap-2 px-5 py-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
          <MapPinned className="size-4" />
        </div>
        <span className="font-heading text-lg font-semibold text-sidebar-foreground">
          TerraGestão
        </span>
      </div>
      <div className="px-3 pb-2">
        <EmpresaSwitcher empresas={empresas} ativaId={empresaAtivaId} />
      </div>
      <div className="flex-1 overflow-y-auto" onClick={() => setOpen(false)}>
        <SidebarNav papel={papelAtivo} />
      </div>
    </div>
  )

  return (
    <div className="flex min-h-svh bg-background">
      {/* Sidebar desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border lg:block">
        <div className="sticky top-0 h-svh">{sidebarContent}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card px-4">
          <div className="flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={
                  <Button variant="ghost" size="icon" className="lg:hidden" />
                }
              >
                <Menu className="size-5" />
                <span className="sr-only">Abrir menu</span>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
                {sidebarContent}
              </SheetContent>
            </Sheet>
          </div>
          <div className="flex items-center gap-3">
            <UserMenu name={user.name} email={user.email} papel={papelAtivo} />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
