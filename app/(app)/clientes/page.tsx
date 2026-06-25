import { and, eq, isNull } from "drizzle-orm"
import { arquivarCliente, atualizarCliente, criarCliente } from "@/app/actions/mvp"
import { Field, SelectField, SubmitButton, TextAreaField, SecondaryButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { cliente } from "@/lib/db/schema"
import { formatCurrency, TIPO_PESSOA_LABEL } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"
import { whatsappHref } from "@/lib/contact"

export default async function ClientesPage() {
  const { empresaId } = await requireActiveEmpresa()
  const clientes = await db.select().from(cliente).where(and(eq(cliente.empresaId, empresaId), isNull(cliente.deletedAt)))
  const tipoOptions = Object.entries(TIPO_PESSOA_LABEL).map(([value, label]) => ({ value, label }))

  return (
    <div className="space-y-6">
      <PageHeader title="Clientes" description="Cadastre compradores e mantenha dados usados em reservas, propostas e contratos." />
      <Card>
        <CardHeader><CardTitle>Novo cliente</CardTitle></CardHeader>
        <CardContent>
          <form action={criarCliente} className="grid gap-4 sm:grid-cols-3">
            <Field label="Nome" name="nome" required className="sm:col-span-2" />
            <SelectField label="Tipo" name="tipoPessoa" defaultValue="FISICA" options={tipoOptions} />
            <Field label="CPF/CNPJ" name="cpfCnpj" mask="cpfCnpj" />
            <Field label="Nascimento" name="dataNascimento" type="date" />
            <Field label="Estado civil" name="estadoCivil" />
            <Field label="Telefone" name="telefone" mask="phone" />
            <Field label="E-mail" name="email" type="email" />
            <Field label="Profissão" name="profissao" />
            <Field label="Renda" name="renda" type="number" />
            <Field label="Cidade" name="cidade" />
            <Field label="Estado" name="estado" />
            <Field label="Endereço" name="endereco" className="sm:col-span-3" />
            <TextAreaField label="Observações" name="observacoes" className="sm:col-span-3" />
            <div className="sm:col-span-3"><SubmitButton>Cadastrar cliente</SubmitButton></div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Clientes cadastrados</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Contato</TableHead><TableHead>Documento</TableHead><TableHead>Renda</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
            <TableBody>
              {clientes.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.nome}</TableCell>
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
                  <TableCell>{item.cpfCnpj || "-"}</TableCell>
                  <TableCell>{formatCurrency(item.renda)}</TableCell>
                  <TableCell>
                    <details className="min-w-72">
                      <summary className="cursor-pointer text-sm text-primary">Editar</summary>
                      <form action={atualizarCliente.bind(null, item.id)} className="mt-3 grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                        <Field label="Nome" name="nome" defaultValue={item.nome} required className="sm:col-span-2" />
                        <SelectField label="Tipo" name="tipoPessoa" defaultValue={item.tipoPessoa} options={tipoOptions} />
                        <Field label="CPF/CNPJ" name="cpfCnpj" defaultValue={item.cpfCnpj} mask="cpfCnpj" />
                        <Field label="Nascimento" name="dataNascimento" type="date" defaultValue={item.dataNascimento} />
                        <Field label="Estado civil" name="estadoCivil" defaultValue={item.estadoCivil} />
                        <Field label="Telefone" name="telefone" defaultValue={item.telefone} mask="phone" />
                        <Field label="E-mail" name="email" type="email" defaultValue={item.email} />
                        <Field label="Profissão" name="profissao" defaultValue={item.profissao} />
                        <Field label="Renda" name="renda" type="number" defaultValue={item.renda} />
                        <Field label="Endereço" name="endereco" defaultValue={item.endereco} className="sm:col-span-2" />
                        <SubmitButton>Salvar</SubmitButton>
                      </form>
                      <form action={arquivarCliente.bind(null, item.id)} className="mt-2"><SecondaryButton>Excluir</SecondaryButton></form>
                    </details>
                  </TableCell>
                </TableRow>
              ))}
              {clientes.length === 0 && <TableRow><TableCell colSpan={5} className="text-muted-foreground">Nenhum cliente cadastrado.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
