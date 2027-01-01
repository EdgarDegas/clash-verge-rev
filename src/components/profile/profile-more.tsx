import { FeaturedPlayListRounded } from '@mui/icons-material'
import { Badge, Box, Button, IconButton, Typography } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { OverflowMenu } from '@/components/base'
import { EditorViewer } from '@/components/profile/editor-viewer'
import { useEditorDocument } from '@/hooks/use-editor-document'
import { viewProfile, readProfileFile, saveProfileFile } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'

import { EnhanceHint } from './enhance-hint'
import { LogViewer } from './log-viewer'
import { ProfileBox } from './profile-box'

interface Props {
  logInfo?: [string, string][]
  id: 'Merge' | 'Script'
  onSave?: (prev?: string, curr?: string) => void
}

const EMPTY_LOG_INFO: [string, string][] = []

// Default global extend script content (mirrors `ITEM_SCRIPT` in
// src-tauri/src/utils/tmpl.rs).
const DEFAULT_SCRIPT = `// Define main function (script entry)

function main(config, profileName) {
  return config;
}
`

// profile enhanced item
export const ProfileMore = (props: Props) => {
  const { id, logInfo, onSave } = props

  const entries = logInfo ?? EMPTY_LOG_INFO
  const { t } = useTranslation()
  const [fileOpen, setFileOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)

  const loadDocument = useCallback(() => readProfileFile(id), [id])
  const document = useEditorDocument({
    open: fileOpen,
    load: loadDocument,
  })

  const onEditFile = () => {
    setFileOpen(true)
  }

  const onOpenFile = useLockFn(async () => {
    try {
      await mutate(() => viewProfile(id), {
        id: 'view-profile',
        errorNotice: false,
      })
    } catch (err) {
      showNotice.error(err)
    }
  })

  const hasError = entries.some(([level]) => level === 'exception')

  const globalTitles: Record<Props['id'], string> = {
    Merge: 'profiles.components.more.global.merge',
    Script: 'profiles.components.more.global.script',
  }

  const handleSave = useLockFn(async () => {
    const currentValue = document.value
    const result = await mutate(() => saveProfileFile(id, currentValue), {
      id: `save-profile-file:${id}`,
      errorNotice: false,
    })
    if (!(result.ok && result.value === true)) {
      await document.reload()
      return
    }
    onSave?.(document.savedValue, currentValue)
    document.markSaved(currentValue)
  })

  // document gets a fresh identity every render; setValue is the stable
  // useState setter, so the callback keys on it instead.
  const { setValue } = document
  const handleResetToDefault = useCallback(() => {
    setValue(DEFAULT_SCRIPT)
  }, [setValue])

  return (
    <>
      <ProfileBox
        sx={{ cursor: 'default', bgcolor: 'var(--fill-color)' }}
        onDoubleClick={onEditFile}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Typography
            component="h2"
            noWrap
            title={t(globalTitles[id])}
            sx={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600 }}
          >
            {t(globalTitles[id])}
          </Typography>

          {id === 'Script' && (
            <IconButton
              size="small"
              color={hasError ? 'error' : 'inherit'}
              title={t('profiles.modals.logViewer.title')}
              aria-label={t('profiles.modals.logViewer.title')}
              onClick={() => setLogOpen(true)}
            >
              <Badge color="error" variant="dot" invisible={!hasError}>
                <FeaturedPlayListRounded fontSize="inherit" />
              </Badge>
            </IconButton>
          )}
          <Button size="small" onClick={onEditFile}>
            {t('shared.actions.edit')}
          </Button>
          <OverflowMenu
            items={[
              {
                label: t('profiles.components.menu.openFile'),
                onClick: onOpenFile,
              },
            ]}
          />
        </Box>
      </ProfileBox>

      {fileOpen && (
        <EditorViewer
          open={true}
          title={t(globalTitles[id])}
          description={
            <EnhanceHint
              stage={id === 'Merge' ? 'globalMerge' : 'globalScript'}
            />
          }
          value={document.value}
          language={id === 'Merge' ? 'yaml' : 'javascript'}
          path={`profile-more:${id}.${id === 'Merge' ? 'yaml' : 'js'}`}
          loading={document.loading}
          dirty={document.dirty}
          onChange={document.setValue}
          onSave={handleSave}
          onResetToDefault={id === 'Script' ? handleResetToDefault : undefined}
          onClose={() => setFileOpen(false)}
        />
      )}
      {logOpen && (
        <LogViewer
          open={logOpen}
          logInfo={entries}
          onClose={() => setLogOpen(false)}
        />
      )}
    </>
  )
}
