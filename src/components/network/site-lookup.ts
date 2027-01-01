import { MihomoWebSocket } from 'tauri-plugin-mihomo-api'

import { cmdTestDelay } from '@/services/cmds'

export interface SiteRoute {
  route: string
  place: string
  rule: string
}

const WAIT_MS = 8000

/** `youtube.com`, with or without a scheme, path or port around it. */
export const parseSite = (input: string) => {
  const text = input.trim().toLowerCase()
  if (!text) return undefined
  try {
    const { hostname } = new URL(
      /^[a-z]+:\/\//.test(text) ? text : `https://${text}`,
    )
    return hostname.includes('.') ? hostname : undefined
  } catch {
    return undefined
  }
}

/**
 * Reads the core's line for one site, for example
 * `[TCP] 127.0.0.1:1 --> a.com:443 match RuleSet(x) using Group[Place]`.
 */
export const parseMatch = (
  line: string,
  site: string,
): SiteRoute | undefined => {
  const at = line.indexOf(`--> ${site}:`)
  if (at < 0) return undefined
  const used = /match (.+?) using (.+)$/.exec(line.slice(at))
  if (used) {
    const chain = /^(.+?)\[(.+)\]$/.exec(used[2])
    return {
      rule: used[1],
      route: chain ? chain[1] : used[2],
      place: chain ? chain[2] : used[2],
    }
  }
  const failed = /dial (.+?) \(match (.+?)\)/.exec(line)
  return failed
    ? { rule: failed[2], route: failed[1], place: failed[1] }
    : undefined
}

/** Opens the site once through the core and reports the route the core chose. */
export const lookUpSite = async (
  site: string,
): Promise<SiteRoute | undefined> => {
  const socket = await MihomoWebSocket.connect_logs('INFO')
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const found = new Promise<SiteRoute | undefined>((resolve) => {
      timer = setTimeout(() => resolve(undefined), WAIT_MS)
      socket.addListener((message) => {
        const match = parseMatch(message.payload, site)
        if (match) resolve(match)
      })
    })
    void cmdTestDelay(`https://${site}`).catch(() => {})
    return await found
  } finally {
    clearTimeout(timer)
    await socket.close()
  }
}
