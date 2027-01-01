import { useProfiles } from '@/hooks/use-profiles'
import { useVerge } from '@/hooks/use-verge'

/** Whether the app replaces the DNS settings of the source in use. */
export const useDnsOverride = () => {
  const { verge } = useVerge()
  const { current } = useProfiles()
  const enabled = current
    ? (verge?.profile_dns_settings?.[current.uid!]?.enabled ??
      verge?.enable_dns_settings ??
      false)
    : false
  return { enabled, profileUid: current?.uid }
}
