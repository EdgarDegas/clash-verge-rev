import {
  Box,
  Button,
  CircularProgress,
  InputBase,
  Typography,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import type { Rule } from 'tauri-plugin-mihomo-api'

import { BasePage, SplitView } from '@/components/base'
import {
  findRouteGroup,
  latencyOf,
  resolvePlace,
} from '@/components/network/flows'
import { ListRow } from '@/components/network/list-row'
import { usePlacePicker } from '@/components/network/place-picker-context'
import {
  lookUpSite,
  parseSite,
  type SiteRoute,
} from '@/components/network/site-lookup'
import { useNames } from '@/components/network/use-names'
import {
  useAppRefreshers,
  useProxiesData,
  useRulesData,
} from '@/providers/app-data-context'
import { showNotice } from '@/services/notice-service'

const MAX_RULES = 100
const typeOf = (rule: Rule) => String(rule.type)
const isCatchAll = (rule: Rule) => typeOf(rule).toLowerCase() === 'match'

const SiteLookup = ({ onFound }: { onFound: (route: string) => void }) => {
  const { t } = useTranslation()
  const names = useNames()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<
    { site: string; match: SiteRoute | undefined } | undefined
  >()
  const site = parseSite(text)

  const onLookUp = useLockFn(async () => {
    if (!site) return
    setBusy(true)
    setResult(undefined)
    try {
      const match = await lookUpSite(site)
      setResult({ site, match })
      if (match) onFound(match.route)
    } catch (error) {
      showNotice.error(error)
    } finally {
      setBusy(false)
    }
  })

  return (
    <Box sx={{ mb: 2.5 }}>
      <Box
        component="form"
        onSubmit={(event) => {
          event.preventDefault()
          void onLookUp()
        }}
        sx={{ display: 'flex', gap: 1, maxWidth: 560 }}
      >
        <InputBase
          fullWidth
          value={text}
          placeholder={t('home.now.routes.lookupPlaceholder')}
          inputProps={{ 'aria-label': t('home.now.routes.lookupLabel') }}
          onChange={(event) => setText(event.target.value)}
          sx={{
            px: 1.5,
            height: 40,
            borderRadius: '10px',
            bgcolor: 'var(--fill-color)',
          }}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={!site || busy}
          sx={{ flexShrink: 0 }}
        >
          {t('home.now.routes.lookup')}
        </Button>
      </Box>
      {(busy || result) && (
        <Box
          role="status"
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            mt: 1.25,
            fontSize: 15,
          }}
        >
          {busy && <CircularProgress size={16} color="inherit" />}
          {result?.match && (
            <>
              <span>{result.site}</span>
              <Box component="span" sx={{ color: 'text.secondary' }}>
                →
              </Box>
              <b>{names.route(result.match.route)}</b>
              {result.match.place !== result.match.route && (
                <>
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    →
                  </Box>
                  <b>{names.place(result.match.place)}</b>
                </>
              )}
            </>
          )}
          {result && !result.match && (
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {t('home.now.routes.lookupFailed', { site: result.site })}
            </Box>
          )}
        </Box>
      )}
    </Box>
  )
}

const RoutesPage = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const names = useNames()
  const pickPlace = usePlacePicker()
  const { proxyView } = useProxiesData()
  const { rules = [] } = useRulesData()
  const { refreshRules } = useAppRefreshers()
  const [chosen, setChosen] = useState<string | null>(
    () => (location.state as { route?: string } | null)?.route ?? null,
  )

  useEffect(() => {
    void refreshRules()
  }, [refreshRules])

  // A route is whatever a rule sends traffic to, in the order the core reads them.
  const byRoute = useMemo(() => {
    const map = new Map<string, typeof rules>()
    for (const rule of rules) {
      const list = map.get(rule.proxy)
      if (list) list.push(rule)
      else map.set(rule.proxy, [rule])
    }
    return map
  }, [rules])
  const routes = [...byRoute.keys()]
  const selected = chosen ?? routes[0]
  const selectedRules = byRoute.get(selected) ?? []
  const place = selected ? resolvePlace(proxyView, selected) : undefined

  const latencyText = (name: string) => {
    const latency = latencyOf(proxyView, resolvePlace(proxyView, name))
    return latency ? `${latency} ms` : ''
  }

  return (
    <BasePage
      title={t('home.now.map.routes')}
      subtitle={t('home.now.routes.intro')}
      header={
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" onClick={() => void navigate('/proxies')}>
            {t('home.now.routes.allPlaces')}
          </Button>
          <Button variant="outlined" onClick={() => void navigate('/rules')}>
            {t('home.now.routes.allRules')}
          </Button>
        </Box>
      }
    >
      <SiteLookup onFound={setChosen} />
      {selected && (
        <SplitView
          list={routes.map((route) => (
            <ListRow
              key={route}
              title={names.route(route)}
              secondary={names.place(resolvePlace(proxyView, route))}
              selected={route === selected}
              end={
                <Typography color="textSecondary" sx={{ fontSize: 14 }}>
                  {latencyText(route)}
                </Typography>
              }
              onClick={() => setChosen(route)}
            />
          ))}
        >
          <Typography component="h2" sx={{ fontSize: 17, fontWeight: 680 }}>
            {names.route(selected)}
          </Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              mt: 1,
              mb: 1.5,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography color="textSecondary" sx={{ fontSize: 13 }}>
                {t('home.now.map.leavesFrom')}
              </Typography>
              <Typography
                sx={{
                  fontSize: 28,
                  fontWeight: 720,
                  letterSpacing: '-.02em',
                  lineHeight: 1.15,
                  overflowWrap: 'anywhere',
                }}
              >
                {names.place(place ?? '')}
              </Typography>
            </Box>
            {findRouteGroup(proxyView, selected) && (
              <Button
                variant="contained"
                sx={{ flexShrink: 0 }}
                onClick={() => pickPlace(selected)}
              >
                {t('home.now.routes.changePlace')}
              </Button>
            )}
          </Box>
          {selectedRules.slice(0, MAX_RULES).map((rule) => (
            <ListRow
              key={`${typeOf(rule)}:${rule.payload}:${rule.index}`}
              lined
              title={
                isCatchAll(rule) ? t('home.now.routes.catchAll') : rule.payload
              }
              secondary={isCatchAll(rule) ? undefined : typeOf(rule)}
            />
          ))}
          {selectedRules.length > MAX_RULES && (
            <Button
              variant="outlined"
              sx={{ mt: 1.5 }}
              onClick={() => void navigate('/rules')}
            >
              {t('home.now.routes.moreRules', {
                number: selectedRules.length - MAX_RULES,
              })}
            </Button>
          )}
        </SplitView>
      )}
    </BasePage>
  )
}

export default RoutesPage
