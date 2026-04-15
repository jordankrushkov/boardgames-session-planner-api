import { readFileSync } from 'fs'
import { join } from 'path'
import { Pool } from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const run = async (): Promise<void> => {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  })

  try {
    // Create the migration tracking table if it doesn't exist yet
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ DEFAULT NOW()
      )
    `)

    // Find which migrations have already been applied
    const applied = await pool.query<{ filename: string }>(
      'SELECT filename FROM schema_migrations ORDER BY filename'
    )
    const appliedFiles = new Set(applied.rows.map((r) => r.filename))

    // Read migration files in order
    const migrationFiles = ['001_initial_schema.sql']

    for (const filename of migrationFiles) {
      if (appliedFiles.has(filename)) {
        console.info(`Skipping ${filename} — already applied`)
        continue
      }

      console.info(`Applying ${filename}...`)
      const sql = readFileSync(
        join(__dirname, '..', 'migrations', filename),
        'utf8'
      )

      // Run migration and record it in one transaction
      await pool.query('BEGIN')
      try {
        await pool.query(sql)
        await pool.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [filename]
        )
        await pool.query('COMMIT')
        console.info(`✓ ${filename} applied successfully`)
      } catch (err) {
        await pool.query('ROLLBACK')
        throw err
      }
    }

    console.info('\nAll migrations up to date.')
  } finally {
    await pool.end()
  }
}

run().catch((err: unknown) => {
  console.error('Migration failed:', err)
  process.exit(1)
})