import { Button, ListItem, ListItemText, MenuItem, Select } from '@mui/material'
import { convertFileSrc } from '@tauri-apps/api/core'
import { join } from '@tauri-apps/api/path'
import { open as openDialog } from '@tauri-apps/plugin-dialog'
import { exists } from '@tauri-apps/plugin-fs'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useVerge } from '@/hooks/use-verge'
import { copyIconFile, getAppDir } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import getSystem from '@/utils/get-system'

import { GuardState } from './guard-state'
import { SettingItem, SettingList } from './setting-comp'
import { VergeSwitchItem } from './verge-switch-item'

const OS = getSystem()

const getIcons = async (icon_dir: string, name: string) => {
  const updateTime = localStorage.getItem(`icon_${name}_update_time`) || ''

  const icon_png = await join(icon_dir, `${name}-${updateTime}.png`)
  const icon_ico = await join(icon_dir, `${name}-${updateTime}.ico`)

  return {
    icon_png,
    icon_ico,
  }
}

export const TraySettings = () => {
  const { t } = useTranslation()
  const { verge, patchVerge, mutateVerge } = useVerge()
  const [commonIcon, setCommonIcon] = useState('')
  const [sysproxyIcon, setSysproxyIcon] = useState('')
  const [tunIcon, setTunIcon] = useState('')

  useEffect(() => {
    void initIconPath()
  }, [])

  async function initIconPath() {
    const appDir = await getAppDir()

    const icon_dir = await join(appDir, 'icons')

    const { icon_png: common_icon_png, icon_ico: common_icon_ico } =
      await getIcons(icon_dir, 'common')

    const { icon_png: sysproxy_icon_png, icon_ico: sysproxy_icon_ico } =
      await getIcons(icon_dir, 'sysproxy')

    const { icon_png: tun_icon_png, icon_ico: tun_icon_ico } = await getIcons(
      icon_dir,
      'tun',
    )

    if (await exists(common_icon_ico)) {
      setCommonIcon(common_icon_ico)
    } else {
      setCommonIcon(common_icon_png)
    }
    if (await exists(sysproxy_icon_ico)) {
      setSysproxyIcon(sysproxy_icon_ico)
    } else {
      setSysproxyIcon(sysproxy_icon_png)
    }
    if (await exists(tun_icon_ico)) {
      setTunIcon(tun_icon_ico)
    } else {
      setTunIcon(tun_icon_png)
    }
  }

  const onError = (err: any) => {
    showNotice.error(err)
  }
  const onChangeData = (patch: Partial<IVergeConfig>) => {
    mutateVerge((prev) => ({ ...prev, ...patch }))
  }

  return (
    <SettingList title={t('settings.modals.tray.title')}>
      {OS !== 'linux' && (
        <SettingItem
          data-setting-target="settings.components.verge.basic.fields.trayClickEvent"
          label={t('settings.components.verge.basic.fields.trayClickEvent')}
        >
          <GuardState
            value={verge?.tray_event ?? 'main_window'}
            onCatch={onError}
            onFormat={(e: any) => e.target.value}
            onChange={(e) => onChangeData({ tray_event: e })}
            onGuard={(e) => patchVerge({ tray_event: e })}
          >
            <Select size="small" sx={{ width: 140, '> div': { py: '7.5px' } }}>
              <MenuItem value="main_window">
                {t(
                  'settings.components.verge.basic.trayOptions.showMainWindow',
                )}
              </MenuItem>
              <MenuItem value="tray_menu">
                {t('settings.components.verge.basic.trayOptions.showTrayMenu')}
              </MenuItem>
              <MenuItem value="system_proxy">
                {t('settings.sections.system.toggles.systemProxy')}
              </MenuItem>
              <MenuItem value="tun_mode">
                {t('settings.sections.system.toggles.tunMode')}
              </MenuItem>
              <MenuItem value="disable">
                {t('settings.components.verge.basic.trayOptions.disable')}
              </MenuItem>
            </Select>
          </GuardState>
        </SettingItem>
      )}
      {OS === 'macos' && (
        <>
          <ListItem
            data-setting-target="settings.components.verge.layout.fields.trayIcon"
            sx={{ py: '5px', minHeight: 44 }}
          >
            <ListItemText
              primary={t('settings.components.verge.layout.fields.trayIcon')}
            />
            <GuardState
              value={verge?.tray_icon ?? 'monochrome'}
              onCatch={onError}
              onFormat={(e: any) => e.target.value}
              onChange={(e) => onChangeData({ tray_icon: e })}
              onGuard={(e) => patchVerge({ tray_icon: e })}
            >
              <Select
                size="small"
                sx={{ width: 140, '> div': { py: '7.5px' } }}
              >
                <MenuItem value="monochrome">
                  {t(
                    'settings.components.verge.layout.options.icon.monochrome',
                  )}
                </MenuItem>
                <MenuItem value="colorful">
                  {t('settings.components.verge.layout.options.icon.colorful')}
                </MenuItem>
              </Select>
            </GuardState>
          </ListItem>
          <VergeSwitchItem
            field="enable_tray_speed"
            label="settings.components.verge.layout.fields.enableTraySpeed"
          />
        </>
      )}
      <ListItem
        data-setting-target="settings.components.verge.layout.fields.proxyGroupsDisplayMode"
        sx={{ py: '5px', minHeight: 44 }}
      >
        <ListItemText
          primary={t(
            'settings.components.verge.layout.fields.proxyGroupsDisplayMode',
          )}
        />
        <GuardState
          value={verge?.tray_proxy_groups_display_mode ?? 'default'}
          onCatch={onError}
          onFormat={(e: any) => e.target.value}
          onChange={(value) =>
            onChangeData({ tray_proxy_groups_display_mode: value })
          }
          onGuard={(value) =>
            patchVerge({ tray_proxy_groups_display_mode: value })
          }
        >
          <Select size="small" sx={{ width: 140, '> div': { py: '7.5px' } }}>
            <MenuItem value="default">
              {t(
                'settings.components.verge.layout.options.proxyGroupsDisplayMode.default',
              )}
            </MenuItem>
            <MenuItem value="inline">
              {t(
                'settings.components.verge.layout.options.proxyGroupsDisplayMode.inline',
              )}
            </MenuItem>
            <MenuItem value="disable">
              {t(
                'settings.components.verge.layout.options.proxyGroupsDisplayMode.disable',
              )}
            </MenuItem>
          </Select>
        </GuardState>
      </ListItem>
      <VergeSwitchItem
        field="tray_inline_outbound_modes"
        label="settings.components.verge.layout.fields.showOutboundModesInline"
      />
      <ListItem
        data-setting-target="settings.components.verge.layout.fields.commonTrayIcon"
        sx={{ py: '5px', minHeight: 44 }}
      >
        <ListItemText
          primary={t('settings.components.verge.layout.fields.commonTrayIcon')}
        />
        <GuardState
          value={verge?.common_tray_icon}
          onCatch={onError}
          onChange={(e) => onChangeData({ common_tray_icon: e })}
          onGuard={(e) => patchVerge({ common_tray_icon: e })}
        >
          <Button
            variant="outlined"
            size="small"
            startIcon={
              verge?.common_tray_icon &&
              commonIcon && (
                <img height="20px" src={convertFileSrc(commonIcon)} />
              )
            }
            onClick={async () => {
              if (verge?.common_tray_icon) {
                onChangeData({ common_tray_icon: false })
                patchVerge({ common_tray_icon: false })
              } else {
                const selected = await openDialog({
                  directory: false,
                  multiple: false,
                  filters: [
                    {
                      name: 'Tray Icon Image',
                      extensions: ['png', 'ico'],
                    },
                  ],
                })

                if (selected) {
                  await mutate(() => copyIconFile(`${selected}`, 'common'), {
                    id: 'copy-icon:common',
                  })
                  await initIconPath()
                  onChangeData({ common_tray_icon: true })
                  patchVerge({ common_tray_icon: true })
                }
              }
            }}
          >
            {verge?.common_tray_icon
              ? t('shared.actions.clear')
              : t('settings.components.verge.basic.actions.browse')}
          </Button>
        </GuardState>
      </ListItem>
      <ListItem
        data-setting-target="settings.components.verge.layout.fields.systemProxyTrayIcon"
        sx={{ py: '5px', minHeight: 44 }}
      >
        <ListItemText
          primary={t(
            'settings.components.verge.layout.fields.systemProxyTrayIcon',
          )}
        />
        <GuardState
          value={verge?.sysproxy_tray_icon}
          onCatch={onError}
          onChange={(e) => onChangeData({ sysproxy_tray_icon: e })}
          onGuard={(e) => patchVerge({ sysproxy_tray_icon: e })}
        >
          <Button
            variant="outlined"
            size="small"
            startIcon={
              verge?.sysproxy_tray_icon &&
              sysproxyIcon && (
                <img height="20px" src={convertFileSrc(sysproxyIcon)} />
              )
            }
            onClick={async () => {
              if (verge?.sysproxy_tray_icon) {
                onChangeData({ sysproxy_tray_icon: false })
                patchVerge({ sysproxy_tray_icon: false })
              } else {
                const selected = await openDialog({
                  directory: false,
                  multiple: false,
                  filters: [
                    {
                      name: 'Tray Icon Image',
                      extensions: ['png', 'ico'],
                    },
                  ],
                })
                if (selected) {
                  await mutate(() => copyIconFile(`${selected}`, 'sysproxy'), {
                    id: 'copy-icon:sysproxy',
                  })
                  await initIconPath()
                  onChangeData({ sysproxy_tray_icon: true })
                  patchVerge({ sysproxy_tray_icon: true })
                }
              }
            }}
          >
            {verge?.sysproxy_tray_icon
              ? t('shared.actions.clear')
              : t('settings.components.verge.basic.actions.browse')}
          </Button>
        </GuardState>
      </ListItem>
      <ListItem
        data-setting-target="settings.components.verge.layout.fields.tunTrayIcon"
        sx={{ py: '5px', minHeight: 44 }}
      >
        <ListItemText
          primary={t('settings.components.verge.layout.fields.tunTrayIcon')}
        />
        <GuardState
          value={verge?.tun_tray_icon}
          onCatch={onError}
          onChange={(e) => onChangeData({ tun_tray_icon: e })}
          onGuard={(e) => patchVerge({ tun_tray_icon: e })}
        >
          <Button
            variant="outlined"
            size="small"
            startIcon={
              verge?.tun_tray_icon &&
              tunIcon && <img height="20px" src={convertFileSrc(tunIcon)} />
            }
            onClick={async () => {
              if (verge?.tun_tray_icon) {
                onChangeData({ tun_tray_icon: false })
                patchVerge({ tun_tray_icon: false })
              } else {
                const selected = await openDialog({
                  directory: false,
                  multiple: false,
                  filters: [
                    {
                      name: 'Tun Icon Image',
                      extensions: ['png', 'ico'],
                    },
                  ],
                })
                if (selected) {
                  await mutate(() => copyIconFile(`${selected}`, 'tun'), {
                    id: 'copy-icon:tun',
                  })
                  await initIconPath()
                  onChangeData({ tun_tray_icon: true })
                  patchVerge({ tun_tray_icon: true })
                }
              }
            }}
          >
            {verge?.tun_tray_icon
              ? t('shared.actions.clear')
              : t('settings.components.verge.basic.actions.browse')}
          </Button>
        </GuardState>
      </ListItem>
    </SettingList>
  )
}
