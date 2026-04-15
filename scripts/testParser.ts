import dotenv from 'dotenv'
dotenv.config()

import { fetchBggXml } from '../src/utils/bggFetcher'
import { parseGamesXml } from '../src/utils/bggParser'

// Small set — just 3 well-known games to verify parsing
const TEST_IDS = [
  174430, // Gloomhaven
  266192, // Wingspan
  167791, // Terraforming Mars
]

const run = async (): Promise<void> => {
  console.info('Fetching from BGG API...\n')

  const xml = await fetchBggXml(TEST_IDS)
  console.info('Raw XML received — first 500 chars:')
  console.info(xml.slice(0, 500))
  console.info('\n' + '─'.repeat(60) + '\n')

  console.info('Parsing XML...\n')
  const games = parseGamesXml(xml)

  if (games.length === 0) {
    console.error('Parser returned 0 games — something is wrong')
    return
  }

  for (const game of games) {
    console.info(`
NAME:        ${game.name}
BGG ID:      ${game.bggId}
YEAR:        ${game.year ?? 'unknown'}
RATING:      ${game.bggRating ?? 'no rating'}
RANK:        ${game.bggRank ?? 'unranked'}
PLAYERS:     ${game.minPlayers}–${game.maxPlayers} (suggested: ${game.suggestedPlayers})
PLAYTIME:    ${game.minPlaytime}–${game.maxPlaytime} min
CATEGORIES:  ${game.categories.join(', ') || 'none'}
MECHANICS:   ${game.mechanics.slice(0, 3).join(', ')}${game.mechanics.length > 3 ? ` ... +${game.mechanics.length - 3} more` : ''}
DESIGNERS:   ${game.designers.join(', ') || 'none'}
IMAGE:       ${game.imageUrl ?? 'none'}
DESCRIPTION: ${game.description.slice(0, 120).replace(/\n/g, ' ')}...
    `)
    console.info('─'.repeat(60))
  }

  console.info(`\nTotal games parsed: ${games.length}`)
}

run().catch((err: unknown) => {
  console.error('Test failed:', err)
  process.exit(1)
})