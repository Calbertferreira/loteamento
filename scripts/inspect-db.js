const fs = require("fs")
const { Client } = require("pg")

const env = Object.fromEntries(
  fs
    .readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=")
      return [line.slice(0, index), line.slice(index + 1)]
    }),
)

async function main() {
  const client = new Client({ connectionString: env.DATABASE_URL })
  await client.connect()
  const result = await client.query(`
    select table_name, column_name, data_type
    from information_schema.columns
    where table_schema = 'public'
      and table_name in (
        'empresa',
        'loteamento',
        'quadra',
        'lote',
        'cliente',
        'corretor',
        'lead',
        'proposta',
        'contrato'
      )
    order by table_name, ordinal_position
  `)
  console.table(result.rows)
  await client.end()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
