import { describe, expect, it, vi } from 'vitest'

import { parseMatch, parseSite } from './site-lookup'

vi.mock('tauri-plugin-mihomo-api', () => ({ MihomoWebSocket: {} }))
vi.mock('@/services/cmds', () => ({ cmdTestDelay: vi.fn() }))

describe('parseSite', () => {
  it('takes the host out of a pasted address', () => {
    expect(parseSite(' https://WWW.Example.com/watch?v=1 ')).toBe(
      'www.example.com',
    )
    expect(parseSite('example.com')).toBe('example.com')
  })

  it('refuses text that is not a site', () => {
    expect(parseSite('hello')).toBeUndefined()
    expect(parseSite('')).toBeUndefined()
  })
})

describe('parseMatch', () => {
  it('reads the rule, route and place', () => {
    expect(
      parseMatch(
        '[TCP] 127.0.0.1:58313 --> a.example.com:443 match RuleSet(cn) using 直连[DIRECT]',
        'a.example.com',
      ),
    ).toEqual({ rule: 'RuleSet(cn)', route: '直连', place: 'DIRECT' })
  })

  it('reads a route that has no group', () => {
    expect(
      parseMatch(
        '[TCP] 127.0.0.1:1 --> example.com:443 match DomainSuffix(example.com) using DIRECT',
        'example.com',
      ),
    ).toEqual({
      rule: 'DomainSuffix(example.com)',
      route: 'DIRECT',
      place: 'DIRECT',
    })
  })

  it('reads the route of a site that did not answer', () => {
    expect(
      parseMatch(
        '[TCP] dial Main (match Match/) 127.0.0.1:1 --> example.com:443 error: timeout',
        'example.com',
      ),
    ).toEqual({ rule: 'Match/', route: 'Main', place: 'Main' })
  })

  it('ignores lines about other sites', () => {
    expect(
      parseMatch(
        '[TCP] 127.0.0.1:1 --> not-example.com:443 match Match using DIRECT',
        'example.com',
      ),
    ).toBeUndefined()
  })
})
