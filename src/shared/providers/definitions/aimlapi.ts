import { ModelProviderEnum, ModelProviderType } from '../../types'
import { defineProvider } from '../registry'
import AIMLAPI from './models/aimlapi'

export const AIMLAPI_API_HOST = 'https://api.aimlapi.com/v1'

export const aimlapiProvider = defineProvider({
  id: ModelProviderEnum.AIMLAPI,
  name: 'AI/ML API',
  type: ModelProviderType.OpenAI,
  urls: {
    website: 'https://aimlapi.com',
    apiKey: 'https://aimlapi.com/app/keys',
    docs: 'https://docs.aimlapi.com',
    models: 'https://aimlapi.com/models',
  },
  defaultSettings: {
    apiHost: AIMLAPI_API_HOST,
    // Chat models from the live catalog (GET /v1/models, type "openai/chat-completions")
    // that support tool calling and streaming. "Fetch" in the settings loads the full list.
    models: [
      {
        modelId: 'openai/gpt-6.2-sol',
        nickname: 'GPT-6.2 Sol',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_050_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'openai/gpt-6.2-astra',
        nickname: 'GPT-6.2 Astra',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_050_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'openai/gpt-6.1-terra',
        nickname: 'GPT-6.1 Terra',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_050_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'openai/gpt-6-luna',
        nickname: 'GPT-6 Luna',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_050_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'anthropic/claude-fable-5.2',
        nickname: 'Claude Fable 5.2',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_000_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'anthropic/claude-opus-5.5',
        nickname: 'Claude Opus 5.5',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_000_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'anthropic/claude-sonnet-5.5',
        nickname: 'Claude Sonnet 5.5',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_000_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'anthropic/claude-haiku-5.5',
        nickname: 'Claude Haiku 5.5',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_000_000,
        maxOutput: 128_000,
      },
      {
        modelId: 'google/gemini-4-carbon',
        nickname: 'Gemini 4 Carbon',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_048_576,
        maxOutput: 65_536,
      },
      {
        modelId: 'google/gemini-4-hydrogen',
        nickname: 'Gemini 4 Hydrogen',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_048_576,
        maxOutput: 65_536,
      },
      {
        modelId: 'google/gemini-3.8-flash',
        nickname: 'Gemini 3.8 Flash',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_048_576,
        maxOutput: 65_536,
      },
      {
        modelId: 'deepseek/deepseek-v4-pro',
        nickname: 'DeepSeek V4 Pro',
        capabilities: ['tool_use', 'reasoning'],
        contextWindow: 1_000_000,
        maxOutput: 384_000,
      },
      {
        modelId: 'deepseek/deepseek-v4-flash',
        nickname: 'DeepSeek V4 Flash',
        capabilities: ['tool_use', 'reasoning'],
        contextWindow: 1_000_000,
        maxOutput: 384_000,
      },
      {
        modelId: 'moonshot/kimi-k3-1-pro',
        nickname: 'Kimi K3.1 Pro',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_048_576,
        maxOutput: 1_048_576,
      },
      {
        modelId: 'zhipu/glm-5.3',
        nickname: 'GLM 5.3',
        capabilities: ['tool_use', 'reasoning'],
        contextWindow: 1_024_000,
        maxOutput: 131_072,
      },
      {
        modelId: 'alibaba/qwen4-max',
        nickname: 'Qwen4 Max',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 1_000_000,
        maxOutput: 262_144,
      },
      {
        modelId: 'x-ai/grok-4-6',
        nickname: 'Grok 4.6',
        capabilities: ['tool_use'],
        contextWindow: 500_000,
        maxOutput: 500_000,
      },
      {
        modelId: 'minimax/minimax-m3',
        nickname: 'MiniMax M3',
        capabilities: ['tool_use', 'vision'],
        contextWindow: 524_288,
        maxOutput: 524_288,
      },
      {
        modelId: 'openai/gpt-5.4-mini',
        nickname: 'GPT-5.4 Mini',
        capabilities: ['tool_use', 'reasoning', 'vision'],
        contextWindow: 400_000,
        maxOutput: 128_000,
      },
    ],
  },
  createModel: (config) => {
    return new AIMLAPI(
      {
        apiKey: config.effectiveApiKey,
        apiHost: config.formattedApiHost || AIMLAPI_API_HOST,
        model: config.model,
        temperature: config.settings.temperature,
        topP: config.settings.topP,
        maxOutputTokens: config.settings.maxTokens,
        useProxy: config.providerSetting.useProxy,
        stream: config.settings.stream,
      },
      config.dependencies
    )
  },
  getDisplayName: (modelId, providerSettings) => {
    return `AI/ML API (${providerSettings?.models?.find((m) => m.modelId === modelId)?.nickname || modelId})`
  },
})
