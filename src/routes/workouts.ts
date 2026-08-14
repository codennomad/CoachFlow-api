import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import sql from '../db.js'

const auth = (app: FastifyInstance) => [(app as any).authenticate]

const exerciseSchema = z.object({
  exerciseName: z.string().min(1).max(200),
  sets: z.number().int().min(1).max(99),
  reps: z.string().min(1).max(50),
  notes: z.string().max(300).optional().nullable(),
  exerciseOrder: z.number().int().min(0).optional(),
})

const daySchema = z.object({
  dayLabel: z.string().min(1).max(50),
  focusArea: z.string().max(100).optional().nullable(),
  dayOrder: z.number().int().min(0).optional(),
  exercises: z.array(exerciseSchema).optional(),
})

const planSchema = z.object({
  clientId: z.string().uuid(),
  name: z.string().min(1).max(150),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  days: z.array(daySchema).optional(),
})

export async function workoutRoutes(app: FastifyInstance) {
  // Get full plan with days + exercises
  app.get('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const [plan] = await sql`
      SELECT id, client_id, name, start_date, end_date, created_at, updated_at
      FROM workout_plans WHERE id = ${id}
    `
    if (!plan) return reply.code(404).send({ error: 'Plan not found' })

    const days = await sql`
      SELECT id, day_label, focus_area, day_order
      FROM workout_days WHERE plan_id = ${id}
      ORDER BY day_order ASC
    `

    const dayIds = days.map((d) => d.id)
    const exercises =
      dayIds.length > 0
        ? await sql`
            SELECT id, day_id, exercise_name, sets, reps, notes, exercise_order
            FROM workout_exercises
            WHERE day_id = ANY(${dayIds}::uuid[])
            ORDER BY exercise_order ASC
          `
        : []

    const enrichedDays = days.map((d) => ({
      ...camelCase(d),
      exercises: exercises.filter((e) => e.day_id === d.id).map(camelCase),
    }))

    return { ...camelCase(plan), days: enrichedDays }
  })

  // Create a new plan (with optional days + exercises)
  app.post('/', { preHandler: auth(app) }, async (request, reply) => {
    const body = planSchema.safeParse(request.body)
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const d = body.data
    const [plan] = await sql`
      INSERT INTO workout_plans (client_id, name, start_date, end_date)
      VALUES (${d.clientId}, ${d.name}, ${d.startDate ?? null}, ${d.endDate ?? null})
      RETURNING *
    `

    if (d.days && d.days.length > 0) {
      for (let i = 0; i < d.days.length; i++) {
        const day = d.days[i]
        const [dayRow] = await sql`
          INSERT INTO workout_days (plan_id, day_label, focus_area, day_order)
          VALUES (${plan.id}, ${day.dayLabel}, ${day.focusArea ?? null}, ${day.dayOrder ?? i})
          RETURNING id
        `
        if (day.exercises && day.exercises.length > 0) {
          for (let j = 0; j < day.exercises.length; j++) {
            const ex = day.exercises[j]
            await sql`
              INSERT INTO workout_exercises (day_id, exercise_name, sets, reps, notes, exercise_order)
              VALUES (${dayRow.id}, ${ex.exerciseName}, ${ex.sets}, ${ex.reps}, ${ex.notes ?? null}, ${ex.exerciseOrder ?? j})
            `
          }
        }
      }
    }

    reply.code(201)
    return camelCase(plan)
  })

  // Full replace of plan days (used by the builder on save)
  app.put('/:id/days', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = z.object({ days: z.array(daySchema) }).safeParse(request.body)
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const [plan] = await sql`SELECT id FROM workout_plans WHERE id = ${id}`
    if (!plan) return reply.code(404).send({ error: 'Plan not found' })

    // Replace all days (cascade deletes exercises)
    await sql`DELETE FROM workout_days WHERE plan_id = ${id}`

    for (let i = 0; i < body.data.days.length; i++) {
      const day = body.data.days[i]
      const [dayRow] = await sql`
        INSERT INTO workout_days (plan_id, day_label, focus_area, day_order)
        VALUES (${id}, ${day.dayLabel}, ${day.focusArea ?? null}, ${day.dayOrder ?? i})
        RETURNING id
      `
      if (day.exercises && day.exercises.length > 0) {
        for (let j = 0; j < day.exercises.length; j++) {
          const ex = day.exercises[j]
          await sql`
            INSERT INTO workout_exercises (day_id, exercise_name, sets, reps, notes, exercise_order)
            VALUES (${dayRow.id}, ${ex.exerciseName}, ${ex.sets}, ${ex.reps}, ${ex.notes ?? null}, ${ex.exerciseOrder ?? j})
          `
        }
      }
    }

    return { ok: true }
  })

  // Update plan metadata (name, dates)
  app.patch('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = planSchema.omit({ clientId: true, days: true }).partial().safeParse(request.body)
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() })

    const d = body.data
    const [row] = await sql`
      UPDATE workout_plans SET
        name       = COALESCE(${d.name ?? null}, name),
        start_date = COALESCE(${d.startDate ?? null}, start_date),
        end_date   = COALESCE(${d.endDate ?? null}, end_date)
      WHERE id = ${id}
      RETURNING *
    `
    if (!row) return reply.code(404).send({ error: 'Plan not found' })
    return camelCase(row)
  })

  // Delete plan
  app.delete('/:id', { preHandler: auth(app) }, async (request, reply) => {
    const result = await sql`DELETE FROM workout_plans WHERE id = ${(request.params as any).id} RETURNING id`
    if (result.length === 0) return reply.code(404).send({ error: 'Plan not found' })
    reply.code(204).send()
  })
}

function camelCase(row: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v])
  )
}
