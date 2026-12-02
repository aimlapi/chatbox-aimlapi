import { describe, expect, it, vi } from 'vitest'
import type { ModelDependencies } from '../../types/adapters'
import { getProviderDefinition, getSystemProviders } from '../index'
import { AIMLAPI_API_HOST, aimlapiProvider } from './aimlapi'
import AIMLAPI, { parseAIMLAPIModels } from './models/aimlapi'

const catalog = {
  object: 'list',
  data: [
    {
      id: 'openai/gpt-5.4-nano',
      type: 'openai/chat-completions',
      info: { name: 'GPT-5.4 Nano', contextLength: 400_000, outputMax: 128_000 },
      capabilities: ['reasoning', 'streaming', 'tools', 'vision'],
    },
    { id: 'zhipu/glm-5.3', type: 'openai/chat-completions', info: { name: 'GLM 5.3' }, capabilities: ['streaming'] },
    { id: 'anthropic/claude-sonnet-5.5', type: 'anthropic/messages', info: { name: 'Claude Sonnet 5.5' } },
    { id: 'flux/schnell', type: 'openai/image-generations', info: { name: 'FLUX.1 schnell' } },
    { id: 'text-embedding-3-small', type: 'openai/embeddings', info: { name: 'Embedding' } },
  ],
}

describe('AI/ML API provider', () => {
  it('is registered right after OpenRouter with the api.aimlapi.com host', () => {
    expect(getProviderDefinition('aimlapi')).toBe(aimlapiProvider)
    expect(aimlapiProvider.name).toBe('AI/ML API')
    expect(AIMLAPI_API_HOST).toBe('https://api.aimlapi.com/v1')
    expect(aimlapiProvider.defaultSettings?.apiHost).toBe('https://api.aimlapi.com/v1')

    const ids: string[] = getSystemProviders().map((provider) => provider.id)
    expect(ids[0]).toBe('chatbox-ai')
    expect(ids.indexOf('aimlapi')).toBe(ids.indexOf('openrouter') + 1)
  })

  it('ships default chat models that support tool calling', () => {
    const models = aimlapiProvider.defaultSettings?.models ?? []
    expect(models.length).toBeGreaterThan(0)
    for (const model of models) {
      expect(model.capabilities).toContain('tool_use')
    }
  })

  it('keeps only openai/chat-completions catalog entries and maps their capabilities', () => {
    expect(parseAIMLAPIModels(catalog)).toEqual([
      {
        modelId: 'openai/gpt-5.4-nano',
        type: 'chat',
        nickname: 'GPT-5.4 Nano',
        contextWindow: 400_000,
        maxOutput: 128_000,
        capabilities: ['tool_use', 'vision', 'reasoning'],
      },
      { modelId: 'zhipu/glm-5.3', type: 'chat', nickname: 'GLM 5.3' },
    ])
    expect(() => parseAIMLAPIModels({} as never)).toThrow('invalid model list')
  })

  it('lists models from the configured host with a bearer key', async () => {
    const customFetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(catalog)))
    const model = new AIMLAPI(
      {
        apiKey: 'aiml-key',
        apiHost: AIMLAPI_API_HOST,
        model: { modelId: 'openai/gpt-5.4-nano', capabilities: ['tool_use'] },
        customFetch: customFetch as unknown as typeof fetch,
      },
      {} as ModelDependencies
    )

    const models = await model.listModels()

    expect(models.map((m) => m.modelId)).toEqual(['openai/gpt-5.4-nano', 'zhipu/glm-5.3'])
    expect(customFetch).toHaveBeenCalledTimes(1)
    const [url, init] = customFetch.mock.calls[0]
    expect(url).toBe('https://api.aimlapi.com/v1/models')
    expect(init?.headers).toEqual({ Authorization: 'Bearer aiml-key' })
  })
})
