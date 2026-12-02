import OpenAICompatible, { type OpenAICompatibleSettings } from '../../../models/openai-compatible'
import { createFetchWithProxy } from '../../../models/utils/fetch-proxy'
import type { ProviderModelInfo } from '../../../types'
import type { ModelDependencies } from '../../../types/adapters'

interface Options extends OpenAICompatibleSettings {}

/** Catalog entries served by the OpenAI-compatible `/chat/completions` endpoint. */
export const AIMLAPI_CHAT_MODEL_TYPE = 'openai/chat-completions'

interface AIMLAPIModelsResponse {
  data?: Array<{
    id: string
    type?: string
    info?: { name?: string; contextLength?: number | null; outputMax?: number | null }
    capabilities?: string[]
  }>
}

/**
 * Maps the AI/ML API `/models` catalog to chat models. The catalog also lists image, video,
 * speech, embedding and Anthropic-format entries, so only `openai/chat-completions` rows are kept.
 */
export function parseAIMLAPIModels(payload: AIMLAPIModelsResponse): ProviderModelInfo[] {
  if (!Array.isArray(payload?.data)) {
    throw new Error('AI/ML API returned an invalid model list')
  }
  return payload.data
    .filter((item) => item.type === AIMLAPI_CHAT_MODEL_TYPE)
    .map((item) => {
      const capabilities: NonNullable<ProviderModelInfo['capabilities']> = []
      if (item.capabilities?.includes('tools')) capabilities.push('tool_use')
      if (item.capabilities?.includes('vision')) capabilities.push('vision')
      if (item.capabilities?.includes('reasoning')) capabilities.push('reasoning')
      return {
        modelId: item.id,
        type: 'chat' as const,
        ...(item.info?.name ? { nickname: item.info.name } : {}),
        ...(item.info?.contextLength ? { contextWindow: item.info.contextLength } : {}),
        ...(item.info?.outputMax ? { maxOutput: item.info.outputMax } : {}),
        ...(capabilities.length > 0 ? { capabilities } : {}),
      }
    })
}

export default class AIMLAPI extends OpenAICompatible {
  public name = 'AI/ML API'
  public options: Options

  constructor(options: Options, dependencies: ModelDependencies) {
    super(options, dependencies)
    this.options = options
  }

  public async listModels(): Promise<ProviderModelInfo[]> {
    try {
      const fetch = this.options.customFetch || createFetchWithProxy(this.options.useProxy, this.dependencies)
      const response = await fetch(`${this.options.apiHost}/models`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${this.options.apiKey}` },
      })
      return parseAIMLAPIModels((await response.json()) as AIMLAPIModelsResponse)
    } catch (err) {
      console.error('Failed to fetch AI/ML API models:', err)
      return []
    }
  }
}
