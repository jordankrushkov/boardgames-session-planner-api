import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { errorHandler } from './middleware/errorHandler'
import { env } from './config/env'

export const app = express()

app.use(helmet())
app.use(cors({
  origin: env.NODE_ENV === 'production'
    ? 'https://your-frontend.vercel.app'
    : 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({ 
    status: 'ok',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString()
  })
})

app.use(errorHandler)

export default app