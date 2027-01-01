import { useTranslation } from 'react-i18next'

import { Switch, switchChangeValue } from '@/components/base'
import { useVerge } from '@/hooks/use-verge'
import { showNotice } from '@/services/notice-service'
import type { TranslationKey } from '@/types/generated/i18n-keys'

import { GuardState } from './guard-state'
import { SettingItem } from './setting-comp'

type BooleanField = {
  [K in keyof IVergeConfig]-?: IVergeConfig[K] extends
    | boolean
    | null
    | undefined
    ? K
    : never
}[keyof IVergeConfig]

interface Props {
  field: BooleanField
  label: TranslationKey
  tooltip?: TranslationKey
  defaultValue?: boolean
  /** The row states the opposite of the stored field. */
  inverted?: boolean
}

/** A row that switches one boolean app setting on or off. */
export const VergeSwitchItem = ({
  field,
  label,
  tooltip,
  defaultValue = false,
  inverted = false,
}: Props) => {
  const { t } = useTranslation()
  const { verge, mutateVerge, patchVerge } = useVerge()

  return (
    <SettingItem
      data-setting-target={label}
      label={t(label)}
      secondary={tooltip && t(tooltip)}
    >
      <GuardState
        value={(verge?.[field] ?? defaultValue) !== inverted}
        valueProps="checked"
        onCatch={showNotice.error}
        onFormat={switchChangeValue}
        onChange={(value) =>
          mutateVerge((prev) => ({ ...prev, [field]: value !== inverted }))
        }
        onGuard={(value) => patchVerge({ [field]: value !== inverted })}
      >
        <Switch edge="end" />
      </GuardState>
    </SettingItem>
  )
}
