import { MenuItem, Select, Typography } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateGeo, type LogLevel } from 'tauri-plugin-mihomo-api'

import {
  BaseDialog,
  DialogRef,
  Switch,
  switchChangeValue,
} from '@/components/base'
import { useClash } from '@/hooks/use-clash'
import { useClashLog } from '@/hooks/use-clash-log'
import { useServiceInstaller } from '@/hooks/use-service-installer'
import { useServiceUninstaller } from '@/hooks/use-service-uninstaller'
import { useSystemState } from '@/hooks/use-system-state'
import { restartCore } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'

import { ClashCoreViewer } from './mods/clash-core-viewer'
import { ControllerViewer } from './mods/controller-viewer'
import { HeaderConfiguration } from './mods/external-controller-cors'
import { GuardState } from './mods/guard-state'
import { SettingItem, SettingList } from './mods/setting-comp'
import { VergeSwitchItem } from './mods/verge-switch-item'
import { WebUIViewer } from './mods/web-ui-viewer'

const onError = (err: Error) => {
  showNotice.error(err)
}

export const SettingCore = () => {
  const { t } = useTranslation()
  const { clash, version, mutateClash, patchClash } = useClash()
  const [, setClashLog] = useClashLog()
  const {
    runState,
    runningMode,
    isAdminMode,
    isSidecarMode,
    mutateSystemState,
  } = useSystemState()
  const { installServiceAndRestartCore } = useServiceInstaller()
  const { uninstallServiceAndStartSidecar } = useServiceUninstaller()
  const { 'log-level': logLevel, 'unified-delay': unifiedDelay } = clash ?? {}

  const [uninstallOpen, setUninstallOpen] = useState(false)

  const webRef = useRef<DialogRef>(null)
  const ctrlRef = useRef<DialogRef>(null)
  const coreRef = useRef<DialogRef>(null)
  const corsRef = useRef<DialogRef>(null)

  const onChangeData = (patch: Partial<IConfigData>) => {
    mutateClash((old) => ({ ...old!, ...patch }), false)
  }

  const onUpdateGeo = async () => {
    try {
      await mutate(() => updateGeo(), {
        id: 'update-geo',
        errorNotice: false,
      })
      showNotice.success('settings.feedback.notifications.clash.geoDataUpdated')
    } catch (err: any) {
      showNotice.error(err)
    }
  }

  const onRestartCore = useLockFn(async () => {
    try {
      await mutate(() => restartCore(), {
        id: 'restart-core',
        successNotice: t(
          'settings.feedback.notifications.clash.restartSuccess',
        ),
      })
    } catch {
      // The shared mutation boundary reports the failure.
    }
  })

  const onInstallService = useLockFn(async () => {
    await installServiceAndRestartCore()
    await mutateSystemState()
  })

  const onUninstallService = useLockFn(async () => {
    setUninstallOpen(false)
    try {
      await uninstallServiceAndStartSidecar()
    } catch (err) {
      showNotice.error(err)
    }
  })

  const runningModeKey = () => {
    if (runningMode === 'NotRunning') return 'notRunning'
    if (isAdminMode) return isSidecarMode ? 'adminMode' : 'adminServiceMode'
    return isSidecarMode ? 'sidecarMode' : 'serviceMode'
  }

  return (
    <>
      <WebUIViewer ref={webRef} />
      <ControllerViewer ref={ctrlRef} />
      <ClashCoreViewer ref={coreRef} />
      <HeaderConfiguration ref={corsRef} />
      <BaseDialog
        open={uninstallOpen}
        title={t('settings.sections.proxyControl.actions.uninstallService')}
        okBtn={t('settings.sections.proxyControl.actions.uninstallService')}
        cancelBtn={t('shared.actions.cancel')}
        contentSx={{ width: { xs: 320, sm: 420 } }}
        onCancel={() => setUninstallOpen(false)}
        onClose={() => setUninstallOpen(false)}
        onOk={onUninstallService}
      >
        <Typography variant="body2">
          {t('settings.sections.proxyControl.tooltips.tunUnavailable')}
        </Typography>
      </BaseDialog>

      <SettingList>
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.clashCore"
          label={t('settings.sections.clash.form.fields.clashCore')}
          onClick={() => coreRef.current?.open()}
          value={version}
        />
        <SettingItem
          data-setting-target="home.components.systemInfo.fields.runningMode"
          label={t('home.components.systemInfo.fields.runningMode')}
          value={t(`home.components.systemInfo.badges.${runningModeKey()}`)}
        />
        <SettingItem
          data-setting-target="proxies.page.empty.actions.restartCore"
          label={t('proxies.page.empty.actions.restartCore')}
          action={{ label: t('shared.actions.restart'), run: onRestartCore }}
        />
        {isSidecarMode && (
          <SettingItem
            data-setting-target="settings.sections.proxyControl.actions.installService"
            label={t('settings.sections.proxyControl.actions.installService')}
            action={{
              label: t('settings.expert.actions.install'),
              run: onInstallService,
            }}
          />
        )}
        {runState.serviceUsable && (
          <SettingItem
            data-setting-target="service-uninstall"
            label={t('settings.sections.proxyControl.actions.uninstallService')}
            action={{
              label: t('settings.expert.actions.uninstall'),
              run: () => setUninstallOpen(true),
            }}
          />
        )}
      </SettingList>

      <SettingList>
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.external"
          label={t('settings.sections.clash.form.fields.external')}
          onClick={() => {
            ctrlRef.current?.open()
          }}
        />
        <SettingItem
          data-setting-target="settings.sections.externalCors.title"
          label={t('settings.sections.externalCors.title')}
          onClick={() => corsRef.current?.open()}
        />
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.webUI"
          onClick={() => webRef.current?.open()}
          label={t('settings.sections.clash.form.fields.webUI')}
        />
      </SettingList>

      <SettingList>
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.logLevel"
          label={t('settings.sections.clash.form.fields.logLevel')}
          secondary={t('settings.expert.logLevel')}
        >
          <GuardState
            value={logLevel === 'warn' ? 'warning' : (logLevel ?? 'info')}
            onCatch={onError}
            onFormat={(e: any) => e.target.value}
            onChange={(e) => onChangeData({ 'log-level': e })}
            onGuard={(e) => {
              setClashLog((pre) => ({
                ...pre!,
                logLevel: e.toUpperCase() as LogLevel,
              }))
              return patchClash({ 'log-level': e })
            }}
          >
            <Select size="small" sx={{ width: 100, '> div': { py: '7.5px' } }}>
              <MenuItem value="debug">
                {t('settings.sections.clash.form.options.logLevel.debug')}
              </MenuItem>
              <MenuItem value="info">
                {t('settings.sections.clash.form.options.logLevel.info')}
              </MenuItem>
              <MenuItem value="warning">
                {t('settings.sections.clash.form.options.logLevel.warning')}
              </MenuItem>
              <MenuItem value="error">
                {t('settings.sections.clash.form.options.logLevel.error')}
              </MenuItem>
              <MenuItem value="silent">
                {t('settings.sections.clash.form.options.logLevel.silent')}
              </MenuItem>
            </Select>
          </GuardState>
        </SettingItem>
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.unifiedDelay"
          label={t('settings.sections.clash.form.fields.unifiedDelay')}
          secondary={t('settings.expert.unifiedDelay')}
        >
          <GuardState
            value={unifiedDelay ?? false}
            valueProps="checked"
            onCatch={onError}
            onFormat={switchChangeValue}
            onChange={(e) => onChangeData({ 'unified-delay': e })}
            onGuard={(e) => patchClash({ 'unified-delay': e })}
          >
            <Switch edge="end" />
          </GuardState>
        </SettingItem>
        <VergeSwitchItem
          field="enable_builtin_enhanced"
          label="settings.modals.misc.fields.enableBuiltinEnhanced"
          tooltip="settings.modals.misc.tooltips.enableBuiltinEnhanced"
          defaultValue
        />
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.updateGeoData"
          action={{
            label: t('settings.expert.actions.update'),
            run: onUpdateGeo,
          }}
          label={t('settings.sections.clash.form.fields.updateGeoData')}
        />
      </SettingList>
    </>
  )
}
