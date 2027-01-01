import { useIpForwarding } from '@/hooks/use-ip-forwarding'
import { useSystemProxyState } from '@/hooks/use-system-proxy-state'
import { useSystemState } from '@/hooks/use-system-state'
import { useVerge } from '@/hooks/use-verge'
import { requestService } from '@/services/service-request'

/** Whose traffic passes through the core on its own. */
export type Coverage = 'home' | 'mac' | 'none'

export const useCoverage = () => {
  const { verge, mutateVerge, patchVerge } = useVerge()
  const { isTunModeAvailable } = useSystemState()
  const { indicator: systemProxy, toggleSystemProxy } = useSystemProxyState()
  const { forwarding, change: changeForwarding } = useIpForwarding()

  const tun = (verge?.enable_tun_mode ?? false) && isTunModeAvailable
  const shared = forwarding?.enabled ?? false
  const coverage: Coverage =
    tun && shared ? 'home' : tun || systemProxy ? 'mac' : 'none'

  const setTun = async (enabled: boolean) => {
    if (enabled === tun) return
    if (enabled && !isTunModeAvailable) {
      requestService({
        reason: 'tunNeedsService',
        restore: { enable_tun_mode: true },
      })
      return
    }
    mutateVerge((prev) => ({ ...prev, enable_tun_mode: enabled }))
    await patchVerge({ enable_tun_mode: enabled })
  }

  const setCoverage = async (next: Coverage) => {
    if (next === 'none') {
      await setTun(false)
      if (systemProxy) await toggleSystemProxy(false)
      return
    }
    const share = next === 'home'
    // Closing the password prompt leaves everything as it was.
    if (forwarding && share !== shared && !(await changeForwarding(share)))
      return
    await setTun(true)
  }

  return {
    tun,
    setTun,
    coverage,
    setCoverage,
    /** Only macOS lets the app share the connection. */
    canShare: !!forwarding,
    endsAtRestart: coverage === 'home' && !forwarding?.at_startup,
    keepAfterRestart: () => changeForwarding(true),
  }
}
