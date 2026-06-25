# Deploy na Vercel

## Variaveis de ambiente

Configure no painel da Vercel, em Project Settings > Environment Variables:

- `DATABASE_URL`: string de conexao PostgreSQL de producao.
- `BETTER_AUTH_URL`: URL publica do app, por exemplo `https://seu-projeto.vercel.app`.
- `BETTER_AUTH_SECRET`: chave secreta forte, com pelo menos 32 caracteres.

Nao use o PostgreSQL local no deploy. Use um banco hospedado, como Vercel Postgres/Neon/Supabase/Railway.

## Configuracao do projeto

A Vercel deve detectar:

- Framework: Next.js
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm run build`
- Output directory: automatico do Next.js

O arquivo `vercel.json` ja fixa esses comandos.

## Banco de dados

Antes do primeiro acesso em producao, aplique o schema no banco configurado em `DATABASE_URL`.

Opcoes:

1. Usar um cliente PostgreSQL:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/patch-existing.sql
```

2. Usar o script Node local apontando para o banco remoto:

```bash
pnpm db:setup
```

O comando `db:setup` tambem executa `seed.sql`. Para producao real, revise o seed antes, porque ele cria dados demonstrativos.

## Observacoes

- `.env` e `.env*.local` ficam fora do Git.
- Em preview deployments, ajuste `BETTER_AUTH_URL` para a URL do preview se for testar login fora da URL principal.
- Se usar dominio customizado, atualize `BETTER_AUTH_URL` para esse dominio.
