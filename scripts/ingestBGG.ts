import { fetchBggBatch, delay } from '../src/utils/bggFetcher'
import { parseGamesXml } from '../src/utils/bggParser'
import { upsertGames } from '../src/services/gamesService'
import { pool } from '../src/config/db'
import dotenv from 'dotenv'

dotenv.config()

// BGG top games IDs — start with top 100 to verify the pipeline
// expand to 1000-3000 once confirmed working
const TOP_GAME_IDS = [
  174430, 161936, 224517, 167791, 233078, 316554, 342942, 291457,
  187645, 220308, 162886, 284083, 183394, 266192, 359871, 12333,
  28720, 193738, 115746, 120677, 169786, 84876, 68448, 31260,
  72125, 127023, 251247, 170042, 155426, 396790, 221107, 237182,
  311031, 237179, 366013, 261393, 164928, 350184, 295947, 329011,
  209010, 271320, 226320, 269385, 246784, 232405, 182028, 295770,
  240980, 223953, 205637, 217372, 258779, 263918, 191189, 281549,
  262543, 199478, 289011, 234487, 276025, 276182, 256226, 254640,
  148228, 193949, 192291, 230802, 157354, 176494, 124361, 161533,
  332772, 285967, 312484, 193480, 197405, 298383, 351538, 317311,
  255984, 224037, 286096, 300322, 173346, 173312, 39684, 2651,
  37111, 822, 9209, 3076, 171623, 35677, 54,  30549,
  163412, 148949, 195421, 210308,
]

const run = async (): Promise<void> => {
  console.info(`Starting BGG ingestion for ${TOP_GAME_IDS.length} games`)
  console.info('Fetching in batches of 20 with 5s delay between batches\n')

  let successCount = 0
  let errorCount = 0

  try {
    const xmlBatches = await fetchBggBatch(TOP_GAME_IDS, 20)

    for (const [index, xml] of xmlBatches.entries()) {
      try {
        const games = parseGamesXml(xml)
        console.info(`Batch ${index + 1}: parsed ${games.length} games`)

        await upsertGames(games)
        successCount += games.length
        console.info(`Batch ${index + 1}: written to database ✓\n`)
      } catch (err) {
        errorCount++
        console.error(`Batch ${index + 1} failed:`, err)
      }
    }
  } finally {
    await pool.end()
  }

  console.info('─'.repeat(40))
  console.info(`Ingestion complete`)
  console.info(`  Successful: ${successCount} games`)
  console.info(`  Errors:     ${errorCount} batches`)
}

run().catch((err: unknown) => {
  console.error('Fatal ingestion error:', err)
  process.exit(1)
})