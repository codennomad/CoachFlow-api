import type { FastifyInstance } from 'fastify'
import bcrypt from 'bcrypt'
import { z } from 'zod'
import sql from '../db.js'

const setupSchema = z.object({
  trainerName: z.string().min(2).max(100),
  pin: z.string().min(4).max(20),
})

const loginSchema = z.object({
  pin: z.string().min(1),
})

export async function authRoutes(app: FastifyInstance) {
  // Check if first-time setup is needed
  app.get('/status', async () => {
    const [row] = await sql`SELECT id, trainer_name FROM auth_config LIMIT 1`
    if (!row) return { configured: false, trainerName: null }
    return { configured: true, trainerName: row.trainer_name }
  })

  // First-time setup: create trainer profile + PIN
  app.post('/setup', async (request, reply) => {
    const existing = await sql`SELECT id FROM auth_config LIMIT 1`
    if (existing.length > 0) {
      return reply.code(409).send({ error: 'Already configured' })
    }

    const body = setupSchema.safeParse(request.body)
    if (!body.success) {
      return reply.code(400).send({ error: body.error.flatten() })
    }

    const hash = await bcrypt.hash(body.data.pin, 12)
    await sql`
      INSERT INTO auth_config (trainer_name, password_hash)
      VALUES (${body.data.trainerName}, ${hash})
    `

    const token = app.jwt.sign({ sub: 'trainer' })
    return { token, trainerName: body.data.trainerName }
  })

  // Login with PIN
  app.post('/login', async (request, reply) => {
    const body = loginSchema.safeParse(request.body)
    if (!body.success) {
      return reply.code(400).send({ error: 'PIN is required' })
    }

    const [config] = await sql`SELECT password_hash, trainer_name FROM auth_config LIMIT 1`
    if (!config) {
      return reply.code(404).send({ error: 'Not configured' })
    }

    const valid = await bcrypt.compare(body.data.pin, config.password_hash)
    if (!valid) {
      return reply.code(401).send({ error: 'PIN incorreto' })
    }

    const token = app.jwt.sign({ sub: 'trainer' })
    return { token, trainerName: config.trainer_name }
  })

  // Change PIN (requires current PIN)
  app.post('/change-pin', { preHandler: [(app as any).authenticate] }, async (request, reply) => {
    const body = z.object({ currentPin: z.string(), newPin: z.string().min(4).max(20) }).safeParse(request.body)
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const [config] = await sql`SELECT id, password_hash FROM auth_config LIMIT 1`
    if (!config) return reply.code(404).send({ error: 'Not configured' })

    const valid = await bcrypt.compare(body.data.currentPin, config.password_hash)
    if (!valid) return reply.code(401).send({ error: 'PIN atual incorreto' })

    const newHash = await bcrypt.hash(body.data.newPin, 12)
    await sql`UPDATE auth_config SET password_hash = ${newHash} WHERE id = ${config.id}`
    return { ok: true }
  })
}
