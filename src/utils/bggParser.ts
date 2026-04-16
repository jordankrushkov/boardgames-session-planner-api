import { XMLParser } from 'fast-xml-parser'
import type { BggApiResponse, BggGame, BggRawItem, BggRawRank } from '../models/types'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => ['item', 'name', 'link', 'rank'].includes(name),
})
const ensureArray = <T>(value: T | T[] | undefined): T[] => {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

const parseNumber = (value: string | undefined): number | null => {
  if (!value || value === 'N/A') return null
  const parsed = parseFloat(value)
  return isNaN(parsed) ? null : parsed
}

const getLinks = (
  item: BggRawItem,
  type: string
): string[] => {
  return ensureArray(item.link)
    .filter((l) => l['@_type'] === type)
    .map((l) => l['@_value'])
}

const getSuggestedPlayers = (item: BggRawItem): number | null => {
  const poll = ensureArray(item.link)
    .filter((l) => l['@_type'] === 'boardgamemechanic')
  
  // BGG's suggested player count comes from poll data
  // We fall back to maxplayers as a reasonable approximation
  const max = parseNumber(item.maxplayers?.['@_value'])
  const min = parseNumber(item.minplayers?.['@_value'])
  if (max === null || min === null) return null
  return Math.ceil((min + max) / 2)
}

const getBggRank = (item: BggRawItem): number | null => {
  const ranks = item.statistics?.ratings?.ranks?.rank
  if (!ranks) return null

  const mainRank = ensureArray<BggRawRank>(ranks)
    .find((r) => r['@_name'] === 'boardgame')

  return parseNumber(mainRank?.['@_value'])
}

export const parseGamesXml = (xml: string): BggGame[] => {
  const result = parser.parse(xml) as BggApiResponse

  if (!result.items?.item) {
    return []
  }

  return ensureArray(result.items.item)
    .filter((item) => item['@_type'] === 'boardgame' || item['@_type'] === 'boardgameexpansion')
    .map((item): BggGame => {
  const names = ensureArray(item.name)
  const primaryName = names.find((n) => n['@_type'] === 'primary')

  if (!primaryName) throw new Error(`Game ${item['@_id']} has no primary name`)

  const alternateNames = names
    .filter((n) => n['@_type'] === 'alternate')
    .map((n) => n['@_value'])

      return {
        bggId: parseInt(item['@_id'], 10),
        name: primaryName['@_value'],
        alternateNames,
        isExpansion: item['@_type'] === 'boardgameexpansion',
        year: parseNumber(item.yearpublished?.['@_value']),
        description: item.description
          ? item.description
              .replace(/&#10;/g, '\n')
              .replace(/&amp;/g, '&')
              .replace(/&ndash;/g, '–')
              .replace(/&mdash;/g, '—')
              .replace(/&quot;/g, '"')
              .trim()
          : '',
        minPlayers: parseNumber(item.minplayers?.['@_value']),
        maxPlayers: parseNumber(item.maxplayers?.['@_value']),
        minPlaytime: parseNumber(item.minplaytime?.['@_value']),
        maxPlaytime: parseNumber(item.maxplaytime?.['@_value']),
        suggestedPlayers: getSuggestedPlayers(item),
        bggRating: parseNumber(item.statistics?.ratings?.average?.['@_value']),
        bggRank: getBggRank(item),
        complexity: parseNumber(item.statistics?.ratings?.averageweight?.['@_value']),
        usersRated: parseNumber(item.statistics?.ratings?.usersrated?.['@_value']),
        imageUrl: item.image?.trim() ?? null,
        thumbnailUrl: item.thumbnail?.trim() ?? null,
        categories: getLinks(item, 'boardgamecategory'),
        mechanics: getLinks(item, 'boardgamemechanic'),
        designers: getLinks(item, 'boardgamedesigner'),
        artists: getLinks(item, 'boardgameartist'),
        publishers: getLinks(item, 'boardgamepublisher'),
      }
    })
}