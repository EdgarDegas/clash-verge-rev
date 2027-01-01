import {
  CheckCircleRounded,
  ErrorRounded,
  RadioButtonUncheckedRounded,
} from '@mui/icons-material'
import { Box, Link, Typography } from '@mui/material'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'

import { useClash } from '@/hooks/use-clash'
import { useIpForwarding } from '@/hooks/use-ip-forwarding'
import { useProfiles } from '@/hooks/use-profiles'
import { useVerge } from '@/hooks/use-verge'
import parseTraffic from '@/utils/parse-traffic'

import type {
  CheckState as State,
  useInternetCheck,
} from './use-internet-check'

const SOON_DAYS = 7

const Icon = ({ state }: { state: State }) => {
  if (state === 'ok')
    return <CheckCircleRounded color="success" sx={{ fontSize: 17 }} />
  if (state === 'bad')
    return <ErrorRounded color="error" sx={{ fontSize: 17 }} />
  return (
    <RadioButtonUncheckedRounded
      sx={{ fontSize: 17, color: 'text.secondary' }}
    />
  )
}

const useSourceCheck = () => {
  const { t } = useTranslation()
  const { current } = useProfiles()
  if (!current)
    return { state: 'bad' as State, text: t('home.now.checks.noSource') }
  const {
    total = 0,
    upload = 0,
    download = 0,
    expire = 0,
  } = current.extra ?? {}
  const left = total - upload - download
  const ends = expire ? dayjs(expire * 1000) : undefined
  if (total > 0 && left <= 0)
    return { state: 'bad' as State, text: t('home.now.checks.dataUsedUp') }
  if (ends?.isBefore(dayjs()))
    return { state: 'bad' as State, text: t('home.now.checks.expired') }
  if (ends?.isBefore(dayjs().add(SOON_DAYS, 'day')))
    return {
      state: 'ok' as State,
      text: t('home.now.checks.ends', { date: ends.format('YYYY-MM-DD') }),
    }
  return {
    state: 'ok' as State,
    text:
      total > 0
        ? t('home.now.checks.left', { amount: parseTraffic(left).join(' ') })
        : (current.name ?? ''),
  }
}

export const HealthChecks = ({
  running,
  internet,
}: {
  running: boolean
  internet: ReturnType<typeof useInternetCheck>
}) => {
  const { t } = useTranslation()
  const { verge } = useVerge()
  const { version } = useClash()
  const source = useSourceCheck()
  const tun = verge?.enable_tun_mode ?? false
  const { forwarding, change } = useIpForwarding()
  const shared = forwarding?.enabled ?? true

  const coverage = () => {
    if (!tun) return t('home.now.checks.onlyProxied')
    if (!shared) return t('home.now.checks.notShared')
    return running
      ? t('home.now.checks.everyDevice')
      : t('home.now.checks.waits')
  }

  const checks: {
    name: string
    state: State
    text: string
    action?: { label: string; run: () => void }
  }[] = [
    {
      name: t('home.now.checks.core'),
      state: running ? 'ok' : 'bad',
      text: running
        ? t('home.now.checks.running', { version })
        : t('home.now.checks.stopped'),
    },
    {
      name: t('home.now.checks.internet'),
      state: running ? internet.state : 'unknown',
      text: !running
        ? t('home.now.checks.waits')
        : internet.state === 'ok'
          ? t('home.now.checks.answers', { ms: internet.delay })
          : internet.state === 'bad'
            ? t('home.now.checks.noAnswer')
            : t('home.now.checks.checking'),
    },
    {
      name: t('home.now.checks.coverage'),
      state: running && tun && shared ? 'ok' : 'unknown',
      text: coverage(),
      action:
        tun && !shared
          ? { label: t('home.now.checks.share'), run: () => void change(true) }
          : undefined,
    },
    { name: t('home.now.checks.source'), ...source },
  ]

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' },
        gap: 2,
        pt: 1.75,
        borderTop: '1px solid var(--divider-color)',
      }}
    >
      {checks.map((check) => (
        <Box key={check.name} sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Icon state={check.state} />
            <Typography noWrap sx={{ fontSize: 14, fontWeight: 620 }}>
              {check.name}
            </Typography>
          </Box>
          <Typography color="textSecondary" sx={{ fontSize: 13 }}>
            {check.text}
          </Typography>
          {check.action && (
            <Link
              component="button"
              onClick={check.action.run}
              sx={{ fontSize: 13, fontWeight: 620 }}
            >
              {check.action.label}
            </Link>
          )}
        </Box>
      ))}
    </Box>
  )
}
