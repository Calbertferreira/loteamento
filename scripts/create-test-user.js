const fs = require("fs")
const { Client } = require("pg")

const email = "admin@terragestao.local"
const password = "Admin123456"
const name = "Admin Teste"

function loadEnv(path) {
  return Object.fromEntries(
    fs
      .readFileSync(path, "utf8")
      .split(/\r?\n/)
      .filter((line) => line.trim() && !line.trim().startsWith("#"))
      .map((line) => {
        const index = line.indexOf("=")
        return [line.slice(0, index), line.slice(index + 1)]
      }),
  )
}

async function main() {
  const response = await fetch("http://localhost:3000/api/auth/sign-up/email", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify({ email, password, name }),
  })

  const body = await response.json().catch(() => ({}))
  if (!response.ok && !String(body?.message ?? body?.error ?? "").toLowerCase().includes("already")) {
    throw new Error(`Falha ao criar usuario: ${response.status} ${JSON.stringify(body)}`)
  }

  const env = loadEnv(".env")
  const client = new Client({ connectionString: env.DATABASE_URL })
  await client.connect()

  const user = await client.query('select id, name, email from "user" where email = $1 limit 1', [email])
  if (user.rows.length === 0) {
    throw new Error("Usuario criado nao encontrado no banco")
  }

  await client.query(
    `
      insert into usuario_empresa ("userId", "empresaId", papel)
      values ($1, 1, 'ADMIN_EMPRESA')
      on conflict ("userId", "empresaId") do update set papel = excluded.papel
    `,
    [user.rows[0].id],
  )

  const accounts = await client.query('select "providerId" from account where "userId" = $1', [user.rows[0].id])
  await client.end()

  console.log("Usuario de teste pronto:")
  console.table([{ email, password, empresaId: 1, contasAuth: accounts.rows.length }])
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
