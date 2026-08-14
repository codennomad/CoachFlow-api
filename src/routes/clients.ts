import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import sql from '../db.js'

const auth = (app: FastifyInstance) => [(app as any).authenticate]

const clientSchema = z.object({
  name: z.string().min(1).max(150),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().email().max(150).optional().nullable(),
  goal: z.string().max(300).optional().nullable(),
  birthDate: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  photoBase64: z.string().optional().nullable(),
})

export async function clientRoutes(app: FastifyInstance) {
  // List all clients
  app.get('/', { preHandler: auth(app) }, async () => {
    const rows = await sql`
      SELECT id, name, phone, email, goal, birth_date, start_date, notes, photo_base64, created_at, updated_at
      FROM clients
      ORDER BY name ASC
    `
    return rows.map(camelCase)
  })

  // Get single client with their plans
  app.get('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const [client] = await sql`
      SELECT id, name, phone, email, goal, birth_date, start_date, notes, photo_base64, created_at, updated_at
      FROM clients WHERE id = ${id}
    `
    if (!client) return reply.code(404).send({ error: 'Client not found' })

    const plans = await sql`
      SELECT id, name, start_date, end_date, created_at, updated_at
      FROM workout_plans WHERE client_id = ${id}
      ORDER BY created_at DESC
    `
    return { ...camelCase(client), plans: plans.map(camelCase) }
  })

  // Create client
  app.post('/', { preHandler: auth(app) }, async (request, reply) => {
    const body = clientSchema.safeParse(request.body)
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const d = body.data
    const [row] = await sql`
      INSERT INTO clients (name, phone, email, goal, birth_date, start_date, notes, photo_base64)
      VALUES (
        ${d.name},
        ${d.phone ?? null},
        ${d.email ?? null},
        ${d.goal ?? null},
        ${d.birthDate ?? null},
        ${d.startDate ?? new Date().toISOString().slice(0, 10)},
        ${d.notes ?? null},
        ${d.photoBase64 ?? null}
      )
      RETURNING *
    `
    reply.code(201)
    return camelCase(row)
  })

  // Update client
  app.patch('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = clientSchema.partial().safeParse(request.body)
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const [existing] = await sql`SELECT id FROM clients WHERE id = ${id}`
    if (!existing) return reply.code(404).send({ error: 'Client not found' })

    const d = body.data
    const [row] = await sql`
      UPDATE clients SET
        name       = COALESCE(${d.name ?? null}, name),
        phone      = COALESCE(${d.phone ?? null}, phone),
        email      = COALESCE(${d.email ?? null}, email),
        goal       = COALESCE(${d.goal ?? null}, goal),
        birth_date = COALESCE(${d.birthDate ?? null}, birth_date),
        start_date = COALESCE(${d.startDate ?? null}, start_date),
        notes      = COALESCE(${d.notes ?? null}, notes),
        photo_base64 = COALESCE(${d.photoBase64 ?? null}, photo_base64)
      WHERE id = ${id}
      RETURNING *
    `
    return camelCase(row)
  })

  // Delete client (cascades to plans/days/exercises)
  app.delete('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const result = await sql`DELETE FROM clients WHERE id = ${id} RETURNING id`
    if (result.length === 0) return reply.code(404).send({ error: 'Client not found' })
    reply.code(204).send()
  })
}

function camelCase(row: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v])
  )
}
