import { Button, Typography } from '@mui/material'
import { useLockFn } from 'ahooks'
import dayjs from 'dayjs'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog, DialogRef } from '@/components/base'
import { ListRow } from '@/components/network/list-row'
import {
  createLocalBackup,
  listLocalBackup,
  restartApp,
  restoreLocalBackup,
} from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { useQuery } from '@/services/query-client'

import { BackupViewer } from './mods/backup-viewer'
import { SettingItem, SettingList } from './mods/setting-comp'

const RESTART_DELAY_MS = 1000

/** Saved settings to return to after a change goes wrong. */
export const SettingRecovery = () => {
  const { t } = useTranslation()
  const backupRef = useRef<DialogRef>(null)
  const [restoring, setRestoring] = useState<string | null>(null)
  const [restarting, setRestarting] = useState(false)
  const { data: backups = [], refetch } = useQuery({
    queryKey: ['listLocalBackup'],
    queryFn: listLocalBackup,
  })
  const saved = [...backups].sort((a, b) =>
    b.last_modified.localeCompare(a.last_modified),
  )
  const timeOf = (value: string) => dayjs(value).format('YYYY-MM-DD HH:mm')
  const target = saved.find(({ filename }) => filename === restoring)

  const onSaveNow = useLockFn(async () => {
    try {
      await mutate(() => createLocalBackup(), {
        id: 'create-local-backup',
        errorNotice: false,
        successNotice: 'settings.modals.backup.messages.localBackupCreated',
      })
      await refetch()
    } catch (error) {
      showNotice.error(error)
    }
  })

  const onRestore = useLockFn(async () => {
    if (!restoring) return
    try {
      await mutate(() => restoreLocalBackup(restoring), {
        id: 'restore-local-backup',
        errorNotice: false,
      })
      setRestoring(null)
      setRestarting(true)
      showNotice.success('settings.modals.backup.messages.restoreSuccess')
      window.setTimeout(() => {
        void mutate(() => restartApp(), {
          id: 'restart-app',
          errorNotice: false,
        }).catch((error: unknown) => {
          setRestarting(false)
          showNotice.error(error)
        })
      }, RESTART_DELAY_MS)
    } catch (error) {
      showNotice.error(error)
    }
  })

  return (
    <>
      <BackupViewer ref={backupRef} />
      <div>
        <Typography color="textSecondary" sx={{ mb: 1.5 }}>
          {t('home.now.recovery.intro')}
        </Typography>
        <Button variant="contained" onClick={onSaveNow}>
          {t('home.now.recovery.saveNow')}
        </Button>
      </div>
      <div>
        {saved.map(({ filename, last_modified }) => (
          <ListRow
            key={filename}
            lined
            title={timeOf(last_modified)}
            secondary={dayjs(last_modified).fromNow()}
            end={
              <Button
                size="small"
                variant="outlined"
                disabled={restarting}
                onClick={() => setRestoring(filename)}
              >
                {t('home.now.recovery.goBack')}
              </Button>
            }
          />
        ))}
        {saved.length === 0 && (
          <Typography color="textSecondary">
            {t('home.now.recovery.empty')}
          </Typography>
        )}
      </div>
      <SettingList>
        <SettingItem
          data-setting-target="settings.components.verge.advanced.fields.backupSetting"
          onClick={() => backupRef.current?.open()}
          label={t('settings.components.verge.advanced.fields.backupSetting')}
        />
      </SettingList>
      <BaseDialog
        open={!!target}
        title={t('home.now.recovery.confirmTitle')}
        okBtn={t('home.now.recovery.goBack')}
        cancelBtn={t('shared.actions.cancel')}
        contentSx={{ width: { xs: 320, sm: 420 } }}
        onCancel={() => setRestoring(null)}
        onClose={() => setRestoring(null)}
        onOk={onRestore}
      >
        <Typography variant="body2">
          {t('home.now.recovery.confirmText', {
            time: target ? timeOf(target.last_modified) : '',
          })}
        </Typography>
      </BaseDialog>
    </>
  )
}
