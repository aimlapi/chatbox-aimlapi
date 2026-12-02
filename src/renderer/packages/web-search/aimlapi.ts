import { ChatboxAIAPIError } from '@shared/models/errors'
import { fetchNativeAIMLAPIPage, searchNativeWeb } from '@shared/services/native-web-search'
import type { SearchResult } from '@shared/types'
import WebSearch, { type ParseLinkResult } from './base'

/**
 * AI/ML API Toolbox (tools.aimlapi.com): `web/search` for search and a Markdown page fetch for
 * parse_link. Uses the key of the AI/ML API model provider.
 */
export class AIMLAPISearch extends WebSearch {
  override supportsParseLink = true

  constructor(private readonly apiKey: string) {
    super()
  }

  async search(query: string, signal?: AbortSignal): Promise<SearchResult> {
    return {
      items: await searchNativeWeb(query, {
        provider: 'aimlapi',
        apiKey: this.apiKey,
        signal,
        fetchFn: this.fetchCompat,
      }),
    }
  }

  async parseLink(url: string, signal?: AbortSignal): Promise<ParseLinkResult> {
    try {
      return await fetchNativeAIMLAPIPage(url, { apiKey: this.apiKey, signal, fetchFn: this.fetchCompat })
    } catch (error) {
      if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) throw error
      const technical = `AI/ML API could not read ${url}: ${error instanceof Error ? error.message : String(error)}`
      throw ChatboxAIAPIError.fromCodeName(technical, 'parse_link_failed') ?? new Error(technical)
    }
  }
}
