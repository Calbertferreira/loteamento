const fs = require("fs")
const { Client } = require("pg")

const file = process.argv[2]
if (!file) {
  console.error("Uso: node scripts/apply-sql.js <arquivo.sql>")
  process.exit(1)
}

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
  await client.query(fs.readFileSync(file, "utf8"))
  const leadSequence = await client.query("select last_value, is_called from lead_id_seq")
  console.log(`aplicado ${file}`)
  console.table(leadSequence.rows)
  await client.end()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
