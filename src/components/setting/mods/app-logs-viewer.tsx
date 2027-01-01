import {
  InputAdornment,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Select,
  TextField,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { forwardRef, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog, DialogRef } from '@/components/base'
import { useVerge } from '@/hooks/use-verge'
import { showNotice } from '@/services/notice-service'

import { useSettingDialog } from '../settings-search-context'

const APP_LOG_LEVEL_OPTIONS = [
  'trace',
  'debug',
  'info',
  'warn',
  'error',
  'silent',
].map((level) => ({
  value: level,
  label: level[0].toUpperCase() + level.slice(1).toLowerCase(),
}))

const buildInitialValues = (verge?: IVergeConfig | null) => ({
  appLogLevel: verge?.app_log_level ?? 'warn',
  appLogMaxSize: verge?.app_log_max_size ?? 128,
  appLogMaxCount: verge?.app_log_max_count ?? 8,
  autoLogClean: verge?.auto_log_clean || 0,
})

export const AppLogsViewer = forwardRef<DialogRef>((_, ref) => {
  const { t } = useTranslation()
  const { verge, patchVerge } = useVerge()

  const autoLogCleanOptions = useMemo(
    () => [
      {
        key: t('settings.modals.misc.options.autoLogClean.never'),
        value: 0,
      },
      {
        key: t('settings.modals.misc.options.autoLogClean.retainDays', {
          n: 1,
        }),
        value: 1,
      },
      {
        key: t('settings.modals.misc.options.autoLogClean.retainDays', {
          n: 7,
        }),
        value: 2,
      },
      {
        key: t('settings.modals.misc.options.autoLogClean.retainDays', {
          n: 30,
        }),
        value: 3,
      },
      {
        key: t('settings.modals.misc.options.autoLogClean.retainDays', {
          n: 90,
        }),
        value: 4,
      },
    ],
    [t],
  )

  const [open, setOpen] = useState(false)
  const [values, setValues] = useState(() => buildInitialValues(null))

  useSettingDialog(ref, 'app-logs-viewer', open, () => ({
    open: () => {
      setOpen(true)
      setValues(buildInitialValues(verge))
    },
    close: () => setOpen(false),
  }))

  const onSave = useLockFn(async () => {
    try {
      await patchVerge({
        app_log_level: values.appLogLevel,
        app_log_max_size: values.appLogMaxSize,
        app_log_max_count: values.appLogMaxCount,
        auto_log_clean: values.autoLogClean as any,
      })
      setOpen(false)
    } catch (err) {
      showNotice.error(err)
    }
  })

  return (
    <BaseDialog
      open={open}
      title={t('settings.modals.appLogs.title')}
      contentSx={{ width: 450 }}
      okBtn={t('shared.actions.save')}
      cancelBtn={t('shared.actions.cancel')}
      onClose={() => setOpen(false)}
      onCancel={() => setOpen(false)}
      onOk={onSave}
    >
      <span data-settings-dialog="app-logs-viewer" />
      <List>
        <ListItem
          data-setting-target="settings.modals.misc.fields.appLogLevel"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t('settings.modals.misc.fields.appLogLevel')}
          />
          <Select
            size="small"
            sx={{ width: 100, '> div': { py: '7.5px' } }}
            value={values.appLogLevel}
            onChange={(e) =>
              setValues((v) => ({
                ...v,
                appLogLevel: e.target.value as string,
              }))
            }
          >
            {APP_LOG_LEVEL_OPTIONS.map(({ value, label }) => (
              <MenuItem value={value} key={value}>
                {label}
              </MenuItem>
            ))}
          </Select>
        </ListItem>

        <ListItem
          data-setting-target="settings.modals.misc.fields.appLogMaxSize"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t('settings.modals.misc.fields.appLogMaxSize')}
            sx={{ maxWidth: 'fit-content' }}
          />
          <TextField
            autoComplete="new-password"
            size="small"
            type="number"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
            sx={{ width: 140, marginLeft: 'auto' }}
            value={values.appLogMaxSize}
            onChange={(e) =>
              setValues((v) => ({
                ...v,
                appLogMaxSize: Math.max(1, parseInt(e.target.value) || 128),
              }))
            }
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    {t('shared.units.kilobytes')}
                  </InputAdornment>
                ),
              },
            }}
          />
        </ListItem>

        <ListItem
          data-setting-target="settings.modals.misc.fields.appLogMaxCount"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t('settings.modals.misc.fields.appLogMaxCount')}
            sx={{ maxWidth: 'fit-content' }}
          />
          <TextField
            autoComplete="new-password"
            size="small"
            type="number"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
            sx={{ width: 140, marginLeft: 'auto' }}
            value={values.appLogMaxCount}
            onChange={(e) =>
              setValues((v) => ({
                ...v,
                appLogMaxCount: Math.max(1, parseInt(e.target.value) || 1),
              }))
            }
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    {t('shared.units.files')}
                  </InputAdornment>
                ),
              },
            }}
          />
        </ListItem>

        <ListItem
          data-setting-target="settings.modals.misc.fields.autoLogClean"
          sx={{ padding: '5px 2px' }}
        >
          <ListItemText
            primary={t('settings.modals.misc.fields.autoLogClean')}
          />
          <Select
            size="small"
            sx={{ width: 160, '> div': { py: '7.5px' } }}
            value={values.autoLogClean}
            onChange={(e) =>
              setValues((v) => ({
                ...v,
                autoLogClean: e.target.value as number,
              }))
            }
          >
            {/* 1: 1天, 2: 7天, 3: 30天, 4: 90天*/}
            {autoLogCleanOptions.map((i) => (
              <MenuItem key={i.value} value={i.value}>
                {i.key}
              </MenuItem>
            ))}
          </Select>
        </ListItem>
      </List>
    </BaseDialog>
  )
})
