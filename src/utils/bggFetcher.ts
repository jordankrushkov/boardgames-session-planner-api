import { env } from '../config/env';


const BGG_API_BASE = 'https://boardgamegeek.com/xmlapi2'
const RATE_LIMIT_DELAY_MS = 5000
const RETRY_DELAY_MS = 5000
const MAX_RETRIES = 3

export const fetchBggXml = async (
  ids: number[],
  retries = 0
): Promise<string> => {
  if (ids.length > 20) {
    throw new Error('BGG API accepts a maximum of 20 IDs per request')
  }

  const url = `${BGG_API_BASE}/thing?id=${ids.join(',')}&stats=1`
  const headers: Record<string, string> = {
    'Accept': 'application/xml',
  }
  if (env.BGG_API_TOKEN) {
    headers['Authorization'] = `Bearer ${env.BGG_API_TOKEN}`
  }

  const response = await fetch(url, {headers})

  // BGG returns 202 when the request is queued — wait and retry
  if (response.status === 202) {
    if (retries >= MAX_RETRIES) {
      throw new Error(`BGG returned 202 after ${MAX_RETRIES} retries for ids: ${ids.join(',')}`)
    }
    console.info(`BGG returned 202, retrying in ${RETRY_DELAY_MS}ms... (attempt ${retries + 1})`)
    await delay(RETRY_DELAY_MS)
    return fetchBggXml(ids, retries + 1)
  }

  if (response.status === 429) {
    if (retries >= MAX_RETRIES) {
      throw new Error('BGG rate limit exceeded after max retries')
    }
    console.warn(`BGG rate limit hit, retrying in ${RETRY_DELAY_MS * 2}ms...`)
    await delay(RETRY_DELAY_MS * 2)
    return fetchBggXml(ids, retries + 1)
  }

  if (!response.ok) {
    throw new Error(`BGG API error: ${response.status} ${response.statusText}`)
  }

  return response.text()
}

export const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

export const fetchBggBatch = async (
  allIds: number[],
  batchSize = 20
): Promise<string[]> => {
  const results: string[] = []

  for (let i = 0; i < allIds.length; i += batchSize) {
    const batch = allIds.slice(i, i + batchSize)
    const batchNumber = Math.floor(i / batchSize) + 1
    const totalBatches = Math.ceil(allIds.length / batchSize)

    console.info(`Fetching batch ${batchNumber}/${totalBatches} (ids ${batch[0]}–${batch[batch.length - 1]})`)

    const xml = await fetchBggXml(batch)
    results.push(xml)

    // Respect BGG's rate limit between batches
    if (i + batchSize < allIds.length) {
      console.info(`Waiting ${RATE_LIMIT_DELAY_MS}ms before next batch...`)
      await delay(RATE_LIMIT_DELAY_MS)
    }
  }

  return results
}