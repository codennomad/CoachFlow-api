import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import sql from '../db.js'

const auth = (app: FastifyInstance) => [(app as any).authenticate]

export async function exerciseRoutes(app: FastifyInstance) {
  // List exercises, optionally filtered by muscle group
  app.get('/', { preHandler: auth(app) }, async (request) => {
    const { muscleGroup } = request.query as { muscleGroup?: string }

    if (muscleGroup) {
      return sql`
        SELECT id, name, muscle_group, equipment, is_custom
        FROM exercises
        WHERE muscle_group = ${muscleGroup}
        ORDER BY is_custom ASC, name ASC
      `.then((rows) => rows.map(camelCase))
    }

    return sql`
      SELECT id, name, muscle_group, equipment, is_custom
      FROM exercises
      ORDER BY muscle_group ASC, is_custom ASC, name ASC
    `.then((rows) => rows.map(camelCase))
  })

  // Get distinct muscle groups
  app.get('/groups', { preHandler: auth(app) }, async () => {
    const rows = await sql`
      SELECT DISTINCT muscle_group FROM exercises ORDER BY muscle_group ASC
    `
    return rows.map((r) => r.muscle_group)
  })

  // Create custom exercise
  app.post('/', { preHandler: auth(app) }, async (request, reply) => {
    const body = z
      .object({
        name: z.string().min(1).max(200),
        muscleGroup: z.string().min(1).max(100),
        equipment: z.string().max(100).optional().nullable(),
      })
      .safeParse(request.body)

    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const [row] = await sql`
      INSERT INTO exercises (name, muscle_group, equipment, is_custom)
      VALUES (${body.data.name}, ${body.data.muscleGroup}, ${body.data.equipment ?? null}, true)
      RETURNING *
    `
    reply.code(201)
    return camelCase(row)
  })

  // Update exercise (name, group, equipment)
  app.patch('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = z
      .object({
        name: z.string().min(1).max(200).optional(),
        muscleGroup: z.string().min(1).max(100).optional(),
        equipment: z.string().max(100).nullable().optional(),
      })
      .safeParse(request.body)

    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const d = body.data
    const [row] = await sql`
      UPDATE exercises SET
        name         = COALESCE(${d.name ?? null}, name),
        muscle_group = COALESCE(${d.muscleGroup ?? null}, muscle_group),
        equipment    = CASE WHEN ${d.equipment !== undefined} THEN ${d.equipment ?? null} ELSE equipment END
      WHERE id = ${id}
      RETURNING *
    `
    if (!row) return reply.code(404).send({ error: 'Exercise not found' })
    return camelCase(row)
  })

  // Delete custom exercise only
  app.delete('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const result = await sql`
      DELETE FROM exercises WHERE id = ${id} AND is_custom = true RETURNING id
    `
    if (result.length === 0) return reply.code(404).send({ error: 'Exercise not found or not deletable' })
    reply.code(204).send()
  })
}

function camelCase(row: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v])
  )
}
