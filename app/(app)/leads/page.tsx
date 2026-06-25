import { and, eq, isNull } from "drizzle-orm"
import { adicionarAtendimentoLead, arquivarLead, atualizarLead, criarLead } from "@/app/actions/mvp"
import { Field, SelectField, SubmitButton, TextAreaField, SecondaryButton } from "@/components/form-fields"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { db } from "@/lib/db"
import { atendimentoLead, corretor, lead } from "@/lib/db/schema"
import { formatDateTime, LEAD_ETAPA_LABEL, LEAD_ORIGEM_LABEL, PAPEIS } from "@/lib/constants"
import { requireActiveEmpresa } from "@/lib/session"
import { whatsappHref } from "@/lib/contact"

export default async function LeadsPage() {
  const { empresaId, user, papel } = await requireActiveEmpresa()
  const isCorretor = papel === PAPEIS.CORRETOR

  const [corretorAtivo] = isCorretor
    ? await db
        .select({ id: corretor.id, nome: corretor.nome })
        .from(corretor)
        .where(and(eq(corretor.empresaId, empresaId), eq(corretor.userId, user.id), isNull(corretor.deletedAt)))
        .limit(1)
    : []

  const corretorId = corretorAtivo?.id ?? null
  const [leads, corretores, atendimentos] = await Promise.all([
    db
      .select()
      .from(lead)
      .where(
        and(
          eq(lead.empresaId, empresaId),
          isNull(lead.deletedAt),
          isCorretor ? eq(lead.responsavelId, corretorId) : undefined,
        ),
      ),
    db.select().from(corretor).where(and(eq(corretor.empresaId, empresaId), isNull(corretor.deletedAt))),
    db.select().from(atendimentoLead).where(eq(atendimentoLead.empresaId, empresaId)).limit(50),
  ])

  const origemOptions = Object.entries(LEAD_ORIGEM_LABEL).map(([value, label]) => ({ value, label }))
  const etapaOptions = Object.entries(LEAD_ETAPA_LABEL).map(([value, label]) => ({ value, label }))
  const responsavelOptions = [
    { value: "", label: "Sem responsavel" },
    ...corretores.map((c) => ({ value: c.id, label: c.nome })),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM de leads"
        description={isCorretor ? "Acompanhe apenas seus leads e atendimentos." : "Cadastre oportunidades, acompanhe o funil e registre atendimentos."}
      />

      {isCorretor && !corretorId && (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Seu usuario ainda nao esta vinculado a um cadastro de corretor. O CRM individual fica disponivel apos esse vinculo.
          </CardContent>
        </Card>
      )}

      {(!isCorretor || corretorId) && (
        <Card>
          <CardHeader>
            <CardTitle>Novo lead</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={criarLead} className="grid gap-4 sm:grid-cols-3">
              <Field label="Nome" name="nome" required />
              <Field label="Telefone" name="telefone" mask="phone" />
              <Field label="E-mail" name="email" type="email" />
              <SelectField label="Origem" name="origem" defaultValue="OUTROS" options={origemOptions} />
              <SelectField label="Etapa" name="etapa" defaultValue="LEAD_RECEBIDO" options={etapaOptions} />
              {isCorretor ? (
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Responsavel</span>
                  <span className="flex h-8 items-center rounded-lg border border-input px-2.5 text-sm text-muted-foreground">
                    {corretorAtivo?.nome}
                  </span>
                </div>
              ) : (
                <SelectField label="Responsavel" name="responsavelId" options={responsavelOptions} />
              )}
              <Field label="Proximo contato" name="proximoContato" type="datetime-local" />
              <TextAreaField label="Observacoes" name="observacoes" className="sm:col-span-3" />
              <div className="sm:col-span-3">
                <SubmitButton>Cadastrar lead</SubmitButton>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{isCorretor ? "Meus leads" : "Leads cadastrados"}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Proximo contato</TableHead>
                {!isCorretor && <TableHead>Responsavel</TableHead>}
                <TableHead>Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((item) => {
                const historico = atendimentos.filter((a) => a.leadId === item.id)
                const responsavel = corretores.find((c) => c.id === item.responsavelId)?.nome ?? "-"
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.nome}
                      <br />
                      <span className="text-xs text-muted-foreground">{item.telefone || item.email || "-"}</span>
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
                    <TableCell>{LEAD_ORIGEM_LABEL[item.origem] ?? item.origem}</TableCell>
                    <TableCell>
                      <StatusBadge value={item.etapa} labels={LEAD_ETAPA_LABEL} />
                    </TableCell>
                    <TableCell>{formatDateTime(item.proximoContato)}</TableCell>
                    {!isCorretor && <TableCell>{responsavel}</TableCell>}
                    <TableCell>
                      <details className="min-w-80">
                        <summary className="cursor-pointer text-sm text-primary">Editar e atender</summary>
                        <form action={atualizarLead.bind(null, item.id)} className="mt-3 grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                          <Field label="Nome" name="nome" defaultValue={item.nome} required />
                          <Field label="Telefone" name="telefone" defaultValue={item.telefone} mask="phone" />
                          <Field label="E-mail" name="email" type="email" defaultValue={item.email} />
                          <SelectField label="Origem" name="origem" defaultValue={item.origem} options={origemOptions} />
                          <SelectField label="Etapa" name="etapa" defaultValue={item.etapa} options={etapaOptions} />
                          {!isCorretor && (
                            <SelectField label="Responsavel" name="responsavelId" defaultValue={item.responsavelId} options={responsavelOptions} />
                          )}
                          <Field label="Proximo contato" name="proximoContato" type="datetime-local" />
                          <TextAreaField label="Observacoes" name="observacoes" defaultValue={item.observacoes} className="sm:col-span-2" />
                          <SubmitButton>Salvar</SubmitButton>
                        </form>
                        <form action={adicionarAtendimentoLead.bind(null, item.id)} className="mt-3 grid gap-3 rounded-lg border border-border p-3">
                          <TextAreaField label="Atendimento" name="descricao" />
                          <Field label="Proximo contato" name="proximoContato" type="datetime-local" />
                          <SubmitButton>Registrar atendimento</SubmitButton>
                        </form>
                        {historico.length > 0 && (
                          <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                            {historico.map((h) => (
                              <p key={h.id}>
                                {formatDateTime(h.createdAt)} - {h.descricao}
                              </p>
                            ))}
                          </div>
                        )}
                        <form action={arquivarLead.bind(null, item.id)} className="mt-3">
                          <SecondaryButton>Excluir</SecondaryButton>
                        </form>
                      </details>
                    </TableCell>
                  </TableRow>
                )
              })}
              {leads.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isCorretor ? 5 : 6} className="text-muted-foreground">
                    Nenhum lead cadastrado.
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
