import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { DialogRef } from '@/components/base'

import { SettingItem, SettingList } from './mods/setting-comp'
import { ThemeViewer } from './mods/theme-viewer'
import { TraySettings } from './mods/tray-settings'
import { WindowLayoutSettings } from './mods/window-layout-settings'

export const SettingAppearance = () => {
  const { t } = useTranslation()
  const themeRef = useRef<DialogRef>(null)

  return (
    <>
      <ThemeViewer ref={themeRef} />

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.basic.fields.themeSetting"
          onClick={() => themeRef.current?.open()}
          label={t('settings.components.verge.basic.fields.themeSetting')}
        />
      </SettingList>
      <WindowLayoutSettings />
      <TraySettings />
    </>
  )
}
