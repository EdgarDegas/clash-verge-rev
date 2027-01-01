import { useVerge } from '@/hooks/use-verge'
import { cmdTestDelay } from '@/services/cmds'
import { useQuery } from '@/services/query-client'

/** What the backend reports when the test site did not answer. */
const NO_ANSWER_MS = 10_000

export type CheckState = 'ok' | 'bad' | 'unknown'

export const useInternetCheck = (enabled: boolean) => {
  const { verge } = useVerge()
  const url =
    verge?.default_latency_test || 'https://cp.cloudflare.com/generate_204'
  const { data } = useQuery({
    queryKey: ['internet-check', url],
    queryFn: () => cmdTestDelay(url),
    enabled,
    refetchInterval: 30_000,
    retry: false,
  })
  if (data === undefined) return { state: 'unknown' as CheckState, delay: 0 }
  return {
    state: (data < NO_ANSWER_MS ? 'ok' : 'bad') as CheckState,
    delay: data,
  }
}
