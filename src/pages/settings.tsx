import { Box, Stack } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { BasePage, SplitView } from '@/components/base'
import { ListRow } from '@/components/network/list-row'
import { SettingAbout } from '@/components/setting/setting-about'
import { SettingAdvanced } from '@/components/setting/setting-advanced'
import { SettingAppearance } from '@/components/setting/setting-appearance'
import { SettingCore } from '@/components/setting/setting-core'
import { SettingGeneral } from '@/components/setting/setting-general'
import { SettingMain } from '@/components/setting/setting-main'
import { SettingNetwork } from '@/components/setting/setting-network'
import { SettingRecovery } from '@/components/setting/setting-recovery'
import {
  EXPERT_CATEGORIES,
  type SettingsCategory,
} from '@/components/setting/settings-catalog'
import { SettingsLocator } from '@/components/setting/settings-locator'

const EXPERT_CONTENT: Record<
  (typeof EXPERT_CATEGORIES)[number],
  React.ReactNode
> = {
  network: <SettingNetwork />,
  core: <SettingCore />,
  app: (
    <>
      <SettingGeneral />
      <SettingAppearance />
      <SettingAbout />
    </>
  ),
  files: <SettingAdvanced />,
}

/** Stays mounted while hidden, because Find opens settings from any part. */
const Part = ({
  category,
  shown,
  children,
}: {
  category: SettingsCategory
  shown: boolean
  children: React.ReactNode
}) => (
  <Stack
    data-settings-category={category}
    spacing={3.5}
    style={{ display: shown ? undefined : 'none' }}
  >
    {children}
  </Stack>
)

const SettingPage = () => {
  const { t } = useTranslation()

  return (
    <SettingsLocator>
      {({ category, onCategoryChange }) => {
        const isExpert = category !== 'main' && category !== 'recovery'
        const title = isExpert
          ? t('settings.page.expert')
          : category === 'recovery'
            ? t('settings.main.goBack')
            : t('settings.page.title')
        return (
          <BasePage
            title={title}
            back={category === 'main' ? undefined : '/settings'}
          >
            <Part category="main" shown={category === 'main'}>
              <SettingMain />
            </Part>
            <Part category="recovery" shown={category === 'recovery'}>
              <SettingRecovery />
            </Part>
            <Box sx={{ display: isExpert ? undefined : 'none' }}>
              <SplitView
                list={EXPERT_CATEGORIES.map((value) => (
                  <ListRow
                    key={value}
                    title={t(`settings.page.categories.${value}`)}
                    secondary={t(`settings.page.captions.${value}`)}
                    selected={value === category}
                    onClick={() => onCategoryChange(value)}
                  />
                ))}
              >
                {EXPERT_CATEGORIES.map((value) => (
                  <Part key={value} category={value} shown={value === category}>
                    {EXPERT_CONTENT[value]}
                  </Part>
                ))}
              </SplitView>
            </Box>
          </BasePage>
        )
      }}
    </SettingsLocator>
  )
}

export default SettingPage
