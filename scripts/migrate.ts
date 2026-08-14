import 'dotenv/config'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import sql from '../src/db.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const migration = readFileSync(join(__dirname, '../migrations/001_init.sql'), 'utf8')

console.log('Running migration...')
await sql.unsafe(migration)
console.log('Migration complete.')
await sql.end()
