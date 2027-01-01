import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'

import { BaseSegmented } from '@/components/base'
import type { TranslationKey } from '@/types/generated/i18n-keys'

interface Props {
  tabs: readonly { label: TranslationKey; path: string }[]
}

/** Switches between the routes that share one sidebar entry. */
export const PageTabs = ({ tabs }: Props) => {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  return (
    <BaseSegmented
      value={pathname}
      options={tabs.map(({ label, path }) => ({
        value: path,
        label: t(label),
      }))}
      onChange={(path) => void navigate(path)}
    />
  )
}
