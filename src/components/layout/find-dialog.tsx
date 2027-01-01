import { Box, Dialog, InputBase, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import {
  compareDevices,
  resolvePlace,
  THIS_MAC,
  useDeviceConnections,
  useDeviceNames,
} from '@/components/network/flows'
import { useNames } from '@/components/network/use-names'
import { searchSettings } from '@/components/setting/settings-catalog'
import { mainPages, morePages } from '@/pages/_navigation-meta'
import { useProxiesData, useRulesData } from '@/providers/app-data-context'
import getSystem from '@/utils/get-system'

const OS = getSystem()
const MAX_HITS = 40

interface Hit {
  key: string
  title: string
  kind: string
  path: string
  state?: unknown
}

/** One field for devices, routes, sites, pages and settings. */
export const FindDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const names = useNames()
  const [savedNames] = useDeviceNames()
  const { active } = useDeviceConnections()
  const { proxyView } = useProxiesData()
  const { rules = [] } = useRulesData()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)

  const text = query.trim().toLowerCase()
  const matches = (...values: string[]) =>
    values.some((value) => value.toLowerCase().includes(text))

  const devices: Hit[] = [
    ...new Set([
      THIS_MAC,
      ...Object.keys(savedNames),
      ...active.map((connection) => connection.device),
    ]),
  ]
    .sort(compareDevices)
    .filter((device) => matches(names.device(device), device))
    .map((device) => ({
      key: `device:${device}`,
      title: names.device(device),
      kind: t('home.now.find.device'),
      path: '/devices',
      state: { device },
    }))

  const routes: Hit[] = [...new Set(rules.map((rule) => rule.proxy))]
    .filter((route) => matches(names.route(route)))
    .map((route) => ({
      key: `route:${route}`,
      title: names.route(route),
      kind: t('home.now.find.route', {
        place: names.place(resolvePlace(proxyView, route)),
      }),
      path: '/routes',
      state: { route },
    }))

  const sites: Hit[] = text
    ? rules
        .filter((rule) => rule.payload && matches(rule.payload))
        .slice(0, 12)
        .map((rule) => ({
          key: `site:${rule.index}`,
          title: rule.payload,
          kind: t('home.now.find.site', { route: names.route(rule.proxy) }),
          path: '/routes',
          state: { route: rule.proxy },
        }))
    : []

  const pages: Hit[] = [...mainPages, ...morePages]
    .filter((page) => matches(t(page.label)))
    .map((page) => ({
      key: `page:${page.path}`,
      title: t(page.label),
      kind: t('home.now.find.page'),
      path: page.path,
    }))

  const settings = useMemo<Hit[]>(
    () =>
      searchSettings(
        query,
        OS,
        (key) => t(key),
        (key) => t(key, { lng: 'en' }),
      ).map((entry) => ({
        key: `setting:${entry.id}:${entry.dialog ?? entry.section}`,
        title: t(entry.name),
        kind:
          entry.path === entry.section
            ? t(entry.section)
            : `${t(entry.section)} / ${t(entry.path)}`,
        path: '/settings',
        state: { entry },
      })),
    [query, t],
  )

  const hits = [...devices, ...routes, ...pages, ...settings, ...sites].slice(
    0,
    MAX_HITS,
  )

  const open = (hit: Hit | undefined) => {
    if (!hit) return
    onClose()
    // A new state object each time, so opening the same hit twice works.
    void navigate(hit.path, { state: hit.state })
  }

  const move = (step: number) => {
    if (!hits.length) return
    const next = (selected + step + hits.length) % hits.length
    setSelected(next)
    document
      .getElementById(`find-hit-${next}`)
      ?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <Dialog
      open
      onClose={onClose}
      transitionDuration={0}
      sx={{ '& .MuiDialog-container': { alignItems: 'flex-start' } }}
      slotProps={{
        paper: {
          'aria-label': t('home.now.find.button'),
          sx: {
            mt: '64px',
            width: 'min(560px, 94vw)',
            maxWidth: 'none',
            borderRadius: '14px',
            p: 1.25,
          },
        },
      }}
    >
      <InputBase
        autoFocus
        fullWidth
        value={query}
        placeholder={t('home.now.find.placeholder')}
        inputProps={{
          role: 'combobox',
          'aria-expanded': true,
          'aria-controls': 'find-hits',
          'aria-activedescendant': hits.length
            ? `find-hit-${selected}`
            : undefined,
          'aria-label': t('home.now.find.placeholder'),
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setSelected(0)
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Enter') open(hits[selected])
          else if (event.key === 'ArrowDown') move(1)
          else if (event.key === 'ArrowUp') move(-1)
          else return
          event.preventDefault()
        }}
        sx={{
          px: 1.75,
          height: 44,
          fontSize: 16,
          flexShrink: 0,
          borderRadius: '10px',
          bgcolor: 'var(--fill-color)',
        }}
      />
      <Box
        id="find-hits"
        role="listbox"
        sx={{ mt: 1, maxHeight: '56vh', overflowY: 'auto' }}
      >
        {hits.map((hit, index) => (
          <Box
            key={hit.key}
            id={`find-hit-${index}`}
            role="option"
            aria-selected={index === selected}
            onMouseMove={() => setSelected(index)}
            onClick={() => open(hit)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              px: 1.75,
              minHeight: 42,
              borderRadius: '9px',
              cursor: 'pointer',
              bgcolor: index === selected ? 'var(--fill-color)' : undefined,
            }}
          >
            <Typography
              noWrap
              sx={{ flex: '1 1 auto', fontSize: 14, fontWeight: 620 }}
            >
              {hit.title}
            </Typography>
            <Typography
              noWrap
              color="textSecondary"
              sx={{ flex: '0 1 auto', fontSize: 13 }}
            >
              {hit.kind}
            </Typography>
          </Box>
        ))}
        {hits.length === 0 && (
          <Typography color="textSecondary" sx={{ p: 1.75 }}>
            {t('home.now.find.empty')}
          </Typography>
        )}
      </Box>
    </Dialog>
  )
}
