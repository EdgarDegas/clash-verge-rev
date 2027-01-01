import { useLockFn } from 'ahooks'
import { useTranslation } from 'react-i18next'

import { Switch } from '@/components/base'
import { useCoverage } from '@/hooks/use-coverage'
import { showNotice } from '@/services/notice-service'

import { SettingItem } from './mods/setting-comp'

export const TunSwitch = () => {
  const { t } = useTranslation()
  const { tun, setTun } = useCoverage()

  const onChange = useLockFn(async (enabled: boolean) => {
    try {
      await setTun(enabled)
    } catch (error) {
      showNotice.error(error)
    }
  })

  return (
    <SettingItem
      label={t('settings.sections.proxyControl.fields.tunMode')}
      secondary={t('settings.expert.rightAway')}
    >
      <Switch
        edge="end"
        checked={tun}
        onChange={(_, checked) => onChange(checked)}
      />
    </SettingItem>
  )
}
