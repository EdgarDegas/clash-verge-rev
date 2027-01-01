import { getIpForwarding, setIpForwarding } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { setCacheData, useQuery } from '@/services/query-client'

const KEY = ['getIpForwarding']

/** Whether other devices can use this Mac as their router. Only macOS reports it. */
export const useIpForwarding = () => {
  const { data } = useQuery({
    queryKey: KEY,
    queryFn: getIpForwarding,
    refetchInterval: 10_000,
  })

  /** Whether forwarding is as asked afterwards. */
  const change = async (enable: boolean) => {
    try {
      const { value } = await mutate(() => setIpForwarding(enable), {
        id: 'set-ip-forwarding',
        onFulfilled: (value) => void setCacheData(KEY, value),
      })
      return value?.enabled === enable
    } catch {
      // The shared mutation boundary reports the failure.
      return false
    }
  }

  return { forwarding: data ?? undefined, change }
}
