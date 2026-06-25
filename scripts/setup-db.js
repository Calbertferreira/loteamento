const fs = require("fs")
const { Client } = require("pg")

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
  const env = loadEnv(".env")
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL nao encontrada no .env")
  }

  const client = new Client({ connectionString: env.DATABASE_URL })
  await client.connect()

  for (const file of [
    "database/schema.sql",
    "database/patch-existing.sql",
    "database/seed.sql",
    "database/fix-sequences.sql",
  ]) {
    await client.query(fs.readFileSync(file, "utf8"))
    console.log(`aplicado ${file}`)
  }

  const users = await client.query(
    'select id, name, email, role from "user" order by "createdAt" desc limit 10',
  )
  console.table(users.rows)

  await client.end()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
