import { Box, MenuItem, Select } from '@mui/material'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { BaseSegmented } from '@/components/base'
import { useVerge } from '@/hooks/use-verge'
import { listLocalBackup } from '@/services/cmds'
import { supportedLanguages } from '@/services/i18n'
import { showNotice } from '@/services/notice-service'
import { useQuery } from '@/services/query-client'

import { CoverageChoice } from './coverage-choice'
import { GuardState } from './mods/guard-state'
import { SettingItem, SettingList } from './mods/setting-comp'
import { VergeSwitchItem } from './mods/verge-switch-item'

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  ru: 'Русский',
  zh: '简体中文',
  fa: 'فارسی',
  tt: 'Татар',
  id: 'Bahasa Indonesia',
  ar: 'العربية',
  ko: '한국어',
  tr: 'Türkçe',
  de: 'Deutsch',
  es: 'Español',
  jp: '日本語',
  zhtw: '繁體中文',
  pt: 'Português',
  vi: 'Tiếng Việt',
}

const THEMES = ['light', 'dark', 'system'] as const

/** The settings a person changes; everything else is behind Expert. */
export const SettingMain = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { verge, mutateVerge, patchVerge } = useVerge()
  const { data: backups = [] } = useQuery({
    queryKey: ['listLocalBackup'],
    queryFn: listLocalBackup,
  })
  const lastSaved = backups
    .map((backup) => backup.last_modified)
    .sort()
    .at(-1)

  const onChangeData = (patch: Partial<IVergeConfig>) =>
    mutateVerge((prev) => ({ ...prev, ...patch }))

  return (
    <>
      <CoverageChoice />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          columnGap: 5,
          rowGap: 3,
          alignItems: 'start',
        }}
      >
        <SettingList title={t('settings.main.startingUp')}>
          <VergeSwitchItem
            field="enable_auto_launch"
            label="settings.main.openAtLogin"
          />
          <VergeSwitchItem
            field="enable_silent_start"
            label="settings.main.showWindow"
            inverted
          />
        </SettingList>
        <SettingList title={t('settings.main.look')}>
          <SettingItem
            data-setting-target="settings.components.verge.basic.fields.language"
            label={t('settings.components.verge.basic.fields.language')}
          >
            <GuardState
              value={verge?.language ?? 'en'}
              onCatch={showNotice.error}
              onFormat={(e: any) => e.target.value}
              onChange={(language) => onChangeData({ language })}
              onGuard={(language) => patchVerge({ language })}
            >
              <Select
                size="small"
                sx={{ width: 140, '> div': { py: '7.5px' } }}
              >
                {supportedLanguages.map((code) => (
                  <MenuItem key={code} value={code}>
                    {LANGUAGE_NAMES[code] ?? code}
                  </MenuItem>
                ))}
              </Select>
            </GuardState>
          </SettingItem>
          <SettingItem
            data-setting-target="settings.components.verge.basic.fields.themeMode"
            label={t('settings.main.colors')}
          >
            <GuardState
              value={verge?.theme_mode}
              onCatch={showNotice.error}
              onChange={(theme_mode) => onChangeData({ theme_mode })}
              onGuard={(theme_mode) => patchVerge({ theme_mode })}
            >
              <ThemeChoice />
            </GuardState>
          </SettingItem>
        </SettingList>
      </Box>
      <SettingList>
        <SettingItem
          label={t('settings.main.goBack')}
          secondary={
            lastSaved
              ? t('settings.main.lastSaved', {
                  time: dayjs(lastSaved).format('YYYY-MM-DD HH:mm'),
                })
              : t('settings.main.neverSaved')
          }
          onClick={() =>
            void navigate('/settings', { state: { category: 'recovery' } })
          }
        />
        <SettingItem
          label={t('tests.page.title')}
          secondary={t('settings.main.testsText')}
          onClick={() => void navigate('/tests')}
        />
        <SettingItem
          label={t('settings.page.expert')}
          secondary={t('settings.main.expertText')}
          onClick={() =>
            void navigate('/settings', { state: { category: 'network' } })
          }
        />
      </SettingList>
    </>
  )
}

type Theme = NonNullable<IVergeConfig['theme_mode']>

const ThemeChoice = ({
  value,
  onChange,
}: {
  value?: Theme
  onChange?: (value: Theme) => void
}) => {
  const { t } = useTranslation()
  return (
    <BaseSegmented
      ariaLabel={t('settings.main.colors')}
      value={value}
      options={THEMES.map((theme) => ({
        value: theme,
        label: t(`settings.sections.appearance.${theme}`),
      }))}
      onChange={(theme) => onChange?.(theme)}
    />
  )
}
