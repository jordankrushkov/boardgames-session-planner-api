import { app } from './app'
import { env } from './config/env'
import { pool } from './config/db'

const server = app.listen(env.PORT, () => {
  console.info(`Server running on port ${env.PORT} in ${env.NODE_ENV} mode`)
})

const shutdown = async (): Promise<void> => {
  console.info('Shutting down gracefully...')

  await new Promise<void>((resolve, reject) => {
    server.close((err) => {
      if (err) reject(err)
      else resolve()
    })
  })

  await pool.end()
  console.info('Database pool closed. Goodbye.')
  process.exit(0)
}

process.on('SIGTERM', () => {
  shutdown().catch((err: unknown) => {
    console.error('Error during shutdown:', err)
    process.exit(1)
  })
})

process.on('SIGINT', () => {
  shutdown().catch((err: unknown) => {
    console.error('Error during shutdown:', err)
    process.exit(1)
  })
})