import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { DialogRef, Switch, switchChangeValue } from '@/components/base'
import { useClash } from '@/hooks/use-clash'
import { useDisplayedMixedPort } from '@/hooks/use-displayed-mixed-port'
import { useDnsOverride } from '@/hooks/use-dns-override'
import { useSystemProxyState } from '@/hooks/use-system-proxy-state'
import { useSystemState } from '@/hooks/use-system-state'
import { useVerge } from '@/hooks/use-verge'
import { invoke_uwp_tool } from '@/services/cmds'
import { showNotice } from '@/services/notice-service'
import getSystem from '@/utils/get-system'

import { ClashPortViewer } from './mods/clash-port-viewer'
import { DnsViewer } from './mods/dns-viewer'
import { GuardState } from './mods/guard-state'
import { LatencyViewer } from './mods/latency-viewer'
import { NetworkInterfaceViewer } from './mods/network-interface-viewer'
import { SettingItem, SettingList } from './mods/setting-comp'
import { SysproxyViewer } from './mods/sysproxy-viewer'
import { TunViewer } from './mods/tun-viewer'
import { TunnelsViewer } from './mods/tunnels-viewer'
import { VergeSwitchItem } from './mods/verge-switch-item'

const isWIN = getSystem() === 'windows'

const onError = (err: Error) => {
  showNotice.error(err)
}

export const SettingNetwork = () => {
  const { t } = useTranslation()
  const { clash, mutateClash, patchClash } = useClash()
  const { verge } = useVerge()
  const { isTunModeAvailable } = useSystemState()
  const { indicator: systemProxy } = useSystemProxyState()
  const { enabled: dnsEnabled } = useDnsOverride()
  const tunOn = (verge?.enable_tun_mode ?? false) && isTunModeAvailable
  const displayedMixedPort = useDisplayedMixedPort()
  const { ipv6, 'allow-lan': allowLan } = clash ?? {}

  const tunRef = useRef<DialogRef>(null)
  const sysproxyRef = useRef<DialogRef>(null)
  const portRef = useRef<DialogRef>(null)
  const networkRef = useRef<DialogRef>(null)
  const dnsRef = useRef<DialogRef>(null)
  const tunnelRef = useRef<DialogRef>(null)
  const latencyRef = useRef<DialogRef>(null)

  const onChangeData = (patch: Partial<IConfigData>) => {
    mutateClash((old) => ({ ...old!, ...patch }), false)
  }

  return (
    <>
      <ClashPortViewer ref={portRef} />
      <NetworkInterfaceViewer ref={networkRef} />
      <DnsViewer ref={dnsRef} />
      <TunnelsViewer ref={tunnelRef} />
      <LatencyViewer ref={latencyRef} />
      <TunViewer ref={tunRef} />
      <SysproxyViewer ref={sysproxyRef} />

      <SettingList title={t('settings.expert.groups.ways')}>
        <SettingItem
          data-setting-target="settings.sections.system.toggles.tunMode"
          label={t('settings.sections.proxyControl.fields.tunMode')}
          secondary={t(
            isTunModeAvailable
              ? 'settings.expert.tun'
              : 'settings.sections.proxyControl.tooltips.tunUnavailable',
          )}
          value={t(`shared.statuses.${tunOn ? 'enabled' : 'disabled'}`)}
          onClick={() => tunRef.current?.open()}
        />
        <SettingItem
          data-setting-target="settings.sections.system.toggles.systemProxy"
          label={t('settings.sections.proxyControl.fields.systemProxy')}
          secondary={t('settings.expert.systemProxy')}
          value={t(`shared.statuses.${systemProxy ? 'enabled' : 'disabled'}`)}
          onClick={() => sysproxyRef.current?.open()}
        />
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.portConfig"
          label={t('settings.sections.clash.form.fields.portConfig')}
          secondary={t('settings.expert.ports')}
          value={displayedMixedPort}
          onClick={() => portRef.current?.open()}
        />
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.allowLan"
          label={t('settings.sections.clash.form.fields.allowLan')}
          secondary={t('settings.expert.allowLan')}
        >
          <GuardState
            value={allowLan ?? false}
            valueProps="checked"
            onCatch={onError}
            onFormat={switchChangeValue}
            onChange={(e) => onChangeData({ 'allow-lan': e })}
            onGuard={(e) => patchClash({ 'allow-lan': e })}
          >
            <Switch edge="end" />
          </GuardState>
        </SettingItem>
      </SettingList>

      <SettingList title={t('settings.expert.groups.addresses')}>
        <SettingItem
          data-setting-target="dns-overwrite-row"
          label={t('settings.modals.dns.dialog.title')}
          secondary={t('settings.expert.dns')}
          value={t(`shared.statuses.${dnsEnabled ? 'enabled' : 'disabled'}`)}
          onClick={() => dnsRef.current?.open()}
        />
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.ipv6"
          label={t('settings.sections.clash.form.fields.ipv6')}
        >
          <GuardState
            value={ipv6 ?? false}
            valueProps="checked"
            onCatch={onError}
            onFormat={switchChangeValue}
            onChange={(e) => onChangeData({ ipv6: e })}
            onGuard={(e) => patchClash({ ipv6: e })}
          >
            <Switch edge="end" />
          </GuardState>
        </SettingItem>
        <SettingItem
          data-setting-target="settings.modals.networkInterface.title"
          label={t('settings.modals.networkInterface.title')}
          secondary={t('settings.expert.interfaces')}
          onClick={() => networkRef.current?.open()}
        />
        <SettingItem
          data-setting-target="settings.sections.clash.form.fields.tunnels.title"
          label={t('settings.sections.clash.form.fields.tunnels.title')}
          secondary={t('settings.expert.tunnels')}
          onClick={() => tunnelRef.current?.open()}
        />
        {isWIN && (
          <SettingItem
            data-setting-target="settings.sections.clash.form.fields.openUwpTool"
            onClick={invoke_uwp_tool}
            label={t('settings.sections.clash.form.fields.openUwpTool')}
            secondary={t('settings.sections.clash.form.tooltips.openUwpTool')}
          />
        )}
      </SettingList>

      <SettingList title={t('settings.expert.groups.places')}>
        <SettingItem
          data-setting-target="settings.modals.latency.title"
          label={t('settings.modals.latency.title')}
          secondary={t('settings.expert.latency')}
          onClick={() => latencyRef.current?.open()}
        />
        <VergeSwitchItem
          field="auto_close_connection"
          label="settings.modals.misc.fields.autoCloseConnections"
          tooltip="settings.modals.misc.tooltips.autoCloseConnections"
          defaultValue
        />
        <VergeSwitchItem
          field="auto_switch_selector_group"
          label="settings.modals.misc.fields.autoSwitchSelectorGroup"
          tooltip="settings.modals.misc.tooltips.autoSwitchSelectorGroup"
          defaultValue
        />
      </SettingList>
    </>
  )
}
