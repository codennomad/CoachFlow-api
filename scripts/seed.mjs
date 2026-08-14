/**
 * seed.mjs — plain ESM, runs on the server with `node scripts/seed.mjs`
 * Idempotent: uses ON CONFLICT DO NOTHING so safe to re-run.
 */
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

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

const { default: postgres } = await import('postgres')
const sql = postgres(env.DATABASE_URL, { max: 1 })

const exercises = [
  // Quadríceps
  { name: 'Agachamento livre', muscleGroup: 'Quadríceps', equipment: 'Barra' },
  { name: 'Agachamento goblet', muscleGroup: 'Quadríceps', equipment: 'Haltere' },
  { name: 'Agachamento hack', muscleGroup: 'Quadríceps', equipment: 'Máquina' },
  { name: 'Agachamento búlgaro', muscleGroup: 'Quadríceps', equipment: 'Halteres' },
  { name: 'Leg press 45°', muscleGroup: 'Quadríceps', equipment: 'Máquina' },
  { name: 'Cadeira extensora', muscleGroup: 'Quadríceps', equipment: 'Máquina' },
  { name: 'Afundo (avanço)', muscleGroup: 'Quadríceps', equipment: 'Halteres' },
  { name: 'Agachamento sumô', muscleGroup: 'Quadríceps', equipment: 'Haltere' },
  { name: 'Sissy squat', muscleGroup: 'Quadríceps', equipment: 'Peso corporal' },
  // Glúteos
  { name: 'Elevação pélvica (hip thrust)', muscleGroup: 'Glúteos', equipment: 'Barra' },
  { name: 'Elevação pélvica com halteres', muscleGroup: 'Glúteos', equipment: 'Halteres' },
  { name: 'Glúteo na polia — extensão', muscleGroup: 'Glúteos', equipment: 'Cabo' },
  { name: 'Glúteo na polia extensão bi-set com abdução', muscleGroup: 'Glúteos', equipment: 'Cabo' },
  { name: 'Abdutora (corpo inclinado)', muscleGroup: 'Glúteos', equipment: 'Máquina' },
  { name: 'Abdutora sentada', muscleGroup: 'Glúteos', equipment: 'Máquina' },
  { name: 'Adutora (cadeira)', muscleGroup: 'Glúteos', equipment: 'Máquina' },
  { name: 'Passada com halteres', muscleGroup: 'Glúteos', equipment: 'Halteres' },
  { name: 'Step up', muscleGroup: 'Glúteos', equipment: 'Halteres' },
  // Posterior de coxa
  { name: 'Stiff com barra', muscleGroup: 'Posterior de coxa', equipment: 'Barra' },
  { name: 'Stiff romeno com halteres', muscleGroup: 'Posterior de coxa', equipment: 'Halteres' },
  { name: 'Cadeira flexora', muscleGroup: 'Posterior de coxa', equipment: 'Máquina' },
  { name: 'Mesa flexora', muscleGroup: 'Posterior de coxa', equipment: 'Máquina' },
  { name: 'Flexora em pé (unilateral)', muscleGroup: 'Posterior de coxa', equipment: 'Máquina' },
  { name: 'Leg curl no cabo', muscleGroup: 'Posterior de coxa', equipment: 'Cabo' },
  { name: 'Banco romano', muscleGroup: 'Posterior de coxa', equipment: 'Máquina' },
  // Panturrilha
  { name: 'Panturrilha em pé (máquina)', muscleGroup: 'Panturrilha', equipment: 'Máquina' },
  { name: 'Panturrilha sentado', muscleGroup: 'Panturrilha', equipment: 'Máquina' },
  { name: 'Panturrilha no leg press', muscleGroup: 'Panturrilha', equipment: 'Máquina' },
  { name: 'Panturrilha unilateral', muscleGroup: 'Panturrilha', equipment: 'Peso corporal' },
  // Costas
  { name: 'Puxador frente (pegada aberta)', muscleGroup: 'Costas', equipment: 'Cabo' },
  { name: 'Puxador frente (pegada fechada)', muscleGroup: 'Costas', equipment: 'Cabo' },
  { name: 'Puxador frente neutro', muscleGroup: 'Costas', equipment: 'Cabo' },
  { name: 'Remada curvada com barra', muscleGroup: 'Costas', equipment: 'Barra' },
  { name: 'Remada articulada (máquina)', muscleGroup: 'Costas', equipment: 'Máquina' },
  { name: 'Remada sentado no cabo', muscleGroup: 'Costas', equipment: 'Cabo' },
  { name: 'Remada unilateral com halteres', muscleGroup: 'Costas', equipment: 'Haltere' },
  { name: 'Pullover no cabo', muscleGroup: 'Costas', equipment: 'Cabo' },
  { name: 'Levantamento terra', muscleGroup: 'Costas', equipment: 'Barra' },
  { name: 'Barra fixa', muscleGroup: 'Costas', equipment: 'Barra fixa' },
  // Bíceps
  { name: 'Rosca direta com barra', muscleGroup: 'Bíceps', equipment: 'Barra' },
  { name: 'Rosca direta com halteres', muscleGroup: 'Bíceps', equipment: 'Halteres' },
  { name: 'Rosca martelo', muscleGroup: 'Bíceps', equipment: 'Halteres' },
  { name: 'Rosca concentrada', muscleGroup: 'Bíceps', equipment: 'Haltere' },
  { name: 'Rosca scott', muscleGroup: 'Bíceps', equipment: 'Barra/Máquina' },
  { name: 'Rosca na polia (cabo)', muscleGroup: 'Bíceps', equipment: 'Cabo' },
  { name: 'Rosca alternada', muscleGroup: 'Bíceps', equipment: 'Halteres' },
  // Peito
  { name: 'Supino reto com barra', muscleGroup: 'Peito', equipment: 'Barra' },
  { name: 'Supino reto com halteres', muscleGroup: 'Peito', equipment: 'Halteres' },
  { name: 'Supino inclinado com barra', muscleGroup: 'Peito', equipment: 'Barra' },
  { name: 'Supino inclinado com halteres', muscleGroup: 'Peito', equipment: 'Halteres' },
  { name: 'Crucifixo plano com halteres', muscleGroup: 'Peito', equipment: 'Halteres' },
  { name: 'Crucifixo inclinado com halteres', muscleGroup: 'Peito', equipment: 'Halteres' },
  { name: 'Crossover (polia alta)', muscleGroup: 'Peito', equipment: 'Cabo' },
  { name: 'Peck deck (voador)', muscleGroup: 'Peito', equipment: 'Máquina' },
  { name: 'Flexão de braço', muscleGroup: 'Peito', equipment: 'Peso corporal' },
  // Ombro
  { name: 'Desenvolvimento com halteres', muscleGroup: 'Ombro', equipment: 'Halteres' },
  { name: 'Desenvolvimento com barra', muscleGroup: 'Ombro', equipment: 'Barra' },
  { name: 'Desenvolvimento na máquina', muscleGroup: 'Ombro', equipment: 'Máquina' },
  { name: 'Elevação lateral com halteres', muscleGroup: 'Ombro', equipment: 'Halteres' },
  { name: 'Elevação lateral na polia', muscleGroup: 'Ombro', equipment: 'Cabo' },
  { name: 'Elevação frontal com halteres', muscleGroup: 'Ombro', equipment: 'Halteres' },
  { name: 'Elevação frontal na polia com barra', muscleGroup: 'Ombro', equipment: 'Cabo' },
  { name: 'Face pull', muscleGroup: 'Ombro', equipment: 'Cabo' },
  { name: 'Encolhimento (shrug)', muscleGroup: 'Ombro', equipment: 'Halteres/Barra' },
  { name: 'Supra com carga', muscleGroup: 'Ombro', equipment: 'Halteres' },
  // Tríceps
  { name: 'Tríceps na polia (barra)', muscleGroup: 'Tríceps', equipment: 'Cabo' },
  { name: 'Tríceps na polia (corda)', muscleGroup: 'Tríceps', equipment: 'Cabo' },
  { name: 'Tríceps testa polia', muscleGroup: 'Tríceps', equipment: 'Cabo' },
  { name: 'Tríceps testa com barra', muscleGroup: 'Tríceps', equipment: 'Barra' },
  { name: 'Tríceps francês com halteres', muscleGroup: 'Tríceps', equipment: 'Haltere' },
  { name: 'Mergulho (dips)', muscleGroup: 'Tríceps', equipment: 'Paralelas' },
  { name: 'Tríceps coice com halteres', muscleGroup: 'Tríceps', equipment: 'Halteres' },
  { name: 'Tríceps no banco', muscleGroup: 'Tríceps', equipment: 'Banco' },
  // Core
  { name: 'Prancha frontal', muscleGroup: 'Core', equipment: 'Peso corporal' },
  { name: 'Prancha lateral', muscleGroup: 'Core', equipment: 'Peso corporal' },
  { name: 'Crunch abdominal', muscleGroup: 'Core', equipment: 'Peso corporal' },
  { name: 'Crunch na polia', muscleGroup: 'Core', equipment: 'Cabo' },
  { name: 'Abs remador (elevação de joelhos)', muscleGroup: 'Core', equipment: 'Máquina/Paralelas' },
  { name: 'Oblíquo com cabo', muscleGroup: 'Core', equipment: 'Cabo' },
  { name: 'Hiperextensão', muscleGroup: 'Core', equipment: 'Máquina' },
  { name: 'Dead bug', muscleGroup: 'Core', equipment: 'Peso corporal' },
]

console.log(`Seeding ${exercises.length} exercises...`)
for (const ex of exercises) {
  await sql`
    INSERT INTO exercises (name, muscle_group, equipment, is_custom)
    VALUES (${ex.name}, ${ex.muscleGroup}, ${ex.equipment ?? null}, false)
    ON CONFLICT DO NOTHING
  `
}
console.log('Seed complete.')
await sql.end()
