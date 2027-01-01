import { useLockFn } from 'ahooks'
import { useState } from 'react'
import { delayGroup } from 'tauri-plugin-mihomo-api'

import { useVerge } from '@/hooks/use-verge'
import { useAppRefreshers, useProxiesData } from '@/providers/app-data-context'
import { getProxyView } from '@/services/cmds'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'
import { DEFAULT_DELAY_TIMEOUT } from '@/utils/delay'

import { automaticGroups, changedPlaces } from './flows'
import { useNames } from './use-names'

/**
 * Measures the places of every automatic group. The core then picks again from
 * the new results. A place pinned by hand stays pinned.
 */
export const useSpeedTest = () => {
  const names = useNames()
  const { verge } = useVerge()
  const { proxyView } = useProxiesData()
  const { refreshProxy } = useAppRefreshers()
  const [testing, setTesting] = useState(false)
  const groups = automaticGroups(proxyView)

  const run = useLockFn(async () => {
    const timeout = verge?.default_latency_timeout || DEFAULT_DELAY_TIMEOUT
    setTesting(true)
    try {
      const results = await Promise.allSettled(
        groups.map((group) =>
          delayGroup(
            group.name,
            // The core chooses from results for the group's own address only.
            group.testUrl || delayManager.getUrl(group.name),
            timeout,
            true,
          ),
        ),
      )
      if (results.every(({ status }) => status === 'rejected')) {
        showNotice.error('home.now.speed.failed')
        return
      }
      const changes = changedPlaces(groups, await getProxyView())
      if (changes.length === 0) showNotice.success('home.now.speed.same')
      for (const { route, place } of changes)
        showNotice.success('home.now.places.changed', {
          route: names.route(route),
          place: names.place(place),
        })
    } catch (error) {
      showNotice.error(error)
    } finally {
      setTesting(false)
      void refreshProxy()
    }
  })

  return { available: groups.length > 0, testing, run }
}
