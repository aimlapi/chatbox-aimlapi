import { Button } from '@mantine/core'
import { ModelProviderEnum } from '@shared/types'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { SettingRow } from '@/components/settings/SettingsLayout'
import { useSettingsStore } from '@/stores/settingsStore'

/**
 * Shows where an AI/ML API-backed feature gets its key. The key lives only in the AI/ML API model provider
 * settings, so this row never edits it; it explains the state and links to the provider page.
 */
export function AIMLAPIProviderKeyRow() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const configured = useSettingsStore((state) => Boolean(state.providers?.[ModelProviderEnum.AIMLAPI]?.apiKey?.trim()))

  return (
    <SettingRow
      id="aimlapi-api-key"
      label={t('AI/ML API Key')}
      description={
        configured
          ? t('Uses the API key configured for the AI/ML API model provider.')
          : t('Add your AI/ML API key in the AI/ML API model provider settings to use it here.')
      }
      control={
        <Button
          variant="default"
          size="compact-sm"
          onClick={() =>
            navigate({ to: '/settings/provider/$providerId', params: { providerId: ModelProviderEnum.AIMLAPI } })
          }
        >
          {t('AI/ML API provider settings')}
        </Button>
      }
    />
  )
}
