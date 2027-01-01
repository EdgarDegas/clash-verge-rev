import { Box, Button, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'

import { BasePage, SplitView } from '@/components/base'
import {
  ConnectionRuleDialog,
  type ConnectionRuleTarget,
} from '@/components/connection/connection-rule-dialog'
import { EnhancedTrafficStats } from '@/components/home/enhanced-traffic-stats'
import {
  compareDevices,
  formatSpeed,
  sumSpeed,
  THIS_MAC,
  useDeviceConnections,
  useDeviceNames,
  type DeviceConnection,
} from '@/components/network/flows'
import { ListRow } from '@/components/network/list-row'
import { RenameDialog } from '@/components/network/rename-dialog'
import { useNames } from '@/components/network/use-names'
import { useProfiles } from '@/hooks/use-profiles'
import parseTraffic from '@/utils/parse-traffic'

const MAX_SITES = 40

interface Site {
  key: string
  host: string
  speed: number
  bytes: number
  /** Stands for the group: carries the metadata a new rule needs. */
  sample: DeviceConnection
}

const groupSites = (connections: readonly DeviceConnection[]) => {
  const sites = new Map<string, Site>()
  for (const connection of connections) {
    const { host, destinationIP, remoteDestination } = connection.item.metadata
    const name = host || remoteDestination || destinationIP || ''
    const key = `${name}\n${connection.route}\n${connection.place}`
    const site = sites.get(key)
    if (site) {
      site.speed += connection.speed
      site.bytes += connection.bytes
    } else
      sites.set(key, {
        key,
        host: name,
        speed: connection.speed,
        bytes: connection.bytes,
        sample: connection,
      })
  }
  return [...sites.values()].sort((a, b) => b.bytes - a.bytes)
}

const DeviceDetail = ({
  device,
  connections,
}: {
  device: string
  connections: DeviceConnection[]
}) => {
  const { t } = useTranslation()
  const names = useNames()
  const { current } = useProfiles()
  const [renaming, setRenaming] = useState(false)
  const [target, setTarget] = useState<ConnectionRuleTarget | null>(null)
  const sites = useMemo(() => groupSites(connections), [connections])
  const rulesUid = current?.option?.rules

  const addRule = (site: Site) => {
    if (!current?.uid || !rulesUid) return
    setTarget({
      metadata: { ...site.sample.item.metadata },
      profileUid: current.uid,
      profileName: current.name || current.uid,
      rulesUid,
      preferredKind: 'domain',
    })
  }

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          mb: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            noWrap
            sx={{ fontSize: 17, fontWeight: 680 }}
          >
            {names.device(device)}
          </Typography>
          <Typography
            sx={{ fontSize: 30, fontWeight: 720, letterSpacing: '-.02em' }}
          >
            {formatSpeed(sumSpeed(connections))}
          </Typography>
        </Box>
        <Button variant="outlined" onClick={() => setRenaming(true)}>
          {t('home.now.devices.rename')}
        </Button>
      </Box>

      {sites.slice(0, MAX_SITES).map((site) => (
        <ListRow
          key={site.key}
          lined
          title={site.host}
          secondary={`${names.route(site.sample.route)} → ${names.place(site.sample.place)}`}
          end={
            <>
              <Typography sx={{ fontSize: 14, whiteSpace: 'nowrap' }}>
                {site.speed > 0
                  ? formatSpeed(site.speed)
                  : parseTraffic(site.bytes).join(' ')}
              </Typography>
              {rulesUid && (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => addRule(site)}
                >
                  {t('home.now.devices.sendElsewhere')}
                </Button>
              )}
            </>
          }
        />
      ))}
      {sites.length === 0 && (
        <Typography color="textSecondary">
          {t('home.now.devices.quiet')}
        </Typography>
      )}

      {renaming && (
        <RenameDialog
          device={device}
          name={names.device(device)}
          onClose={() => setRenaming(false)}
        />
      )}
      {target && (
        <ConnectionRuleDialog target={target} onClose={() => setTarget(null)} />
      )}
    </>
  )
}

const DevicesPage = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const names = useNames()
  const [savedNames] = useDeviceNames()
  const location = useLocation()
  const { active, closed } = useDeviceConnections()
  const [selected, setSelected] = useState<string | null>(
    () => (location.state as { device?: string } | null)?.device ?? null,
  )

  const byDevice = useMemo(() => {
    const map = new Map<string, DeviceConnection[]>()
    for (const device of [
      THIS_MAC,
      ...Object.keys(savedNames),
      ...closed.map((connection) => connection.device),
    ])
      map.set(device, [])
    for (const connection of active) {
      const list = map.get(connection.device)
      if (list) list.push(connection)
      else map.set(connection.device, [connection])
    }
    return map
  }, [active, closed, savedNames])
  const devices = [...byDevice.keys()].sort(compareDevices)

  return (
    <BasePage
      title={t('home.now.map.devices')}
      header={
        <Button
          variant="outlined"
          onClick={() => void navigate('/connections')}
        >
          {t('home.now.devices.allConnections')}
        </Button>
      }
    >
      <SplitView
        list={
          <>
            <ListRow
              title={t('home.now.devices.all')}
              secondary={t(
                devices.length === 1
                  ? 'home.now.devices.countOne'
                  : 'home.now.devices.count',
                { number: devices.length },
              )}
              selected={selected === null}
              end={
                <Typography sx={{ fontSize: 14 }}>
                  {formatSpeed(sumSpeed(active))}
                </Typography>
              }
              onClick={() => setSelected(null)}
            />
            {devices.map((device) => (
              <ListRow
                key={device}
                title={names.device(device)}
                secondary={
                  device === THIS_MAC || names.device(device) === device
                    ? undefined
                    : device
                }
                selected={selected === device}
                end={
                  <Typography sx={{ fontSize: 14 }}>
                    {formatSpeed(sumSpeed(byDevice.get(device) ?? []))}
                  </Typography>
                }
                onClick={() => setSelected(device)}
              />
            ))}
          </>
        }
      >
        {selected === null ? (
          <EnhancedTrafficStats />
        ) : (
          <DeviceDetail
            key={selected}
            device={selected}
            connections={byDevice.get(selected) ?? []}
          />
        )}
      </SplitView>
    </BasePage>
  )
}

export default DevicesPage
