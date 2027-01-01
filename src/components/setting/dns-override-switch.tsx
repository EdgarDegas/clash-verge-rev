import { Typography } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog, Switch } from '@/components/base'
import { useClash } from '@/hooks/use-clash'
import { useDnsOverride } from '@/hooks/use-dns-override'
import { useVerge } from '@/hooks/use-verge'
import { setDnsOverride } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'

import { SettingItem } from './mods/setting-comp'

/** Replaces the DNS settings of the source in use. */
export const DnsOverrideSwitch = () => {
  const { t } = useTranslation()
  const { mutateClash } = useClash()
  const { mutateVerge } = useVerge()
  const { enabled, profileUid: currentUid } = useDnsOverride()
  const [confirmation, setConfirmation] = useState<{
    profileUid: string
    source: string
  } | null>(null)
  const [updating, setUpdating] = useState(false)

  const change = useLockFn(
    async (enable: boolean, source?: string, profileUid = currentUid) => {
      if (!profileUid) return
      setUpdating(true)
      try {
        const result = await mutate(
          () => setDnsOverride(profileUid, enable, source),
          { id: 'set-dns-override', errorNotice: false },
        )
        if (!result.ok) return
        const outcome = result.value
        setConfirmation(
          outcome.status === 'confirmation_required'
            ? { profileUid, source: outcome.source }
            : null,
        )
        mutateVerge()
        mutateClash()
      } catch (error) {
        showNotice.error(error)
      } finally {
        setUpdating(false)
      }
    },
  )

  const close = () => {
    if (!updating) setConfirmation(null)
  }

  return (
    <>
      <SettingItem
        data-setting-target="settings.sections.clash.form.fields.dnsOverwrite"
        label={t('settings.sections.clash.form.fields.dnsOverwrite')}
        secondary={t('settings.expert.dnsOverride')}
      >
        <Switch
          edge="end"
          checked={enabled}
          disabled={!currentUid || updating || confirmation !== null}
          onChange={(_, checked) => change(checked)}
        />
      </SettingItem>
      <BaseDialog
        open={confirmation !== null}
        title={t('settings.modals.dns.protection.title')}
        okBtn={t('settings.modals.dns.protection.enableAnyway')}
        cancelBtn={t('settings.modals.dns.protection.keepDisabled')}
        contentSx={{ width: { xs: 320, sm: 420 } }}
        loading={updating}
        disableCancel={updating}
        onCancel={close}
        onClose={close}
        onOk={() => {
          if (confirmation)
            void change(true, confirmation.source, confirmation.profileUid)
        }}
      >
        <Typography variant="body2">
          {t('settings.modals.dns.protection.message')}
        </Typography>
      </BaseDialog>
    </>
  )
}
