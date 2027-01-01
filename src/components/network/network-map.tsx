import { Box, ButtonBase, Typography } from '@mui/material'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { useProxiesData } from '@/providers/app-data-context'

import {
  assignSlots,
  compareDevices,
  findRouteGroup,
  formatSpeed,
  latencyOf,
  totalsBy,
  type Flow,
} from './flows'
import { Dot } from './list-row'
import { usePlacePicker } from './place-picker-context'
import { useNames } from './use-names'

const MAX_DEVICES = 6
const MAX_ROUTES = 5
const MAX_PLACES = 6
const NODE_HEIGHT = 50
const MIN_LINE = 3
const MAX_LINE = 24
/** Everything without a spot of its own. */
const OTHER = '\u0000other'

type Kind = 'device' | 'route' | 'place'
interface Hot {
  kind: Kind
  id: string
}

const routeColor = (slot: number) =>
  slot >= 0 && slot < MAX_ROUTES ? `var(--route-${slot})` : 'var(--route-other)'

const useSlots = (ranked: string[], size: number) => {
  const [slots, setSlots] = useState<string[]>([])
  const next = assignSlots(slots, ranked, size)
  if (next.join('\n') !== slots.join('\n')) setSlots(next)
  return next
}

const rank = (flows: readonly Flow[], key: Kind) =>
  [...totalsBy(flows, key)]
    .sort(([, a], [, b]) => b.bytes - a.bytes)
    .map(([name]) => name)

const useSize = () => {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return { ref, ...size }
}

const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const middle = (x1 + x2) / 2
  return `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`
}

const Node = ({
  left,
  width,
  top,
  dimmed,
  start,
  title,
  secondary,
  onClick,
  onHover,
}: {
  left: number
  width: number
  top: number
  dimmed: boolean
  start?: ReactNode
  title: string
  secondary: string
  onClick?: () => void
  onHover: (active: boolean) => void
}) => (
  <Box
    component={onClick ? ButtonBase : 'div'}
    {...(onClick ? { disableRipple: true, onClick } : {})}
    onMouseEnter={() => onHover(true)}
    onMouseLeave={() => onHover(false)}
    // A click also moves the focus here; only the keyboard's focus is a look.
    onFocus={(event: React.FocusEvent<HTMLElement>) => {
      if (event.currentTarget.matches(':focus-visible')) onHover(true)
    }}
    onBlur={() => onHover(false)}
    sx={{
      position: 'absolute',
      left,
      width,
      top,
      height: NODE_HEIGHT,
      transform: 'translateY(-50%)',
      boxSizing: 'border-box',
      px: { xs: 1, sm: 1.25 },
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-start',
      gap: 1,
      textAlign: 'start',
      bgcolor: 'var(--card-color)',
      border: '1.5px solid var(--line-color)',
      borderRadius: '10px',
      opacity: dimmed ? 0.2 : 1,
      transition: 'opacity .15s',
      ...(onClick && { '&:hover': { borderColor: 'text.primary' } }),
    }}
  >
    {start}
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Typography
        noWrap
        title={title}
        sx={{ fontSize: { xs: 13, sm: 14 }, fontWeight: 620, lineHeight: 1.3 }}
      >
        {title}
      </Typography>
      <Typography
        noWrap
        color="textSecondary"
        sx={{ fontSize: 12.5, lineHeight: 1.3 }}
      >
        {secondary}
      </Typography>
    </Box>
  </Box>
)

