import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { authRoutes } from './routes/auth.js'
import { clientRoutes } from './routes/clients.js'
import { workoutRoutes } from './routes/workouts.js'
import { exerciseRoutes } from './routes/exercises.js'

const app = Fastify({ logger: { level: 'info' } })

await app.register(cors, {
  origin: true,
  credentials: true,
})

await app.register(jwt, {
  secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-prod',
  sign: { expiresIn: process.env.JWT_EXPIRES_IN ?? '7d' },
})

app.decorate('authenticate', async function (request: any, reply: any) {
  try {
    await request.jwtVerify()
  } catch {
    reply.code(401).send({ error: 'Unauthorized' })
  }
})

await app.register(authRoutes, { prefix: '/auth' })
await app.register(clientRoutes, { prefix: '/clients' })
await app.register(workoutRoutes, { prefix: '/workouts' })
await app.register(exerciseRoutes, { prefix: '/exercises' })

app.get('/health', async () => ({ ok: true }))

const port = Number(process.env.PORT ?? 3002)
const host = process.env.HOST ?? '0.0.0.0'

try {
  await app.listen({ port, host })
  console.log(`CoachFlow API running on http://${host}:${port}`)
} catch (err) {
  app.log.error(err)
  process.exit(1)
}
