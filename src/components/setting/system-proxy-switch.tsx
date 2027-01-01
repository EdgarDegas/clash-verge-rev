import { useLockFn } from 'ahooks'
import { useTranslation } from 'react-i18next'

import { Switch } from '@/components/base'
import { useSystemProxyState } from '@/hooks/use-system-proxy-state'
import { useSystemState } from '@/hooks/use-system-state'
import { showNotice } from '@/services/notice-service'

import { SettingItem } from './mods/setting-comp'

export const SystemProxySwitch = () => {
  const { t } = useTranslation()
  const { indicator, toggleSystemProxy } = useSystemProxyState()
  const { runState, isLoading } = useSystemState()

  const onChange = useLockFn(async (enabled: boolean) => {
    // Turning it on needs a running core; turning it off must always work.
    if (enabled && !isLoading && runState.mode === 'NotRunning') {
      showNotice.error('settings.feedback.errors.sysproxy.coreNotReady')
      return
    }
    try {
      await toggleSystemProxy(enabled)
    } catch (error) {
      showNotice.error(error)
    }
  })

  return (
    <SettingItem
      label={t('settings.sections.proxyControl.fields.systemProxy')}
      secondary={t('settings.expert.rightAway')}
    >
      <Switch
        edge="end"
        checked={indicator}
        onChange={(_, checked) => onChange(checked)}
      />
    </SettingItem>
  )
}
