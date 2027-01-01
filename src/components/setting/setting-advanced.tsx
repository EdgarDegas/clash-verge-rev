import { useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { DialogRef } from '@/components/base'
import {
  exportDiagnosticInfo,
  openAppDir,
  openCoreDir,
  openDevTools,
  openLogsDir,
} from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'

import { AppLogsViewer } from './mods/app-logs-viewer'
import { ConfigViewer } from './mods/config-viewer'
import { SettingItem, SettingList } from './mods/setting-comp'

export const SettingAdvanced = () => {
  const { t } = useTranslation()
  const configRef = useRef<DialogRef>(null)
  const appLogsRef = useRef<DialogRef>(null)

  const onExportDiagnosticInfo = useCallback(async () => {
    await mutate(() => exportDiagnosticInfo(), {
      id: 'export-diagnostic-info',
      errorNotice: false,
    })
    showNotice.success('shared.feedback.notifications.common.copySuccess', 1000)
  }, [])

  return (
    <>
      <ConfigViewer ref={configRef} />
      <AppLogsViewer ref={appLogsRef} />

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.runtimeConfig"
          onClick={() => configRef.current?.open()}
          label={t('settings.components.verge.advanced.fields.runtimeConfig')}
        />
        <SettingItem
          data-setting-target="settings.modals.appLogs.title"
          label={t('settings.modals.appLogs.title')}
          onClick={() => appLogsRef.current?.open()}
        />
      </SettingList>

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.openConfDir"
          action={{ label: t('settings.expert.actions.open'), run: openAppDir }}
          label={t('settings.components.verge.advanced.fields.openConfDir')}
          secondary={t('settings.expert.configFolder')}
        />
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.openCoreDir"
          action={{
            label: t('settings.expert.actions.open'),
            run: openCoreDir,
          }}
          label={t('settings.components.verge.advanced.fields.openCoreDir')}
        />
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.openLogsDir"
          action={{
            label: t('settings.expert.actions.open'),
            run: openLogsDir,
          }}
          label={t('settings.components.verge.advanced.fields.openLogsDir')}
        />
      </SettingList>

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.exportDiagnostics"
          label={t(
            'settings.components.verge.advanced.fields.exportDiagnostics',
          )}
          action={{
            label: t('settings.expert.actions.export'),
            run: onExportDiagnosticInfo,
          }}
        />
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.openDevTools"
          action={{
            label: t('settings.expert.actions.open'),
            run: () => {
              void mutate(() => openDevTools(), {
                id: 'open-devtools',
                errorNotice: false,
              }).catch(() => {})
            },
          }}
          label={t('settings.components.verge.advanced.fields.openDevTools')}
        />
      </SettingList>
    </>
  )
}
