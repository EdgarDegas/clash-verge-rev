import { Box, Button, Typography } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { useClash } from '@/hooks/use-clash'
import { getCoreStartupError, restartCore } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { useQuery } from '@/services/query-client'

/** Every core version the app can run knows this stack. */
const SAFE_STACK = 'gvisor'

/** What stopped the core and the ways back. */
export const CoreProblem = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { clash, patchClash, mutateClash } = useClash()
  const { data: failure } = useQuery({
    queryKey: ['getCoreStartupError'],
    queryFn: getCoreStartupError,
    refetchInterval: 5000,
  })

  const stack = clash?.tun?.stack
  const isStackProblem =
    !!stack &&
    stack.toLowerCase() !== SAFE_STACK &&
    /stack/i.test(failure?.detail ?? '')

  const onRestart = useLockFn(async () => {
    try {
      await mutate(() => restartCore(), {
        id: 'restart-core',
        successNotice: 'settings.feedback.notifications.clash.restartSuccess',
      })
    } catch {
      // The shared mutation boundary reports the failure.
    }
  })

  const onUseSafeStack = useLockFn(async () => {
    if (!clash) return
    try {
      const tun = { ...clash.tun, stack: SAFE_STACK }
      await patchClash({ tun })
      await mutateClash((old) => ({ ...old!, tun }), false)
    } catch (error) {
      showNotice.error(error)
      return
    }
    await onRestart()
  })

  return (
    <Box
      component="section"
      sx={{
        p: '20px 22px',
        borderRadius: '14px',
        bgcolor: 'var(--problem-color)',
        display: 'grid',
        gap: 1.5,
        justifyItems: 'start',
      }}
    >
      <Typography component="h2" sx={{ fontSize: 17, fontWeight: 680 }}>
        {isStackProblem
          ? t('home.now.problem.stackTitle', { stack })
          : t('home.now.problem.title')}
      </Typography>
      {failure?.detail && (
        <Box
          component="pre"
          sx={{
            m: 0,
            maxWidth: 1,
            maxHeight: 140,
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            fontSize: 13,
            userSelect: 'text',
          }}
        >
          {failure.detail}
        </Box>
      )}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {isStackProblem && (
          <Button variant="contained" onClick={onUseSafeStack}>
            {t('home.now.problem.useStack', { stack: SAFE_STACK })}
          </Button>
        )}
        <Button
          variant={isStackProblem ? 'outlined' : 'contained'}
          onClick={onRestart}
        >
          {t('proxies.page.empty.actions.restartCore')}
        </Button>
        <Button
          variant="outlined"
          onClick={() =>
            void navigate('/settings', { state: { category: 'recovery' } })
          }
        >
          {t('home.now.problem.goBack')}
        </Button>
      </Box>
    </Box>
  )
}
