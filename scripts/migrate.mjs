/**
 * migrate.mjs — plain ESM, runs on the server with `node scripts/migrate.mjs`
 * Reads .env from the project root, connects to PostgreSQL, executes 001_init.sql
 */
import { readFileSync } from 'fs'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

// ── parse .env ────────────────────────────────────────────────────────────────
function loadEnv(filePath) {
  const env = {}
  try {
    for (const line of readFileSync(filePath, 'utf8').split('\n')) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const eq = t.indexOf('=')
      if (eq === -1) continue
      env[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '')
    }
  } catch {}
  return env
}

const env = { ...loadEnv(join(__dirname, '../.env')), ...process.env }

if (!env.DATABASE_URL) {
  console.error('DATABASE_URL not set')
  process.exit(1)
}

// ── run migration ─────────────────────────────────────────────────────────────
const { default: postgres } = await import('postgres')
const sql = postgres(env.DATABASE_URL, { max: 1 })

const migration = readFileSync(join(__dirname, '../migrations/001_init.sql'), 'utf8')

console.log('Running migration...')
await sql.unsafe(migration)
console.log('Migration complete.')
await sql.end()
