import { useTranslation } from 'react-i18next'

import { THIS_MAC, useDeviceNames } from './flows'

/** Plain names for devices, routes and places. */
export const useNames = () => {
  const { t } = useTranslation()
  const [names] = useDeviceNames()

  return {
    device: (id: string) =>
      names[id] || (id === THIS_MAC ? t('home.now.names.thisMac') : id),
    route: (name: string) => {
      if (name === 'DIRECT') return t('home.now.names.direct')
      if (name.startsWith('REJECT')) return t('home.now.names.blocked')
      if (name === 'GLOBAL') return t('home.now.names.everything')
      return name
    },
    place: (name: string) => {
      if (name === 'DIRECT') return t('home.now.names.ownLine')
      if (name.startsWith('REJECT')) return t('home.now.names.blocked')
      return name
    },
  }
}
