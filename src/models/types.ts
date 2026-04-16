export interface BggGame {
  bggId: number
  name: string
  alternateNames: string[]
  year: number | null
  description: string
  minPlayers: number | null
  maxPlayers: number | null
  minPlaytime: number | null
  maxPlaytime: number | null
  suggestedPlayers: number | null
  bggRating: number | null
  bggRank: number | null
  complexity: number | null
  usersRated: number | null
  isExpansion: boolean
  imageUrl: string | null
  thumbnailUrl: string | null
  categories: string[]
  mechanics: string[]
  designers: string[]
  artists: string[]
  publishers: string[]
}

export interface BggApiResponse {
  items: {
    item: BggRawItem | BggRawItem[]
  }
}

export interface BggRawItem {
  '@_id': string
  '@_type': string
  name: BggRawName | BggRawName[]
  yearpublished?: { '@_value': string }
  description: string
  minplayers?: { '@_value': string }
  maxplayers?: { '@_value': string }
  minplaytime?: { '@_value': string }
  maxplaytime?: { '@_value': string }
  image?: string
  thumbnail?: string
  link: BggRawLink | BggRawLink[]
  statistics?: {
    ratings: {
      average: { '@_value': string }
      usersrated: { '@_value': string }
      averageweight: { '@_value': string }
      ranks: {
        rank: BggRawRank | BggRawRank[]
      }
    }
  }
}

export interface BggRawName {
  '@_type': string
  '@_value': string
}

export interface BggRawLink {
  '@_type': string
  '@_value': string
}

export interface BggRawRank {
  '@_type': string
  '@_name': string
  '@_value': string
}