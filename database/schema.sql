create table if not exists "user" (
  id text primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  role text not null default 'CORRETOR',
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists session (
  id text primary key,
  "expiresAt" timestamp not null,
  token text not null unique,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references "user"(id) on delete cascade
);

create table if not exists account (
  id text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp,
  "refreshTokenExpiresAt" timestamp,
  scope text,
  password text,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists verification (
  id text primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamp not null,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists empresa (
  id serial primary key,
  "razaoSocial" text not null,
  "nomeFantasia" text,
  cnpj text,
  "inscricaoEstadual" text,
  email text,
  telefone text,
  endereco text,
  cidade text,
  estado text,
  responsavel text,
  banco text,
  agencia text,
  conta text,
  "chavePix" text,
  status text not null default 'ATIVA',
  ativo boolean not null default true,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists usuario_empresa (
  id serial primary key,
  "userId" text not null references "user"(id) on delete cascade,
  "empresaId" integer not null references empresa(id) on delete cascade,
  papel text not null default 'CORRETOR',
  "createdAt" timestamp not null default now(),
  unique ("userId", "empresaId")
);

create table if not exists loteamento (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  nome text not null,
  descricao text,
  endereco text,
  cidade text,
  estado text,
  "areaTotal" numeric(12,2),
  status text not null default 'ATIVO',
  ativo boolean not null default true,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists quadra (
  id serial primary key,
  "loteamentoId" integer not null references loteamento(id) on delete cascade,
  "empresaId" integer not null references empresa(id) on delete cascade,
  codigo text,
  nome text not null,
  descricao text,
  ativo boolean not null default true,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists lote (
  id serial primary key,
  "quadraId" integer not null references quadra(id) on delete restrict,
  "loteamentoId" integer not null references loteamento(id) on delete restrict,
  "empresaId" integer not null references empresa(id) on delete cascade,
  numero text not null,
  area numeric(12,2),
  preco numeric(14,2) not null default 0,
  status text not null default 'DISPONIVEL',
  observacoes text,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists lote_status_historico (
  id serial primary key,
  "loteId" integer not null references lote(id) on delete cascade,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "statusAnterior" text,
  "statusNovo" text not null,
  "userId" text not null references "user"(id),
  observacao text,
  "createdAt" timestamp not null default now()
);

create table if not exists cliente (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  nome text not null,
  "tipoPessoa" text not null default 'FISICA',
  "cpfCnpj" text,
  "dataNascimento" date,
  "estadoCivil" text,
  email text,
  telefone text,
  endereco text,
  cidade text,
  estado text,
  profissao text,
  renda numeric(14,2),
  observacoes text,
  ativo boolean not null default true,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists corretor (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "userId" text references "user"(id),
  nome text not null,
  cpf text,
  creci text,
  email text,
  telefone text,
  "comissaoPercentual" numeric(5,2) not null default 0,
  ativo boolean not null default true,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists lead (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  nome text not null,
  telefone text,
  email text,
  origem text not null default 'OUTROS',
  etapa text not null default 'LEAD_RECEBIDO',
  "responsavelId" integer references corretor(id),
  "proximoContato" timestamp,
  observacoes text,
  ativo boolean not null default true,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists atendimento_lead (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "leadId" integer not null references lead(id) on delete cascade,
  "userId" text not null references "user"(id),
  descricao text not null,
  "proximoContato" timestamp,
  "createdAt" timestamp not null default now()
);

create table if not exists reserva_lote (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "loteId" integer not null references lote(id) on delete restrict,
  "corretorId" integer not null references corretor(id),
  "clienteId" integer not null references cliente(id),
  "dataReserva" timestamp not null default now(),
  "dataExpiracao" timestamp not null,
  status text not null default 'ATIVA',
  observacoes text,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists proposta (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "loteId" integer not null references lote(id) on delete restrict,
  "clienteId" integer not null references cliente(id),
  "corretorId" integer references corretor(id),
  "valorLote" numeric(14,2) not null default 0,
  "valorProposto" numeric(14,2) not null,
  "valorEntrada" numeric(14,2) not null default 0,
  "numParcelas" integer not null default 0,
  "valorParcela" numeric(14,2) not null default 0,
  "descontoPercentual" numeric(5,2) not null default 0,
  "condicoesPagamento" text,
  status text not null default 'EM_ELABORACAO',
  observacoes text,
  "criadoPor" text not null references "user"(id),
  "aprovadoPor" text references "user"(id),
  "motivoRecusa" text,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists proposta_historico (
  id serial primary key,
  "propostaId" integer not null references proposta(id) on delete cascade,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "statusAnterior" text,
  "statusNovo" text not null,
  "userId" text not null references "user"(id),
  observacao text,
  "createdAt" timestamp not null default now()
);

create table if not exists aprovacao_proposta (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "propostaId" integer not null references proposta(id) on delete cascade,
  nivel text not null,
  status text not null,
  "aprovadoPor" text references "user"(id),
  observacao text,
  "createdAt" timestamp not null default now()
);

create table if not exists contrato (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "propostaId" integer not null references proposta(id),
  "clienteId" integer not null references cliente(id),
  "loteId" integer not null references lote(id),
  "corretorId" integer references corretor(id),
  numero text not null,
  "dataContrato" timestamp not null default now(),
  "valorTotal" numeric(14,2) not null,
  status text not null default 'GERADO',
  observacoes text,
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now(),
  "deletedAt" timestamp
);

create table if not exists comissao (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "corretorId" integer not null references corretor(id),
  "contratoId" integer not null references contrato(id),
  percentual numeric(5,2) not null default 0,
  valor numeric(14,2) not null default 0,
  status text not null default 'PREVISTA',
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists conta_receber (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  "clienteId" integer not null references cliente(id),
  "contratoId" integer references contrato(id),
  parcela integer not null default 1,
  vencimento date not null,
  valor numeric(14,2) not null,
  status text not null default 'ABERTO',
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists conta_pagar (
  id serial primary key,
  "empresaId" integer not null references empresa(id) on delete cascade,
  descricao text not null,
  favorecido text,
  vencimento date not null,
  valor numeric(14,2) not null,
  status text not null default 'ABERTO',
  "createdAt" timestamp not null default now(),
  "updatedAt" timestamp not null default now()
);

create table if not exists log_auditoria (
  id serial primary key,
  "empresaId" integer references empresa(id),
  "userId" text references "user"(id),
  entidade text not null,
  "entidadeId" text,
  acao text not null,
  dados text,
  "createdAt" timestamp not null default now()
);

create index if not exists idx_lote_empresa_status on lote ("empresaId", status);
create index if not exists idx_proposta_empresa_status on proposta ("empresaId", status);
create index if not exists idx_reserva_empresa_status on reserva_lote ("empresaId", status);
create index if not exists idx_financeiro_receber_status on conta_receber ("empresaId", status);
