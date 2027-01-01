import {
  Box,
  Button,
  Drawer,
  InputBase,
  Snackbar,
  Typography,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { useCallback, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useGroupDelays } from '@/hooks/use-group-delays'
import { useVerge } from '@/hooks/use-verge'
import { useAppRefreshers, useProxiesData } from '@/providers/app-data-context'
import { switchProxyNode } from '@/services/cmds'
import delayManager, { type DelaySnapshot } from '@/services/delay'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import {
  isInteractableMember,
  resolveMember,
  type InteractableProxyMember,
  type ProxyGroupView,
  type ProxyViewV1,
} from '@/types/proxy-view'
import { classifyDelay, DEFAULT_DELAY_TIMEOUT } from '@/utils/delay'

import { findRouteGroup, resolvePlace } from './flows'
import { ListRow } from './list-row'
import { PlacePickerContext } from './place-picker-context'
import { useNames } from './use-names'

/** Below this many places a filter field is only in the way. */
const FILTER_FROM = 12
/** A bar this long means a slow place. */
const SLOW_MS = 600

const Delay = ({ delay, timeout }: { delay: number; timeout: number }) => {
  const { t } = useTranslation()
  const state = classifyDelay(delay, timeout)
  if (state === 'untested') return null
  if (state === 'testing')
    return (
      <Typography variant="body2" color="textSecondary">
        {t('home.components.currentProxy.status.testing')}
      </Typography>
    )
  if (state !== 'measured')
    return (
      <Typography variant="body2" color="error">
        {t('home.now.places.noAnswer')}
      </Typography>
    )
  return (
    <>
      <Box
        aria-hidden
        sx={{
          width: 56,
          height: 6,
          borderRadius: 3,
          overflow: 'hidden',
          bgcolor: 'action.selected',
        }}
      >
        <Box
          sx={{
            height: 1,
            width: `${Math.min(100, (delay / SLOW_MS) * 100)}%`,
            bgcolor: 'text.secondary',
          }}
        />
      </Box>
      <Typography
        variant="body2"
        sx={{ width: 58, textAlign: 'end', fontWeight: 600 }}
      >
        {delay} ms
      </Typography>
    </>
  )
}

const Sheet = ({
  view,
  group,
  onPick,
  onClose,
}: {
  view: ProxyViewV1
  group: ProxyGroupView
  onPick: (name: string) => void
  onClose: () => void
}) => {
  const { t } = useTranslation()
  const names = useNames()
  const { verge } = useVerge()
  const { refreshProxy } = useAppRefreshers()
  const [filter, setFilter] = useState('')
  const timeout = verge?.default_latency_timeout || DEFAULT_DELAY_TIMEOUT
  const delays = useGroupDelays(group.name, undefined, true) as DelaySnapshot

  const members = group.members
    .map((ref) => resolveMember(view, ref))
    .filter(isInteractableMember)
  const shown = members.filter((member) =>
    names
      .place(member.ref.name)
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  )

  const onTest = useLockFn(async () => {
    try {
      await delayManager.checkListDelay(members, group.name, timeout)
    } catch (error) {
      showNotice.error(error)
    } finally {
      void refreshProxy()
    }
  })

  const secondaryOf = (member: InteractableProxyMember) => {
    if (member.kind === 'group')
      return t('home.now.places.nowUses', {
        place: names.place(resolvePlace(view, member.ref.name)),
      })
    return member.ref.name === 'DIRECT'
      ? t('home.now.places.noProxy')
      : undefined
  }

  return (
    <>
      <Box
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1,
          p: '20px 20px 12px',
          bgcolor: 'background.paper',
        }}
      >
        <Typography
          component="h2"
          sx={{ fontSize: 21, fontWeight: 700, lineHeight: 1.2, mb: 1.5 }}
        >
          {t('home.now.places.title', { route: names.route(group.name) })}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" onClick={onTest}>
            {t('home.now.places.test')}
          </Button>
          <Button variant="outlined" onClick={onClose}>
            {t('shared.actions.close')}
          </Button>
        </Box>
        {members.length >= FILTER_FROM && (
          <InputBase
            fullWidth
            value={filter}
            placeholder={t('home.now.places.filter')}
            inputProps={{ 'aria-label': t('home.now.places.filter') }}
            onChange={(event) => setFilter(event.target.value)}
            sx={{
              mt: 1.5,
              px: 1.5,
              height: 38,
              borderRadius: '10px',
              bgcolor: 'var(--fill-color)',
            }}
          />
        )}
      </Box>
      <Box sx={{ px: 1, pb: 2 }}>
        {shown.map((member) => (
          <ListRow
            key={`${member.kind}:${member.ref.name}`}
            selected={member.ref.name === group.now}
            title={names.place(member.ref.name)}
            secondary={secondaryOf(member)}
            end={<Delay delay={delays.of(member)} timeout={timeout} />}
            onClick={() => onPick(member.ref.name)}
          />
        ))}
        {shown.length === 0 && (
          <Typography color="textSecondary" sx={{ p: 1.5 }}>
            {t('home.now.find.empty')}
          </Typography>
        )}
      </Box>
    </>
  )
}

interface Change {
  route: string
  from: string
  to: string
}

export const PlacePickerProvider = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation()
  const names = useNames()
  const { proxyView } = useProxiesData()
  const { refreshProxy } = useAppRefreshers()
  const [route, setRoute] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [change, setChange] = useState<Change | null>(null)
  const [changeOpen, setChangeOpen] = useState(false)

  const group = route ? findRouteGroup(proxyView, route) : undefined

  const openPicker = useCallback((name: string) => {
    setRoute(name)
    setOpen(true)
  }, [])

  const send = async (name: string, place: string, unfix = false) => {
    await mutate(() => switchProxyNode(name, place, unfix), {
      id: `select-proxy-node:${name}`,
      errorNotice: false,
    })
    void refreshProxy()
  }

  const onPick = useLockFn(async (place: string) => {
    if (!group) return
    const from = group.now ?? ''
    setOpen(false)
    // Choosing the pinned place of an automatic group returns it to automatic.
    const unfix = group.fixed === place
    if (place === from && !unfix) return
    try {
      await send(group.name, place, unfix)
      setChange({ route: group.name, from, to: place })
      setChangeOpen(true)
    } catch (error) {
      showNotice.error(error)
    }
  })

  const onUndo = useLockFn(async () => {
    setChangeOpen(false)
    if (!change?.from) return
    try {
      await send(change.route, change.from)
    } catch (error) {
      showNotice.error(error)
    }
  })

  return (
    <PlacePickerContext value={openPicker}>
      {children}
      <Drawer
        anchor="right"
        open={open && !!group}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { sx: { width: 'min(390px, 94vw)' } } }}
      >
        {proxyView && group && (
          <Sheet
            key={group.name}
            view={proxyView}
            group={group}
            onPick={onPick}
            onClose={() => setOpen(false)}
          />
        )}
      </Drawer>
      <Snackbar
        open={changeOpen}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== 'clickaway' && setChangeOpen(false)}
        message={
          change &&
          t('home.now.places.changed', {
            route: names.route(change.route),
            place: names.place(change.to),
          })
        }
        action={
          <Button
            onClick={onUndo}
            sx={{
              color: 'inherit',
              fontWeight: 700,
              textDecoration: 'underline',
            }}
          >
            {t('home.now.places.undo')}
          </Button>
        }
      />
    </PlacePickerContext>
  )
}
