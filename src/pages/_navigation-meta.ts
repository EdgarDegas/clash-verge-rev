/** The tabs of the app, and the paths each one covers. */
export const mainPages = [
  { label: 'layout.components.navigation.tabs.now', path: '/', covers: ['/'] },
  {
    label: 'layout.components.navigation.tabs.devices',
    path: '/devices',
    covers: ['/devices', '/connections', '/logs'],
  },
  {
    label: 'layout.components.navigation.tabs.routes',
    path: '/routes',
    covers: ['/routes', '/proxies', '/rules'],
  },
  {
    label: 'layout.components.navigation.tabs.sources',
    path: '/profile',
    covers: ['/profile'],
  },
  {
    label: 'layout.components.navigation.tabs.settings',
    path: '/settings',
    covers: ['/settings', '/tests', '/unlock'],
  },
] as const

const connections = {
  label: 'layout.components.navigation.tabs.connections',
  path: '/connections',
} as const
const logs = {
  label: 'layout.components.navigation.tabs.logs',
  path: '/logs',
} as const
const tests = { label: 'tests.page.title', path: '/tests' } as const
const unlock = { label: 'tests.unlock.page.title', path: '/unlock' } as const

export const activityTabs = [connections, logs]
export const testTabs = [tests, unlock]

/** Pages reached from inside a tab. */
export const morePages = [
  { label: 'home.now.routes.allPlaces', path: '/proxies' },
  { label: 'home.now.routes.allRules', path: '/rules' },
  connections,
  logs,
  tests,
  unlock,
] as const
