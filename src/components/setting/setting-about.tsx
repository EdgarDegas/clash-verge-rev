import { useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { useDisplayedMixedPort } from '@/hooks/use-displayed-mixed-port'
import { useAppUptime } from '@/hooks/use-system-state'
import { updateLastCheckTime, useUpdate } from '@/hooks/use-update'
import { useRulesData, useSystemData } from '@/providers/app-data-context'
import { exitApp, getSystemInfo } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { useQuery } from '@/services/query-client'
import { checkForUpdate as checkUpdate } from '@/services/update'
import { openExternalUrl } from '@/utils/open-external-url'
import { version } from '@root/package.json'

import { SettingItem, SettingList } from './mods/setting-comp'
import { UpdateViewer, type UpdateViewerRef } from './mods/update-viewer'
import { VergeSwitchItem } from './mods/verge-switch-item'

const LINKS = [
  [
    'settings.page.actions.manual',
    'https://clash-verge-rev.github.io/index.html',
  ],
  ['settings.page.actions.telegram', 'https://t.me/clash_verge_re'],
  [
    'settings.page.actions.github',
    'https://github.com/clash-verge-rev/clash-verge-rev',
  ],
] as const

const getOsInfo = async () => {
  const { system_name: name, system_version: osVersion } = await getSystemInfo()
  // Some platforms already start the version with the system name.
  return name && osVersion.toLowerCase().startsWith(name.toLowerCase())
    ? osVersion
    : `${name} ${osVersion}`
}

const formatUptime = (uptimeMs: number) => {
  const pad = (value: number) => value.toString().padStart(2, '0')
  const seconds = Math.floor(uptimeMs / 1000)
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}

/** Ticks every second, so it renders on its own. */
const UptimeItem = () => {
  const { t } = useTranslation()
  const uptime = useAppUptime()
  return (
    <SettingItem
      label={t('home.components.clashInfo.fields.uptime')}
      value={formatUptime(uptime)}
    />
  )
}

export const SettingAbout = () => {
  const { t } = useTranslation()
  const updateRef = useRef<UpdateViewerRef>(null)
  const { lastCheckUpdate } = useUpdate()
  const { rules } = useRulesData()
  const { systemProxyAddress } = useSystemData()
  const displayedMixedPort = useDisplayedMixedPort()
  const { data: osInfo } = useQuery({
    queryKey: ['getSystemInfo'],
    queryFn: getOsInfo,
  })

  const onCheckUpdate = async () => {
    try {
      const info = await checkUpdate()
      updateLastCheckTime()
      if (!info?.available) {
        showNotice.success(
          'settings.components.verge.advanced.notifications.latestVersion',
        )
      } else {
        updateRef.current?.open(info)
      }
    } catch (err) {
      console.warn('update check failed:', err)
      showNotice.warning(err)
    }
  }

  const copyVersion = useCallback(() => {
    navigator.clipboard.writeText(`v${version}`).then(() => {
      showNotice.success(
        'settings.components.verge.advanced.notifications.versionCopied',
        1000,
      )
    })
  }, [])

  return (
    <>
      <UpdateViewer ref={updateRef} />

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.vergeVersion"
          label={t('settings.components.verge.advanced.fields.vergeVersion')}
          value={`v${version}`}
          action={{
            label: t('settings.expert.actions.copy'),
            run: copyVersion,
          }}
        />
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.checkUpdates"
          label={t('settings.components.verge.advanced.fields.checkUpdates')}
          secondary={
            lastCheckUpdate
              ? `${t('home.components.systemInfo.fields.lastCheckUpdate')}: ${new Date(lastCheckUpdate).toLocaleString()}`
              : undefined
          }
          action={{ label: t('shared.actions.check'), run: onCheckUpdate }}
        />
        <VergeSwitchItem
          field="auto_check_update"
          label="settings.modals.misc.fields.autoCheckUpdate"
          defaultValue
        />
      </SettingList>

      <SettingList title={t('home.components.systemInfo.title')}>
        <SettingItem
          label={t('home.components.systemInfo.fields.osInfo')}
          value={osInfo}
        />
        <SettingItem
          label={t('home.components.clashInfo.fields.systemProxyAddress')}
          value={systemProxyAddress}
        />
        <SettingItem
          label={t('home.components.clashInfo.fields.mixedPort')}
          value={displayedMixedPort}
        />
        <SettingItem
          label={t('home.components.clashInfo.fields.rulesCount')}
          value={rules.length}
        />
        <UptimeItem />
      </SettingList>

      <SettingList>
        {LINKS.map(([label, url]) => (
          <SettingItem
            key={label}
            data-setting-target={label}
            label={t(label)}
            action={{
              label: t('settings.expert.actions.open'),
              run: () => {
                void openExternalUrl(url).catch(showNotice.error)
              },
            }}
          />
        ))}
      </SettingList>

      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.exit"
          action={{
            label: t('settings.expert.actions.quit'),
            run: () => {
              void mutate(() => exitApp(), {
                id: 'exit-app',
                errorNotice: false,
              }).catch(() => {})
            },
          }}
          label={t('settings.components.verge.advanced.fields.exit')}
        />
      </SettingList>
    </>
  )
}
