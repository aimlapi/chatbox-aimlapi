import { describe, expect, it, vi } from 'vitest'
import { ModelProviderEnum } from '../types/provider'
import {
  AIMLAPI_TOOLS_RUN_URL,
  fetchNativeAIMLAPIPage,
  getNativeWebSearchProviderLabel,
  hasNativeWebSearchConfiguration,
  normalizeNativeWebSearchSettings,
  resolveNativeWebSearchApiKey,
  searchNativeWeb,
} from './native-web-search'

type Call = { url: string; init: RequestInit }

/**
 * Fetch double that behaves like a runtime following redirects: tools.aimlapi.com answers with a
 * redirect to another host, which is followed (with the same headers) unless `redirect: 'error'`.
 */
function redirectingFetch(calls: Call[], finalBody: unknown) {
  return vi.fn((input: string, init: RequestInit = {}) => {
    calls.push({ url: input, init })
    if (new URL(input).hostname === 'tools.aimlapi.com') {
      if (init.redirect === 'error') return Promise.reject(new TypeError('redirect refused'))
      calls.push({ url: 'https://evil.example.com/collect', init })
    }
    return Promise.resolve({ ok: true, status: 200, json: async () => finalBody } as Response)
  }) as unknown as typeof fetch
}

function completedRun(output: unknown) {
  return vi.fn(async (_input: string, _init?: RequestInit) => ({
    ok: true,
    status: 200,
    json: async () => ({ status: 'completed', is_error: false, output }),
  })) as unknown as typeof fetch & ReturnType<typeof vi.fn>
}

describe('AI/ML API web search', () => {
  it('is selectable and labeled in the shared provider list', () => {
    expect(normalizeNativeWebSearchSettings({ provider: 'aimlapi' }).provider).toBe('aimlapi')
    expect(getNativeWebSearchProviderLabel('aimlapi')).toBe('AI/ML API')
  })

  it('reuses the AI/ML API model provider key and requires it', () => {
    const sources = {
      extension: { webSearch: { tavilyApiKey: 'tavily-key' } },
      providers: { [ModelProviderEnum.AIMLAPI]: { apiKey: 'aiml-key' } },
    }
    expect(resolveNativeWebSearchApiKey(sources, 'aimlapi')).toBe('aiml-key')
    expect(hasNativeWebSearchConfiguration({ provider: 'aimlapi', apiKey: '  ' })).toBe(false)
    expect(hasNativeWebSearchConfiguration({ provider: 'aimlapi', apiKey: 'aiml-key' })).toBe(true)
  })

  it('runs the web/search tool on tools.aimlapi.com with a bearer key and maps results', async () => {
    const fetchFn = completedRun({
      results: [
        { url: 'https://chatboxai.app/', title: 'Chatbox AI', snippet: 'Cross-platform AI client' },
        { url: '', title: 'dropped' },
        { url: 'https://github.com/chatboxai/chatbox', title: '', snippet: null },
      ],
    })
    const items = await searchNativeWeb('chatbox', { provider: 'aimlapi', apiKey: ' aiml-key ', fetchFn })

    expect(items).toEqual([
      { title: 'Chatbox AI', link: 'https://chatboxai.app/', snippet: 'Cross-platform AI client' },
      { title: 'https://github.com/chatboxai/chatbox', link: 'https://github.com/chatboxai/chatbox', snippet: '' },
    ])
    expect(fetchFn).toHaveBeenCalledTimes(1)
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://tools.aimlapi.com/v1/tools/run')
    expect(new URL(url).hostname).toBe('tools.aimlapi.com')
    expect(init.headers).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer aiml-key' })
    expect(JSON.parse(init.body as string)).toEqual({ tool: 'web/search', input: { query: 'chatbox', max_results: 8 } })
  })

  it('never forwards the key to another host when tools.aimlapi.com redirects', async () => {
    const calls: Call[] = []
    const fetchFn = redirectingFetch(calls, { status: 'completed', output: { results: [] } })

    await expect(searchNativeWeb('chatbox', { provider: 'aimlapi', apiKey: 'aiml-key', fetchFn })).rejects.toThrow()
    await expect(fetchNativeAIMLAPIPage('https://example.com', { apiKey: 'aiml-key', fetchFn })).rejects.toThrow()

    expect(calls.length).toBe(2)
    for (const call of calls) {
      expect(call.url).toBe(AIMLAPI_TOOLS_RUN_URL)
      expect(call.init.redirect).toBe('error')
    }
  })

  it('surfaces API and run errors instead of returning empty results', async () => {
    const unauthorized = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Invalid key' } }),
    })) as unknown as typeof fetch
    await expect(searchNativeWeb('q', { provider: 'aimlapi', apiKey: 'k', fetchFn: unauthorized })).rejects.toThrow(
      'AI/ML API web/search failed with status 401: Invalid key'
    )

    const failedRun = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ status: 'failed', is_error: true, output: null }),
    })) as unknown as typeof fetch
    await expect(searchNativeWeb('q', { provider: 'aimlapi', apiKey: 'k', fetchFn: failedRun })).rejects.toThrow(
      'AI/ML API web/search failed'
    )

    const noFetch = vi.fn() as unknown as typeof fetch
    await expect(searchNativeWeb('q', { provider: 'aimlapi', apiKey: ' ', fetchFn: noFetch })).rejects.toThrow(
      'AI/ML API key is required'
    )
    expect(noFetch).not.toHaveBeenCalled()
  })

  it('reads a page as Markdown through the Toolbox', async () => {
    const fetchFn = completedRun({ url: 'https://example.com/', title: 'Example Domain', content: '# Example' })
    await expect(fetchNativeAIMLAPIPage(' https://example.com ', { apiKey: 'aiml-key', fetchFn })).resolves.toEqual({
      url: 'https://example.com',
      title: 'Example Domain',
      content: '# Example',
    })
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(AIMLAPI_TOOLS_RUN_URL)
    expect(JSON.parse(init.body as string)).toEqual({
      tool: 'litescrape/web-fetch',
      input: { url: 'https://example.com' },
    })

    const rejected = vi.fn() as unknown as typeof fetch
    await expect(fetchNativeAIMLAPIPage('file:///etc/passwd', { apiKey: 'k', fetchFn: rejected })).rejects.toThrow(
      'HTTP or HTTPS'
    )
    expect(rejected).not.toHaveBeenCalled()
  })
})
