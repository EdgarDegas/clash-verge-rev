import { describe, expect, it } from 'vitest'

import type { ProxyGroupView, ProxyViewV1 } from '@/types/proxy-view'

import {
  assignSlots,
  automaticGroups,
  changedPlaces,
  compareDevices,
  THIS_MAC,
  totalsBy,
} from './flows'

describe('assignSlots', () => {
  it('fills the slots in rank order', () => {
    expect(assignSlots([], ['a', 'b', 'c'], 2)).toEqual(['a', 'b'])
  })

  it('keeps a shown name in place while it stays near the top', () => {
    expect(assignSlots(['a', 'b'], ['c', 'b', 'a'], 2)).toEqual(['a', 'b'])
  })

  it('gives the spot of a name that went quiet to the busiest waiting one', () => {
    expect(assignSlots(['a', 'b'], ['c', 'b'], 2)).toEqual(['c', 'b'])
  })
})

describe('totalsBy', () => {
  it('adds speed and bytes per name', () => {
    const flow = { device: 'x', route: 'r', place: 'p', speed: 2, bytes: 5 }
    expect(totalsBy([flow, { ...flow, speed: 3 }], 'route').get('r')).toEqual({
      speed: 5,
      bytes: 10,
    })
  })
})

it('sorts this computer first, then addresses by number', () => {
  expect(['10.0.0.10', '10.0.0.9', THIS_MAC].sort(compareDevices)).toEqual([
    THIS_MAC,
    '10.0.0.9',
    '10.0.0.10',
  ])
})

describe('automatic groups', () => {
  const group = (name: string, type: string, now?: string) =>
    ({ name, type, now }) as ProxyGroupView
  const view = (...groups: ProxyGroupView[]) => ({ groups }) as ProxyViewV1

  it('are the ones the core chooses for', () => {
    const groups = [
      group('Main', 'Selector', 'Auto'),
      group('Auto', 'URLTest', 'A'),
      group('Backup', 'Fallback', 'A'),
      group('Balance', 'LoadBalance'),
    ]
    expect(automaticGroups(view(...groups)).map(({ name }) => name)).toEqual([
      'Auto',
      'Backup',
      'Balance',
    ])
  })

  it('report the place only when it changed', () => {
    const before = [
      group('Auto', 'URLTest', 'A'),
      group('Backup', 'Fallback', 'A'),
      group('Balance', 'LoadBalance'),
    ]
    const after = view(
      group('Auto', 'URLTest', 'B'),
      group('Backup', 'Fallback', 'A'),
      group('Balance', 'LoadBalance'),
    )
    expect(changedPlaces(before, after)).toEqual([
      { route: 'Auto', place: 'B' },
    ])
  })
})
