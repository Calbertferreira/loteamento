import { redirect } from "next/navigation"
import { requireActiveEmpresa } from "@/lib/session"
import {
  listarUsuariosEmpresa,
  criarUsuario,
  removerUsuarioEmpresa,
  atualizarUsuario,
} from "@/app/actions/mvp"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Field, SelectField, SubmitButton, SecondaryButton } from "@/components/form-fields"
import { PAPEIS, PAPEL_LABEL, formatDateTime } from "@/lib/constants"

export default async function UsuariosPage() {
  const { papel, user: usuarioLogado } = await requireActiveEmpresa()

  if (papel !== PAPEIS.ADMIN_GERAL && papel !== PAPEIS.ADMIN_EMPRESA) {
    redirect("/")
  }

  const usuarios = await listarUsuariosEmpresa()

  const papeisDisponiveis =
    papel === PAPEIS.ADMIN_GERAL
      ? [
          { value: PAPEIS.ADMIN_GERAL, label: PAPEL_LABEL.ADMIN_GERAL },
          { value: PAPEIS.ADMIN_EMPRESA, label: PAPEL_LABEL.ADMIN_EMPRESA },
          { value: PAPEIS.GERENTE, label: PAPEL_LABEL.GERENTE },
          { value: PAPEIS.CORRETOR, label: PAPEL_LABEL.CORRETOR },
        ]
      : [
          { value: PAPEIS.ADMIN_EMPRESA, label: PAPEL_LABEL.ADMIN_EMPRESA },
          { value: PAPEIS.GERENTE, label: PAPEL_LABEL.GERENTE },
          { value: PAPEIS.CORRETOR, label: PAPEL_LABEL.CORRETOR },
        ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuários"
        description="Cadastre e gerencie usuários com acesso à empresa ativa."
      />

      <Card>
        <CardHeader>
          <CardTitle>Novo usuário</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={criarUsuario} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Nome completo" name="nome" required />
            <Field label="E-mail" name="email" type="email" required />
            <Field
              label="Senha inicial"
              name="senha"
              type="password"
              required
              placeholder="Minimo 8 caracteres"
            />
            <SelectField
              label="Papel"
              name="papel"
              required
              options={papeisDisponiveis}
              defaultValue={PAPEIS.CORRETOR}
            />
            <div className="sm:col-span-2 lg:col-span-4">
              <SubmitButton>Cadastrar usuário</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usuários cadastrados ({usuarios.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Papel</TableHead>
                <TableHead>Desde</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usuarios.map((u) => {
                const ehVoce = u.userId === usuarioLogado.id
                return (
                  <TableRow key={u.userId}>
                    <TableCell className="font-medium">
                      {u.name}
                      {ehVoce && (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                          voce
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <PapelBadge papel={u.papel} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDateTime(u.createdAt)}
                    </TableCell>
                    <TableCell>
                      {!ehVoce ? (
                        <details className="min-w-56">
                          <summary className="cursor-pointer text-sm text-primary">
                            Editar
                          </summary>
                          <div className="mt-3 space-y-3 rounded-lg border border-border p-3">
                            <form
                              action={atualizarUsuario.bind(null, u.userId)}
                              className="grid gap-3 sm:grid-cols-2"
                            >
                              <Field
                                label="Nome completo"
                                name="nome"
                                defaultValue={u.name}
                                required
                                className="sm:col-span-2"
                              />
                              <Field
                                label="E-mail"
                                name="email"
                                type="email"
                                defaultValue={u.email}
                                required
                                className="sm:col-span-2"
                              />
                              <Field
                                label="Nova senha"
                                name="senha"
                                type="password"
                                placeholder="Deixe em branco para manter"
                                className="sm:col-span-2"
                              />
                              <SelectField
                                label="Papel"
                                name="papel"
                                defaultValue={u.papel}
                                options={papeisDisponiveis}
                                className="sm:col-span-2"
                              />
                              <div className="sm:col-span-2">
                                <SubmitButton>Salvar edição</SubmitButton>
                              </div>
                            </form>
                            <form action={removerUsuarioEmpresa.bind(null, u.userId)}>
                              <SecondaryButton>Remover da empresa</SecondaryButton>
                            </form>
                          </div>
                        </details>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
              {usuarios.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    Nenhum usuário cadastrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function PapelBadge({ papel }: { papel: string }) {
  const cores: Record<string, string> = {
    ADMIN_GERAL: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
    ADMIN_EMPRESA: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    GERENTE: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    CORRETOR: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cores[papel] ?? "bg-muted text-muted-foreground"}`}
    >
      {PAPEL_LABEL[papel] ?? papel}
    </span>
  )
}
