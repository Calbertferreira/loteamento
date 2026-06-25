import { and, eq, isNull } from "drizzle-orm"
import { criarLoteamento, atualizarLoteamento, arquivarLoteamento, criarQuadra, atualizarQuadra, arquivarQuadra } from "@/app/actions/mvp"
import { Field, SelectField, SubmitButton, TextAreaField, SecondaryButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { loteamento, quadra } from "@/lib/db/schema"
import { requireActiveEmpresa } from "@/lib/session"

export default async function LoteamentosPage() {
  const { empresaId } = await requireActiveEmpresa()
  const [loteamentos, quadras] = await Promise.all([
    db.select().from(loteamento).where(and(eq(loteamento.empresaId, empresaId), isNull(loteamento.deletedAt))),
    db.select().from(quadra).where(and(eq(quadra.empresaId, empresaId), isNull(quadra.deletedAt))),
  ])
  const loteamentoOptions = [{ value: "", label: "Selecione" }, ...loteamentos.map((l) => ({ value: l.id, label: l.nome }))]

  return (
    <div className="space-y-6">
      <PageHeader title="Loteamentos e quadras" description="Cadastre empreendimentos, organize quadras e mantenha a estrutura comercial por empresa." />

      <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <Card>
          <CardHeader><CardTitle>Novo loteamento</CardTitle></CardHeader>
          <CardContent>
            <form action={criarLoteamento} className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome" name="nome" required className="sm:col-span-2" />
              <Field label="Cidade" name="cidade" />
              <Field label="Estado" name="estado" />
              <Field label="Endereço" name="endereco" className="sm:col-span-2" />
              <Field label="Área total" name="areaTotal" type="number" />
              <SelectField label="Status" name="status" defaultValue="ATIVO" options={[{ value: "ATIVO", label: "Ativo" }, { value: "INATIVO", label: "Inativo" }]} />
              <TextAreaField label="Descrição" name="descricao" className="sm:col-span-2" />
              <div className="sm:col-span-2"><SubmitButton>Cadastrar loteamento</SubmitButton></div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Nova quadra</CardTitle></CardHeader>
          <CardContent>
            <form action={criarQuadra} className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Loteamento" name="loteamentoId" required options={loteamentoOptions} className="sm:col-span-2" />
              <Field label="Código" name="codigo" />
              <Field label="Nome" name="nome" required />
              <TextAreaField label="Descrição" name="descricao" className="sm:col-span-2" />
              <div className="sm:col-span-2"><SubmitButton>Cadastrar quadra</SubmitButton></div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Loteamentos cadastrados</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Cidade/UF</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
            <TableBody>
              {loteamentos.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.nome}</TableCell>
                  <TableCell>{[item.cidade, item.estado].filter(Boolean).join("/") || "-"}</TableCell>
                  <TableCell><StatusBadge value={item.status} /></TableCell>
                  <TableCell>
                    <details className="min-w-64">
                      <summary className="cursor-pointer text-sm text-primary">Editar</summary>
                      <form action={atualizarLoteamento.bind(null, item.id)} className="mt-3 grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                        <Field label="Nome" name="nome" defaultValue={item.nome} required className="sm:col-span-2" />
                        <Field label="Cidade" name="cidade" defaultValue={item.cidade} />
                        <Field label="Estado" name="estado" defaultValue={item.estado} />
                        <Field label="Endereço" name="endereco" defaultValue={item.endereco} className="sm:col-span-2" />
                        <Field label="Área total" name="areaTotal" type="number" defaultValue={item.areaTotal} />
                        <SelectField label="Status" name="status" defaultValue={item.status} options={[{ value: "ATIVO", label: "Ativo" }, { value: "INATIVO", label: "Inativo" }]} />
                        <TextAreaField label="Descrição" name="descricao" defaultValue={item.descricao} className="sm:col-span-2" />
                        <SubmitButton>Salvar</SubmitButton>
                      </form>
                      <form action={arquivarLoteamento.bind(null, item.id)} className="mt-2"><SecondaryButton>Excluir</SecondaryButton></form>
                    </details>
                  </TableCell>
                </TableRow>
              ))}
              {loteamentos.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">Nenhum loteamento cadastrado.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Quadras cadastradas</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Quadra</TableHead><TableHead>Loteamento</TableHead><TableHead>Descrição</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
            <TableBody>
              {quadras.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.codigo || item.nome}</TableCell>
                  <TableCell>{loteamentos.find((l) => l.id === item.loteamentoId)?.nome ?? "-"}</TableCell>
                  <TableCell>{item.descricao || "-"}</TableCell>
                  <TableCell>
                    <details className="min-w-64">
                      <summary className="cursor-pointer text-sm text-primary">Editar</summary>
                      <form action={atualizarQuadra.bind(null, item.id)} className="mt-3 grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                        <SelectField label="Loteamento" name="loteamentoId" defaultValue={item.loteamentoId} options={loteamentoOptions} required className="sm:col-span-2" />
                        <Field label="Código" name="codigo" defaultValue={item.codigo} />
                        <Field label="Nome" name="nome" defaultValue={item.nome} required />
                        <TextAreaField label="Descrição" name="descricao" defaultValue={item.descricao} className="sm:col-span-2" />
                        <SubmitButton>Salvar</SubmitButton>
                      </form>
                      <form action={arquivarQuadra.bind(null, item.id)} className="mt-2"><SecondaryButton>Excluir</SecondaryButton></form>
                    </details>
                  </TableCell>
                </TableRow>
              ))}
              {quadras.length === 0 && <TableRow><TableCell colSpan={4} className="text-muted-foreground">Nenhuma quadra cadastrada.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
