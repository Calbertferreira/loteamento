alter table empresa add column if not exists responsavel text;
alter table empresa add column if not exists "inscricaoEstadual" text;
alter table empresa add column if not exists banco text;
alter table empresa add column if not exists agencia text;
alter table empresa add column if not exists conta text;
alter table empresa add column if not exists "chavePix" text;
alter table empresa add column if not exists cidade text;
alter table empresa add column if not exists estado text;
alter table empresa add column if not exists status text not null default 'ATIVA';
alter table empresa add column if not exists "deletedAt" timestamp;

alter table loteamento add column if not exists "areaTotal" numeric(12,2);
alter table loteamento add column if not exists status text not null default 'ATIVO';
alter table loteamento add column if not exists ativo boolean not null default true;
alter table loteamento add column if not exists "deletedAt" timestamp;

alter table quadra add column if not exists codigo text;
alter table quadra add column if not exists ativo boolean not null default true;
alter table quadra add column if not exists "deletedAt" timestamp;

alter table lote add column if not exists observacoes text;
alter table lote add column if not exists "deletedAt" timestamp;

alter table cliente add column if not exists cidade text;
alter table cliente add column if not exists estado text;
alter table cliente add column if not exists "dataNascimento" date;
alter table cliente add column if not exists "estadoCivil" text;
alter table cliente add column if not exists profissao text;
alter table cliente add column if not exists renda numeric(14,2);
alter table cliente add column if not exists observacoes text;
alter table cliente add column if not exists ativo boolean not null default true;
alter table cliente add column if not exists "deletedAt" timestamp;

alter table corretor add column if not exists "userId" text;
alter table corretor add column if not exists cpf text;
alter table corretor add column if not exists ativo boolean not null default true;
alter table corretor add column if not exists "deletedAt" timestamp;

alter table lead add column if not exists "responsavelId" integer;
alter table lead add column if not exists "proximoContato" timestamp;
alter table lead add column if not exists observacoes text;
alter table lead add column if not exists ativo boolean not null default true;
alter table lead add column if not exists "deletedAt" timestamp;

alter table proposta add column if not exists "condicoesPagamento" text;
alter table proposta add column if not exists "valorLote" numeric(14,2) not null default 0;
alter table proposta add column if not exists "valorParcela" numeric(14,2) not null default 0;
alter table proposta add column if not exists "descontoPercentual" numeric(5,2) not null default 0;
alter table proposta add column if not exists observacoes text;
alter table proposta add column if not exists "motivoRecusa" text;
alter table proposta add column if not exists "deletedAt" timestamp;

alter table contrato add column if not exists observacoes text;
alter table contrato add column if not exists "deletedAt" timestamp;