/** Devices, the routes their traffic takes, and where it leaves from. */
export const NetworkMap = ({ flows }: { flows: readonly Flow[] }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const names = useNames()
  const pickPlace = usePlacePicker()
  const { proxyView } = useProxiesData()
  const { ref, width, height } = useSize()
  const [hot, setHot] = useState<Hot | null>(null)

  const deviceSlots = useSlots(rank(flows, 'device'), MAX_DEVICES)
  const routeSlots = useSlots(rank(flows, 'route'), MAX_ROUTES)
  const placeSlots = useSlots(rank(flows, 'place'), MAX_PLACES)

  const fold = (slots: string[], name: string) =>
    slots.includes(name) ? name : OTHER
  const folded = flows.map((flow) => ({
    ...flow,
    device: fold(deviceSlots, flow.device),
    route: fold(routeSlots, flow.route),
    place: fold(placeSlots, flow.place),
  }))

  const present = (slots: string[], key: Kind) => {
    const list = slots.filter(Boolean)
    return folded.some((flow) => flow[key] === OTHER) ? [...list, OTHER] : list
  }
  const columns = {
    device: present([...deviceSlots].sort(compareDevices), 'device'),
    route: present(routeSlots, 'route'),
    place: present(placeSlots, 'place'),
  }
  const totals = {
    device: totalsBy(folded, 'device'),
    route: totalsBy(folded, 'route'),
    place: totalsBy(folded, 'place'),
  }

  const small = width < 560
  const side = width * (small ? 0.27 : 0.25)
  const middle = small ? width * 0.26 : Math.min(width * 0.25, 210)
  const x = {
    device: 0,
    route: (width - middle) / 2,
    place: width - side,
  }
  const y = (key: Kind, id: string) =>
    (height * (columns[key].indexOf(id) + 0.5)) / columns[key].length

  // Lines share one scale. The root keeps a quiet device visible next to a busy one.
  const peak = Math.max(1024 * 1024, ...folded.map((flow) => flow.speed))
  const thickness = (speed: number) =>
    MIN_LINE + (MAX_LINE - MIN_LINE) * Math.sqrt(speed / peak)

  const merge = (from: Kind, to: Kind) => {
    const links = new Map<
      string,
      { from: string; to: string; route: string; speed: number }
    >()
    for (const flow of folded) {
      const key = `${flow[from]}\n${flow[to]}`
      const link = links.get(key)
      if (link) link.speed += flow.speed
      else
        links.set(key, {
          from: flow[from],
          to: flow[to],
          route: flow.route,
          speed: flow.speed,
        })
    }
    const order = (key: Kind, id: string) => columns[key].indexOf(id)
    return [...links.values()].sort(
      (a, b) =>
        order(from, a.from) - order(from, b.from) ||
        order(to, a.to) - order(to, b.to),
    )
  }

  const isHot = (flow: Flow) => !hot || flow[hot.kind] === hot.id
  const lit = (key: Kind, id: string) =>
    folded.some((flow) => flow[key] === id && isHot(flow))

  const drawLinks = (from: Kind, to: Kind, x1: number, x2: number) => {
    const links = merge(from, to)
    // Lines that meet at one box sit side by side, centred on the box.
    const stack = (key: Kind, end: 'from' | 'to') => {
      const used = new Map<string, number>()
      const sizes = new Map<string, number>()
      for (const link of links)
        sizes.set(
          link[end],
          (sizes.get(link[end]) ?? 0) + thickness(link.speed) + 1,
        )
      return (id: string, line: number) => {
        const offset = used.get(id) ?? 0
        used.set(id, offset + line + 1)
        const total = sizes.get(id) ?? 0
        const squeeze = Math.min(1, (NODE_HEIGHT - 12) / total)
        return y(key, id) + (offset + line / 2 - total / 2) * squeeze
      }
    }
    const start = stack(from, 'from')
    const end = stack(to, 'to')
    return links.map((link) => {
      const line = thickness(link.speed)
      const on = folded.some(
        (flow) =>
          flow[from] === link.from && flow[to] === link.to && isHot(flow),
      )
      const d = curve(x1, start(link.from, line), x2, end(link.to, line))
      return (
        <g key={`${from}:${link.from}:${link.to}`} opacity={on ? 1 : 0.13}>
          <path
            d={d}
            stroke={routeColor(routeSlots.indexOf(link.route))}
            strokeWidth={line}
          />
          {on && link.speed > 0 && (
            <path className="map-flow" d={d} strokeWidth={2} />
          )}
        </g>
      )
    })
  }

  const nodeProps = (key: Kind, id: string) => ({
    left: x[key],
    width: key === 'route' ? middle : side,
    top: y(key, id),
    dimmed: !lit(key, id),
    onHover: (active: boolean) => setHot(active ? { kind: key, id } : null),
  })
  const speedText = (key: Kind, id: string) =>
    formatSpeed(totals[key].get(id)?.speed ?? 0)

  const rows = Math.max(
    columns.device.length,
    columns.route.length,
    columns.place.length,
  )

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flex: '1 0 auto',
        '& .map-flow': {
          stroke: 'var(--background-color)',
          opacity: 0.8,
          strokeDasharray: '2 22',
          animation: 'map-flow 1.4s linear infinite',
        },
        '@keyframes map-flow': { to: { strokeDashoffset: -24 } },
        '@media (prefers-reduced-motion: reduce)': {
          '& .map-flow': { display: 'none' },
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          color: 'text.secondary',
          fontSize: 13,
          mb: 0.5,
        }}
      >
        <span>{t('home.now.map.devices')}</span>
        <span>{t('home.now.map.routes')}</span>
        <span>{t('home.now.map.leavesFrom')}</span>
      </Box>
      <Box
        ref={ref}
        sx={{
          position: 'relative',
          flex: '1 0 auto',
          minHeight: Math.max(250, rows * (NODE_HEIGHT + 6)),
        }}
      >
        {width > 0 && (
          <>
            <Box
              component="svg"
              aria-hidden
              sx={{
                position: 'absolute',
                inset: 0,
                width: 1,
                height: 1,
                fill: 'none',
              }}
            >
              {drawLinks('device', 'route', side, x.route)}
              {drawLinks('route', 'place', x.route + middle, x.place)}
            </Box>
            {columns.device.map((id) => (
              <Node
                key={id}
                {...nodeProps('device', id)}
                title={
                  id === OTHER ? t('home.now.map.others') : names.device(id)
                }
                secondary={speedText('device', id)}
                onClick={() =>
                  void navigate('/devices', {
                    state: id === OTHER ? null : { device: id },
                  })
                }
              />
            ))}
            {columns.route.map((id) => {
              const changeable = !!findRouteGroup(proxyView, id)
              return (
                <Node
                  key={id}
                  {...nodeProps('route', id)}
                  start={
                    small ? undefined : (
                      <Dot color={routeColor(routeSlots.indexOf(id))} />
                    )
                  }
                  title={
                    id === OTHER ? t('home.now.map.others') : names.route(id)
                  }
                  secondary={speedText('route', id)}
                  onClick={() =>
                    changeable
                      ? pickPlace(id)
                      : void navigate('/routes', {
                          state: id === OTHER ? null : { route: id },
                        })
                  }
                />
              )
            })}
            {columns.place.map((id) => {
              const latency = latencyOf(proxyView, id)
              return (
                <Node
                  key={id}
                  {...nodeProps('place', id)}
                  title={
                    id === OTHER ? t('home.now.map.others') : names.place(id)
                  }
                  secondary={
                    id === 'DIRECT'
                      ? t('home.now.places.noProxy')
                      : latency
                        ? `${latency} ms`
                        : speedText('place', id)
                  }
                />
              )
            })}
          </>
        )}
      </Box>
    </Box>
  )
}
