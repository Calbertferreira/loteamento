import { and, eq, isNull } from "drizzle-orm"
import { arquivarCorretor, atualizarCorretor, criarCorretor } from "@/app/actions/mvp"
import { Field, SubmitButton, SecondaryButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { corretor } from "@/lib/db/schema"
import { formatPercent } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"
import { whatsappHref } from "@/lib/contact"

export default async function CorretoresPage() {
  const { empresaId } = await requireActiveEmpresa()
  const corretores = await db
    .select()
    .from(corretor)
    .where(and(eq(corretor.empresaId, empresaId), isNull(corretor.deletedAt)))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Corretores"
        description="Gerencie corretores, CRECI, percentual de comissao e acesso ao sistema."
      />
      <Card>
        <CardHeader>
          <CardTitle>Novo corretor</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={criarCorretor} className="grid gap-4 sm:grid-cols-3">
            <Field label="Nome" name="nome" required />
            <Field label="CPF" name="cpf" mask="cpf" />
            <Field label="CRECI" name="creci" />
            <Field label="Telefone" name="telefone" mask="phone" />
            <Field label="E-mail" name="email" type="email" />
            <Field label="Comissao %" name="comissaoPercentual" type="number" />
            <Field
              label="Senha de acesso"
              name="senhaAcesso"
              type="password"
              defaultValue="Corretor123"
            />
            <div className="sm:col-span-3">
              <SubmitButton>Cadastrar corretor</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Corretores cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>CRECI</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Comissao</TableHead>
                <TableHead>Acesso</TableHead>
                <TableHead>Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {corretores.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.nome}</TableCell>
                  <TableCell>{item.creci || "-"}</TableCell>
                  <TableCell>
                    {item.telefone || item.email || "-"}
                    {whatsappHref(item.telefone, `Ola ${item.nome}, tudo bem?`) && (
                      <>
                        <br />
                        <a
                          href={whatsappHref(item.telefone, `Ola ${item.nome}, tudo bem?`) ?? "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-primary underline-offset-4 hover:underline"
                        >
                          Enviar WhatsApp
                        </a>
                      </>
                    )}
                  </TableCell>
                  <TableCell>{formatPercent(item.comissaoPercentual)}</TableCell>
                  <TableCell>{item.userId ? "Liberado" : "Sem acesso"}</TableCell>
                  <TableCell>
                    <details className="min-w-64">
                      <summary className="cursor-pointer text-sm text-primary">
                        Editar
                      </summary>
                      <form
                        action={atualizarCorretor.bind(null, item.id)}
                        className="mt-3 grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2"
                      >
                        <Field
                          label="Nome"
                          name="nome"
                          defaultValue={item.nome}
                          required
                          className="sm:col-span-2"
                        />
                        <Field label="CPF" name="cpf" defaultValue={item.cpf} mask="cpf" />
                        <Field label="CRECI" name="creci" defaultValue={item.creci} />
                        <Field
                          label="Telefone"
                          name="telefone"
                          defaultValue={item.telefone}
                          mask="phone"
                        />
                        <Field
                          label="E-mail"
                          name="email"
                          type="email"
                          defaultValue={item.email}
                        />
                        <Field
                          label="Comissao %"
                          name="comissaoPercentual"
                          type="number"
                          defaultValue={item.comissaoPercentual}
                        />
                        <Field
                          label="Nova senha de acesso"
                          name="senhaAcesso"
                          type="password"
                          placeholder="Preencha para redefinir"
                          className="sm:col-span-2"
                        />
                        <SubmitButton>Salvar</SubmitButton>
                      </form>
                      <form action={arquivarCorretor.bind(null, item.id)} className="mt-2">
                        <SecondaryButton>Excluir</SecondaryButton>
                      </form>
                    </details>
                  </TableCell>
                </TableRow>
              ))}
              {corretores.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    Nenhum corretor cadastrado.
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
