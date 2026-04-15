import { query } from '../config/db'
import type { BggGame } from '../models/types'

export const upsertGame = async (game: BggGame): Promise<void> => {
  await query(
    `INSERT INTO games (
      bgg_id, name, year, description,
      min_players, max_players, min_playtime, max_playtime,
      suggested_players, bgg_rating, bgg_rank,
      image_url, thumbnail_url,
      categories, mechanics, designers,
      updated_at
    ) VALUES (
      $1, $2, $3, $4,
      $5, $6, $7, $8,
      $9, $10, $11,
      $12, $13,
      $14, $15, $16,
      NOW()
    )
    ON CONFLICT (bgg_id) DO UPDATE SET
      name            = EXCLUDED.name,
      year            = EXCLUDED.year,
      description     = EXCLUDED.description,
      min_players     = EXCLUDED.min_players,
      max_players     = EXCLUDED.max_players,
      min_playtime    = EXCLUDED.min_playtime,
      max_playtime    = EXCLUDED.max_playtime,
      suggested_players = EXCLUDED.suggested_players,
      bgg_rating      = EXCLUDED.bgg_rating,
      bgg_rank        = EXCLUDED.bgg_rank,
      image_url       = EXCLUDED.image_url,
      thumbnail_url   = EXCLUDED.thumbnail_url,
      categories      = EXCLUDED.categories,
      mechanics       = EXCLUDED.mechanics,
      designers       = EXCLUDED.designers,
      updated_at      = NOW()`,
    [
      game.bggId, game.name, game.year, game.description,
      game.minPlayers, game.maxPlayers, game.minPlaytime, game.maxPlaytime,
      game.suggestedPlayers, game.bggRating, game.bggRank,
      game.imageUrl, game.thumbnailUrl,
      game.categories, game.mechanics, game.designers,
    ]
  )
}

export const upsertGames = async (games: BggGame[]): Promise<void> => {
  for (const game of games) {
    await upsertGame(game)
  }
}