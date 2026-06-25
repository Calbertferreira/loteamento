import {
  pgTable,
  text,
  timestamp,
  boolean,
  serial,
  integer,
  numeric,
  unique,
  date,
} from "drizzle-orm/pg-core"

// ---------------------------------------------------------------------------
// Better Auth tables (camelCase column names - do not rename)
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").default(false).notNull(),
  image: text("image"),
  role: text("role").default("CORRETOR").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
})

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
})

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
})

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
})

// ---------------------------------------------------------------------------
// App tables (multiempresa)
// ---------------------------------------------------------------------------

export const empresa = pgTable("empresa", {
  id: serial("id").primaryKey(),
  razaoSocial: text("razaoSocial").notNull(),
  nomeFantasia: text("nomeFantasia"),
  cnpj: text("cnpj"),
  inscricaoEstadual: text("inscricaoEstadual"),
  email: text("email"),
  telefone: text("telefone"),
  endereco: text("endereco"),
  cidade: text("cidade"),
  estado: text("estado"),
  responsavel: text("responsavel"),
  banco: text("banco"),
  agencia: text("agencia"),
  conta: text("conta"),
  chavePix: text("chavePix"),
  status: text("status").default("ATIVA").notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const usuarioEmpresa = pgTable(
  "usuario_empresa",
  {
    id: serial("id").primaryKey(),
    userId: text("userId").notNull(),
    empresaId: integer("empresaId").notNull(),
    papel: text("papel").default("CORRETOR").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    uniqUserEmpresa: unique().on(t.userId, t.empresaId),
  }),
)

export const loteamento = pgTable("loteamento", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  endereco: text("endereco"),
  cidade: text("cidade"),
  estado: text("estado"),
  areaTotal: numeric("areaTotal", { precision: 12, scale: 2 }),
  status: text("status").default("ATIVO").notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const quadra = pgTable("quadra", {
  id: serial("id").primaryKey(),
  loteamentoId: integer("loteamentoId").notNull(),
  empresaId: integer("empresaId").notNull(),
  codigo: text("codigo"),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const lote = pgTable("lote", {
  id: serial("id").primaryKey(),
  quadraId: integer("quadraId").notNull(),
  loteamentoId: integer("loteamentoId").notNull(),
  empresaId: integer("empresaId").notNull(),
  numero: text("numero").notNull(),
  area: numeric("area", { precision: 12, scale: 2 }),
  preco: numeric("preco", { precision: 14, scale: 2 }).default("0").notNull(),
  status: text("status").default("DISPONIVEL").notNull(),
  observacoes: text("observacoes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const loteStatusHistorico = pgTable("lote_status_historico", {
  id: serial("id").primaryKey(),
  loteId: integer("loteId").notNull(),
  empresaId: integer("empresaId").notNull(),
  statusAnterior: text("statusAnterior"),
  statusNovo: text("statusNovo").notNull(),
  userId: text("userId").notNull(),
  observacao: text("observacao"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
})

export const cliente = pgTable("cliente", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  nome: text("nome").notNull(),
  tipoPessoa: text("tipoPessoa").default("FISICA").notNull(),
  cpfCnpj: text("cpfCnpj"),
  dataNascimento: date("dataNascimento"),
  estadoCivil: text("estadoCivil"),
  email: text("email"),
  telefone: text("telefone"),
  endereco: text("endereco"),
  cidade: text("cidade"),
  estado: text("estado"),
  profissao: text("profissao"),
  renda: numeric("renda", { precision: 14, scale: 2 }),
  observacoes: text("observacoes"),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const corretor = pgTable("corretor", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  userId: text("userId"),
  nome: text("nome").notNull(),
  cpf: text("cpf"),
  creci: text("creci"),
  email: text("email"),
  telefone: text("telefone"),
  comissaoPercentual: numeric("comissaoPercentual", { precision: 5, scale: 2 })
    .default("0")
    .notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const lead = pgTable("lead", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  nome: text("nome").notNull(),
  telefone: text("telefone"),
  email: text("email"),
  origem: text("origem").default("OUTROS").notNull(),
  etapa: text("etapa").default("LEAD_RECEBIDO").notNull(),
  responsavelId: integer("responsavelId"),
  proximoContato: timestamp("proximoContato"),
  observacoes: text("observacoes"),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const atendimentoLead = pgTable("atendimento_lead", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  leadId: integer("leadId").notNull(),
  userId: text("userId").notNull(),
  descricao: text("descricao").notNull(),
  proximoContato: timestamp("proximoContato"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
})

export const reservaLote = pgTable("reserva_lote", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  loteId: integer("loteId").notNull(),
  corretorId: integer("corretorId").notNull(),
  clienteId: integer("clienteId").notNull(),
  dataReserva: timestamp("dataReserva").defaultNow().notNull(),
  dataExpiracao: timestamp("dataExpiracao").notNull(),
  status: text("status").default("ATIVA").notNull(),
  observacoes: text("observacoes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
})

export const proposta = pgTable("proposta", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  loteId: integer("loteId").notNull(),
  clienteId: integer("clienteId").notNull(),
  corretorId: integer("corretorId"),
  valorLote: numeric("valorLote", { precision: 14, scale: 2 })
    .default("0")
    .notNull(),
  valorProposto: numeric("valorProposto", { precision: 14, scale: 2 }).notNull(),
  valorEntrada: numeric("valorEntrada", { precision: 14, scale: 2 })
    .default("0")
    .notNull(),
  numParcelas: integer("numParcelas").default(0).notNull(),
  valorParcela: numeric("valorParcela", { precision: 14, scale: 2 })
    .default("0")
    .notNull(),
  descontoPercentual: numeric("descontoPercentual", { precision: 5, scale: 2 })
    .default("0")
    .notNull(),
  condicoesPagamento: text("condicoesPagamento"),
  status: text("status").default("EM_ELABORACAO").notNull(),
  observacoes: text("observacoes"),
  criadoPor: text("criadoPor").notNull(),
  aprovadoPor: text("aprovadoPor"),
  motivoRecusa: text("motivoRecusa"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const propostaHistorico = pgTable("proposta_historico", {
  id: serial("id").primaryKey(),
  propostaId: integer("propostaId").notNull(),
  empresaId: integer("empresaId").notNull(),
  statusAnterior: text("statusAnterior"),
  statusNovo: text("statusNovo").notNull(),
  userId: text("userId").notNull(),
  observacao: text("observacao"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
})

export const aprovacaoProposta = pgTable("aprovacao_proposta", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  propostaId: integer("propostaId").notNull(),
  nivel: text("nivel").notNull(),
  status: text("status").notNull(),
  aprovadoPor: text("aprovadoPor"),
  observacao: text("observacao"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
})

export const contrato = pgTable("contrato", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  propostaId: integer("propostaId").notNull(),
  clienteId: integer("clienteId").notNull(),
  loteId: integer("loteId").notNull(),
  corretorId: integer("corretorId"),
  numero: text("numero").notNull(),
  dataContrato: timestamp("dataContrato").defaultNow().notNull(),
  valorTotal: numeric("valorTotal", { precision: 14, scale: 2 }).notNull(),
  status: text("status").default("GERADO").notNull(),
  observacoes: text("observacoes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  deletedAt: timestamp("deletedAt"),
})

export const comissao = pgTable("comissao", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  corretorId: integer("corretorId").notNull(),
  contratoId: integer("contratoId").notNull(),
  percentual: numeric("percentual", { precision: 5, scale: 2 })
    .default("0")
    .notNull(),
  valor: numeric("valor", { precision: 14, scale: 2 }).default("0").notNull(),
  status: text("status").default("PREVISTA").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
})

export const contaReceber = pgTable("conta_receber", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  clienteId: integer("clienteId").notNull(),
  contratoId: integer("contratoId"),
  parcela: integer("parcela").default(1).notNull(),
  vencimento: date("vencimento").notNull(),
  valor: numeric("valor", { precision: 14, scale: 2 }).notNull(),
  status: text("status").default("ABERTO").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
})

export const contaPagar = pgTable("conta_pagar", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId").notNull(),
  descricao: text("descricao").notNull(),
  favorecido: text("favorecido"),
  vencimento: date("vencimento").notNull(),
  valor: numeric("valor", { precision: 14, scale: 2 }).notNull(),
  status: text("status").default("ABERTO").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
})

export const logAuditoria = pgTable("log_auditoria", {
  id: serial("id").primaryKey(),
  empresaId: integer("empresaId"),
  userId: text("userId"),
  entidade: text("entidade").notNull(),
  entidadeId: text("entidadeId"),
  acao: text("acao").notNull(),
  dados: text("dados"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
})
