import { TextField } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog } from '@/components/base'

import { useDeviceNames } from './flows'

export const RenameDialog = ({
  device,
  name,
  onClose,
}: {
  device: string
  name: string
  onClose: () => void
}) => {
  const { t } = useTranslation()
  const [, setNames] = useDeviceNames()
  const [value, setValue] = useState(name)

  const onSave = () => {
    setNames((previous) => {
      const next = { ...previous }
      if (value.trim()) next[device] = value.trim()
      else delete next[device]
      return next
    })
    onClose()
  }

  return (
    <BaseDialog
      open
      title={t('home.now.devices.rename')}
      okBtn={t('shared.actions.save')}
      cancelBtn={t('shared.actions.cancel')}
      contentSx={{ width: 320 }}
      onClose={onClose}
      onCancel={onClose}
      onOk={onSave}
    >
      <TextField
        autoFocus
        fullWidth
        size="small"
        label={t('home.now.devices.name')}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && onSave()}
        sx={{ mt: 1 }}
      />
    </BaseDialog>
  )
}
