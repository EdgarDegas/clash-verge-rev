import { Button, Menu, MenuItem } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useVerge } from '@/hooks/use-verge'
import { copyClashEnv } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'

import { SettingItem } from './mods/setting-comp'

const SHELLS = [
  { value: 'bash', label: 'Bash' },
  { value: 'fish', label: 'Fish' },
  { value: 'nushell', label: 'Nushell' },
  { value: 'cmd', label: 'CMD' },
  { value: 'powershell', label: 'PowerShell' },
]

/** Copies the commands that make a terminal use the proxy. */
export const CopyEnvItem = () => {
  const { t } = useTranslation()
  const { patchVerge } = useVerge()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  const onCopy = async (shell: string) => {
    setAnchor(null)
    try {
      await patchVerge({ env_type: shell })
      await mutate(copyClashEnv, {
        id: 'copy-clash-env',
        errorNotice: false,
        onFulfilled: () =>
          showNotice.success(
            'shared.feedback.notifications.common.copySuccess',
            1000,
          ),
      })
    } catch (error) {
      showNotice.error(error)
    }
  }

  return (
    <SettingItem
      data-setting-target="settings.components.verge.basic.fields.copyEnvType"
      label={t('settings.components.verge.basic.fields.copyEnvType')}
      secondary={t('settings.expert.copyEnv')}
    >
      <Button
        size="small"
        variant="outlined"
        aria-haspopup="menu"
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {t('settings.expert.actions.copy')}
      </Button>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
      >
        {SHELLS.map(({ value, label }) => (
          <MenuItem key={value} onClick={() => onCopy(value)}>
            {label}
          </MenuItem>
        ))}
      </Menu>
    </SettingItem>
  )
}
