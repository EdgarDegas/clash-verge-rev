import {
  InputAdornment,
  List,
  ListItem,
  ListItemText,
  TextField,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { forwardRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog, DialogRef, Switch } from '@/components/base'
import { useVerge } from '@/hooks/use-verge'
import { showNotice } from '@/services/notice-service'

import { useSettingDialog } from '../settings-search-context'

const buildInitialValues = (verge?: IVergeConfig | null) => ({
  defaultLatencyTest: verge?.default_latency_test || '',
  defaultLatencyTimeout: verge?.default_latency_timeout || 10000,
  enableAutoDelayDetection: verge?.enable_auto_delay_detection ?? false,
  autoDelayDetectionIntervalMinutes:
    verge?.auto_delay_detection_interval_minutes ?? 5,
})

export const LatencyViewer = forwardRef<DialogRef>((_, ref) => {
  const { t } = useTranslation()
  const { verge, patchVerge } = useVerge()

  const [open, setOpen] = useState(false)
  const [values, setValues] = useState(() => buildInitialValues(null))

  useSettingDialog(ref, 'latency-viewer', open, () => ({
    open: () => {
      setOpen(true)
      setValues(buildInitialValues(verge))
    },
    close: () => setOpen(false),
  }))

  const onSave = useLockFn(async () => {
    try {
      await patchVerge({
        default_latency_test: values.defaultLatencyTest,
        default_latency_timeout: values.defaultLatencyTimeout,
        enable_auto_delay_detection: values.enableAutoDelayDetection,
        auto_delay_detection_interval_minutes:
          values.autoDelayDetectionIntervalMinutes,
      })
      setOpen(false)
    } catch (err) {
      showNotice.error(err)
    }
  })

  return (
    <BaseDialog
      open={open}
      title={t('settings.modals.latency.title')}
      contentSx={{ width: 450 }}
      okBtn={t('shared.actions.save')}
      cancelBtn={t('shared.actions.cancel')}
      onClose={() => setOpen(false)}
      onCancel={() => setOpen(false)}
      onOk={onSave}
    >
      <span data-settings-dialog="latency-viewer" />
      <List>
        <ListItem
          data-setting-target="settings.modals.misc.fields.defaultLatencyTest"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t('settings.modals.misc.fields.defaultLatencyTest')}
            secondary={t('settings.modals.misc.tooltips.defaultLatencyTest')}
            sx={{ pr: 2 }}
          />
          <TextField
            autoComplete="new-password"
            size="small"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
            sx={{ width: 250, marginLeft: 'auto' }}
            value={values.defaultLatencyTest}
            placeholder="http://cp.cloudflare.com/generate_204"
            onChange={(e) =>
              setValues((v) => ({ ...v, defaultLatencyTest: e.target.value }))
            }
          />
        </ListItem>

        <ListItem
          data-setting-target="settings.modals.misc.fields.defaultLatencyTimeout"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t('settings.modals.misc.fields.defaultLatencyTimeout')}
          />
          <TextField
            autoComplete="new-password"
            size="small"
            type="number"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
            sx={{ width: 250 }}
            value={values.defaultLatencyTimeout}
            placeholder="10000"
            onChange={(e) =>
              setValues((v) => ({
                ...v,
                defaultLatencyTimeout: parseInt(e.target.value),
              }))
            }
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    {t('shared.units.milliseconds')}
                  </InputAdornment>
                ),
              },
            }}
          />
        </ListItem>

        <ListItem
          data-setting-target="settings.modals.misc.fields.autoDelayDetection"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t('settings.modals.misc.fields.autoDelayDetection')}
            secondary={t('settings.modals.misc.tooltips.autoDelayDetection')}
            sx={{ pr: 2 }}
          />
          <Switch
            edge="end"
            checked={values.enableAutoDelayDetection}
            onChange={(_, c) =>
              setValues((v) => ({ ...v, enableAutoDelayDetection: c }))
            }
            sx={{ marginLeft: 'auto' }}
          />
        </ListItem>

        <ListItem
          data-setting-target="settings.modals.misc.fields.autoDelayDetectionInterval"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t(
              'settings.modals.misc.fields.autoDelayDetectionInterval',
            )}
            sx={{ maxWidth: 'fit-content' }}
          />
          <TextField
            autoComplete="new-password"
            size="small"
            type="number"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
            sx={{ width: 160, marginLeft: 'auto' }}
            value={values.autoDelayDetectionIntervalMinutes}
            disabled={!values.enableAutoDelayDetection}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10)
              const intervalMinutes =
                Number.isFinite(parsed) && parsed > 0 ? parsed : 1
              setValues((v) => ({
                ...v,
                autoDelayDetectionIntervalMinutes: intervalMinutes,
              }))
            }}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    {t('shared.units.minutes')}
                  </InputAdornment>
                ),
              },
            }}
          />
        </ListItem>
      </List>
    </BaseDialog>
  )
})
