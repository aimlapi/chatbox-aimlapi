/**
 * Live checks for the AI/ML API model provider and web search backend.
 *
 * Run with:
 *   RUN_AIMLAPI_LIVE_TESTS=1 AIMLAPI_API_KEY=... npx vitest run test/integration/model-provider/aimlapi-live.test.ts
 */
import type { ModelMessage } from 'ai'
import { describe, expect, it } from 'vitest'
import TestPlatform from '../../../src/renderer/platform/test_platform'
import { settings as getDefaultSettings, newConfigs, SystemProviders } from '../../../src/shared/defaults'
import { getModel } from '../../../src/shared/providers'
import { fetchNativeAIMLAPIPage, searchNativeWeb } from '../../../src/shared/services/native-web-search'
import { ModelProviderEnum, type SessionSettings, type Settings } from '../../../src/shared/types'
import { createMockModelDependencies } from '../mocks/model-dependencies'
import { MockSentryAdapter } from '../mocks/sentry'

const shouldRun = process.env.RUN_AIMLAPI_LIVE_TESTS === '1'
const apiKey = process.env.AIMLAPI_API_KEY || ''
const modelId = process.env.AIMLAPI_LIVE_MODEL || 'openai/gpt-5.4-nano'

describe.runIf(shouldRun)('AI/ML API live integration', () => {
  it('has the API key', () => {
    expect(apiKey).not.toBe('')
  })

  it.runIf(Boolean(apiKey))('streams a chat completion and lists chat models', async () => {
    const dependencies = await createMockModelDependencies(new TestPlatform(), new MockSentryAdapter())
    const systemProvider = SystemProviders().find((provider) => provider.id === ModelProviderEnum.AIMLAPI)
    if (!systemProvider) throw new Error('AI/ML API provider not found in SystemProviders')

    const globalSettings: Settings = {
      ...getDefaultSettings(),
      providers: {
        [ModelProviderEnum.AIMLAPI]: {
          ...systemProvider.defaultSettings,
          apiKey,
          models: [{ modelId, capabilities: ['tool_use'] }],
        },
      },
    }
    const sessionSettings: SessionSettings = {
      provider: ModelProviderEnum.AIMLAPI,
      modelId,
      maxTokens: 256,
      stream: true,
    }
    const messages: ModelMessage[] = [
      { role: 'system', content: 'Follow the user instruction exactly.' },
      { role: 'user', content: 'Reply with exactly AIMLAPI_LIVE_OK' },
    ]

    const model = getModel(sessionSettings, globalSettings, newConfigs(), dependencies)
    const result = await model.chat(messages, {})
    const text = result.contentParts
      .filter((part) => part.type === 'text')
      .map((part) => part.text)
      .join('')
    expect(text).toContain('AIMLAPI_LIVE_OK')

    const models = await (model as unknown as { listModels(): Promise<{ modelId: string }[]> }).listModels()
    expect(models.length).toBeGreaterThan(0)
    expect(models.map((m) => m.modelId)).toContain(modelId)
    console.info(`AI/ML API: chat ok with ${modelId}, ${models.length} chat models listed`)
  })

  it.runIf(Boolean(apiKey))('searches the web and reads a page through the Toolbox', async () => {
    const items = await searchNativeWeb('Chatbox AI desktop client', { provider: 'aimlapi', apiKey, maxResults: 3 })
    expect(items.length).toBeGreaterThan(0)
    expect(items[0].link).toMatch(/^https?:\/\//)

    const page = await fetchNativeAIMLAPIPage('https://example.com', { apiKey })
    expect(page.title).toBe('Example Domain')
    expect(page.content.length).toBeGreaterThan(0)
    console.info(`AI/ML API: ${items.length} search results, page "${page.title}" ${page.content.length} chars`)
  })
})
