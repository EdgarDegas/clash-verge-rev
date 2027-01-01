import { useMemo } from 'react'

import { useConnectionData } from '@/hooks/use-connection-data'
import { useLocalStorage } from '@/hooks/use-local-storage'
import { getNetworkInterfacesInfo } from '@/services/cmds'
import { useQuery } from '@/services/query-client'
import type { ProxyGroupView, ProxyViewV1 } from '@/types/proxy-view'

/** The computer the app runs on, whichever of its addresses it used. */
export const THIS_MAC = 'self'

export interface Flow {
  device: string
  route: string
  place: string
  speed: number
  bytes: number
}

const speedOf = (item: IConnectionsItem) =>
  (item.curDownload ?? 0) + (item.curUpload ?? 0)

const isOwnAddress = (ip: string, own: ReadonlySet<string>) =>
  !ip || ip === '::1' || /^(127|198\.1[89])\./.test(ip) || own.has(ip)

const routeOf = (item: IConnectionsItem) => item.chains.at(-1) ?? 'DIRECT'
const placeOf = (item: IConnectionsItem) => item.chains[0] ?? 'DIRECT'

const KB = 1024
export const formatSpeed = (value: number) => {
  if (value < KB * 1000) return `${Math.round(value / KB)} KB/s`
  return `${(value / KB / KB).toFixed(value < 10 * KB * KB ? 2 : 1)} MB/s`
}

export const sumSpeed = (items: readonly { speed: number }[]) =>
  items.reduce((total, item) => total + item.speed, 0)

export const compareDevices = (a: string, b: string) => {
  if (a === THIS_MAC) return -1
  if (b === THIS_MAC) return 1
  return a.localeCompare(b, undefined, { numeric: true })
}

const useOwnAddresses = () => {
  const { data } = useQuery({
    queryKey: ['getNetworkInterfacesInfo'],
    queryFn: getNetworkInterfacesInfo,
    refetchInterval: 60_000,
  })
  return useMemo(
    () =>
      new Set(
        (data ?? []).flatMap(({ addr }) =>
          addr.flatMap((entry) =>
            Object.values(entry).flatMap((value) =>
              value && typeof value === 'object' && 'ip' in value
                ? [String(value.ip)]
                : [],
            ),
          ),
        ),
      ),
    [data],
  )
}

/** Live connections with the device each one came from. */
export const useDeviceConnections = () => {
  const own = useOwnAddresses()
  const {
    response: { data },
  } = useConnectionData()

  return useMemo(() => {
    const identify = (item: IConnectionsItem) => ({
      item,
      device: isOwnAddress(item.metadata.sourceIP, own)
        ? THIS_MAC
        : item.metadata.sourceIP,
      route: routeOf(item),
      place: placeOf(item),
      speed: speedOf(item),
      bytes: item.download + item.upload,
    })
    return {
      active: data.activeConnections.map(identify),
      closed: data.closedConnections.map(identify),
    }
  }, [data, own])
}

export type DeviceConnection = ReturnType<
  typeof useDeviceConnections
>['active'][number]

export const totalsBy = (flows: readonly Flow[], key: keyof Flow) => {
  const totals = new Map<string, { speed: number; bytes: number }>()
  for (const flow of flows) {
    const id = String(flow[key])
    const total = totals.get(id) ?? { speed: 0, bytes: 0 }
    total.speed += flow.speed
    total.bytes += flow.bytes
    totals.set(id, total)
  }
  return totals
}

/**
 * Picks which names get their own spot. A shown name keeps its spot while it is
 * still busy, so the map does not reshuffle on every update.
 */
export const assignSlots = (
  previous: readonly string[],
  ranked: readonly string[],
  size: number,
) => {
  const keepable = new Set(ranked.slice(0, size + 2))
  const slots = previous
    .slice(0, size)
    .map((name) => (keepable.has(name) ? name : ''))
  const waiting = ranked.filter((name) => !slots.includes(name))
  for (let i = 0; i < size && waiting.length > 0; i++) {
    if (!slots[i]) slots[i] = waiting.shift()!
  }
  while (slots.length > 0 && !slots.at(-1)) slots.pop()
  return slots
}

export const useDeviceNames = () =>
  useLocalStorage<Record<string, string>>('home-device-names', {})

/** Last measured delay of a place, when the core has one. */
export const latencyOf = (view: ProxyViewV1 | undefined, name: string) => {
  const record = Object.values(view?.records ?? {}).find(
    (node) => node.name === name,
  )
  const delay = record?.history?.at(-1)?.delay
  return delay ? delay : undefined
}

/** The place a route or group ends at right now. */
export const resolvePlace = (
  view: ProxyViewV1 | undefined,
  name: string,
): string => {
  let current = name
  for (let depth = 0; depth < 12; depth++) {
    const group =
      view?.global?.name === current
        ? view.global
        : view?.groups.find((item) => item.name === current)
    if (!group?.now) return current
    current = group.now
  }
  return current
}

export const findRouteGroup = (view: ProxyViewV1 | undefined, name: string) =>
  view?.global?.name === name
    ? view.global
    : view?.groups.find((group) => group.name === name)

const AUTOMATIC_TYPES = new Set(['URLTest', 'Fallback', 'LoadBalance'])

/** Groups whose place the core chooses from measured speeds. */
export const automaticGroups = (view: ProxyViewV1 | undefined) =>
  view?.groups.filter((group) => AUTOMATIC_TYPES.has(group.type)) ?? []

/** Groups that use another place in `view` than they did before. */
export const changedPlaces = (
  before: readonly ProxyGroupView[],
  view: ProxyViewV1,
) =>
  before.flatMap((group) => {
    const place = findRouteGroup(view, group.name)?.now
    return place && place !== group.now ? [{ route: group.name, place }] : []
  })
