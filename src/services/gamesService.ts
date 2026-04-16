import { query } from '../config/db'
import type { BggGame } from '../models/types'

export const upsertGame = async (game: BggGame): Promise<void> => {
  await query(
    `INSERT INTO games (
      bgg_id, name, alternate_names, year, description,
      min_players, max_players, min_playtime, max_playtime,
      suggested_players, bgg_rating, bgg_rank,
      complexity, users_rated, is_expansion,
      image_url, thumbnail_url,
      categories, mechanics, designers, artists, publishers,
      updated_at
    ) VALUES (
      $1, $2, $3, $4, $5,
      $6, $7, $8, $9,
      $10, $11, $12,
      $13, $14, $15,
      $16, $17,
      $18, $19, $20, $21, $22,
      NOW()
    )
    ON CONFLICT (bgg_id) DO UPDATE SET
      name              = EXCLUDED.name,
      alternate_names   = EXCLUDED.alternate_names,
      year              = EXCLUDED.year,
      description       = EXCLUDED.description,
      min_players       = EXCLUDED.min_players,
      max_players       = EXCLUDED.max_players,
      min_playtime      = EXCLUDED.min_playtime,
      max_playtime      = EXCLUDED.max_playtime,
      suggested_players = EXCLUDED.suggested_players,
      bgg_rating        = EXCLUDED.bgg_rating,
      bgg_rank          = EXCLUDED.bgg_rank,
      complexity        = EXCLUDED.complexity,
      users_rated       = EXCLUDED.users_rated,
      is_expansion      = EXCLUDED.is_expansion,
      image_url         = EXCLUDED.image_url,
      thumbnail_url     = EXCLUDED.thumbnail_url,
      categories        = EXCLUDED.categories,
      mechanics         = EXCLUDED.mechanics,
      designers         = EXCLUDED.designers,
      artists           = EXCLUDED.artists,
      publishers        = EXCLUDED.publishers,
      updated_at        = NOW()`,
    [
      game.bggId, game.name, game.alternateNames, game.year, game.description,
      game.minPlayers, game.maxPlayers, game.minPlaytime, game.maxPlaytime,
      game.suggestedPlayers, game.bggRating, game.bggRank,
      game.complexity, game.usersRated, game.isExpansion,
      game.imageUrl, game.thumbnailUrl,
      game.categories, game.mechanics, game.designers, game.artists, game.publishers,
    ]
  )
}

export const upsertGames = async (games: BggGame[]): Promise<void> => {
  for (const game of games) {
    await upsertGame(game)
  }
}