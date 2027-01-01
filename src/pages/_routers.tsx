import { createBrowserRouter } from 'react-router'

import Layout from './_layout'
import ConnectionsPage from './connections'
import DevicesPage from './devices'
import LogsPage from './logs'
import NowPage from './now'
import SourcesPage from './profiles'
import ProxyPage from './proxies'
import RoutesPage from './routes'
import RulesPage from './rules'
import SettingPage from './settings'
import TestsPage from './tests'
import UnlockPage from './unlock'

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { path: '/', Component: NowPage },
      { path: '/devices', Component: DevicesPage },
      { path: '/connections', Component: ConnectionsPage },
      { path: '/logs', Component: LogsPage },
      { path: '/routes', Component: RoutesPage },
      { path: '/proxies', Component: ProxyPage },
      { path: '/rules', Component: RulesPage },
      { path: '/profile', Component: SourcesPage },
      { path: '/settings', Component: SettingPage },
      { path: '/tests', Component: TestsPage },
      { path: '/unlock', Component: UnlockPage },
    ],
  },
])
