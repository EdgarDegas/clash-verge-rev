import { MenuItem, Select } from '@mui/material'
import { open } from '@tauri-apps/plugin-dialog'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { DialogRef } from '@/components/base'
import { useVerge } from '@/hooks/use-verge'
import { mainPages } from '@/pages/_navigation-meta'
import { showNotice } from '@/services/notice-service'

import { CopyEnvItem } from './copy-env-item'
import { GuardState } from './mods/guard-state'
import { HotkeyViewer } from './mods/hotkey-viewer'
import { LiteModeViewer } from './mods/lite-mode-viewer'
import { SettingItem, SettingList } from './mods/setting-comp'

const onError = (err: Error) => {
  showNotice.error(err)
}

export const SettingGeneral = () => {
  const { t } = useTranslation()
  const { verge, patchVerge, mutateVerge } = useVerge()
  const { startup_script, start_page } = verge ?? {}
  const hotkeyRef = useRef<DialogRef>(null)
  const liteModeRef = useRef<DialogRef>(null)

  const onChangeData = (patch: Partial<IVergeConfig>) => {
    mutateVerge((prev) => ({ ...prev, ...patch }))
  }

  const setStartupScript = async (path: string) => {
    try {
      await patchVerge({ startup_script: path })
      onChangeData({ startup_script: path })
    } catch (error) {
      showNotice.error(error)
    }
  }

  const onChooseScript = async () => {
    const selected = await open({
      directory: false,
      multiple: false,
      filters: [{ name: 'Shell Script', extensions: ['sh', 'bat', 'ps1'] }],
    })
    if (selected) await setStartupScript(selected)
  }

  return (
    <>
      <HotkeyViewer ref={hotkeyRef} />
      <LiteModeViewer ref={liteModeRef} />

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.basic.fields.startPage"
          label={t('settings.components.verge.basic.fields.startPage')}
        >
          <GuardState
            value={start_page ?? '/'}
            onCatch={onError}
            onFormat={(e: any) => e.target.value}
            onChange={(e) => onChangeData({ start_page: e })}
            onGuard={(e) => patchVerge({ start_page: e })}
          >
            <Select size="small" sx={{ width: 140, '> div': { py: '7.5px' } }}>
              {mainPages.map((page) => {
                return (
                  <MenuItem key={page.path} value={page.path}>
                    {t(page.label)}
                  </MenuItem>
                )
              })}
            </Select>
          </GuardState>
        </SettingItem>
      </SettingList>

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.basic.fields.hotkeySetting"
          onClick={() => hotkeyRef.current?.open()}
          label={t('settings.components.verge.basic.fields.hotkeySetting')}
        />
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.liteModeSettings"
          label={t(
            'settings.components.verge.advanced.fields.liteModeSettings',
          )}
          secondary={t('settings.components.verge.advanced.tooltips.liteMode')}
          onClick={() => liteModeRef.current?.open()}
        />
        <CopyEnvItem />
        <SettingItem
          data-setting-target="settings.components.verge.basic.fields.startupScript"
          label={t('settings.components.verge.basic.fields.startupScript')}
          secondary={startup_script || t('settings.expert.noScript')}
          action={
            startup_script
              ? {
                  label: t('settings.expert.actions.remove'),
                  run: () => setStartupScript(''),
                }
              : {
                  label: t('settings.components.verge.basic.actions.browse'),
                  run: onChooseScript,
                }
          }
        />
      </SettingList>
    </>
  )
}
