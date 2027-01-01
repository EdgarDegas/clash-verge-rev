import {
  InputAdornment,
  ListItem,
  ListItemText,
  MenuItem,
  Select,
  TextField,
} from '@mui/material'
import { useTranslation } from 'react-i18next'

import { Switch, switchChangeValue } from '@/components/base'
import { DEFAULT_HOVER_DELAY } from '@/components/proxy/proxy-group-navigator'
import { useVerge } from '@/hooks/use-verge'
import { useWindowDecorations } from '@/hooks/use-window'
import { showNotice } from '@/services/notice-service'

import { GuardState } from './guard-state'
import { SettingItem, SettingList } from './setting-comp'
import { VergeSwitchItem } from './verge-switch-item'

const PROXY_LAYOUT_COLUMN_VALUES = [1, 2, 3, 4, 5]

const clampHoverDelay = (value: number) => {
  if (!Number.isFinite(value)) {
    return DEFAULT_HOVER_DELAY
  }
  return Math.min(5000, Math.max(0, Math.round(value)))
}

export const WindowLayoutSettings = () => {
  const { t } = useTranslation()
  const { verge, patchVerge, mutateVerge } = useVerge()
  const { decorated, toggleDecorations } = useWindowDecorations()

  const onError = (err: any) => {
    showNotice.error(err)
  }
  const onChangeData = (patch: Partial<IVergeConfig>) => {
    mutateVerge((prev) => ({ ...prev, ...patch }))
  }

  return (
    <SettingList title={t('settings.components.verge.layout.title')}>
      <SettingItem
        data-setting-target="settings.components.verge.layout.fields.preferSystemTitlebar"
        label={t(
          'settings.components.verge.layout.fields.preferSystemTitlebar',
        )}
      >
        <GuardState
          value={decorated ?? false}
          valueProps="checked"
          onCatch={onError}
          onFormat={switchChangeValue}
          onChange={async () => {
            await toggleDecorations()
          }}
        >
          <Switch edge="end" />
        </GuardState>
      </SettingItem>
      <VergeSwitchItem
        field="traffic_graph"
        label="settings.components.verge.layout.fields.trafficGraph"
        defaultValue
      />
      <VergeSwitchItem
        field="enable_memory_usage"
        label="settings.components.verge.layout.fields.memoryUsage"
        defaultValue
      />
      <VergeSwitchItem
        field="pause_render_traffic_stats_on_blur"
        label="settings.components.verge.layout.fields.pauseRenderTrafficStatsOnBlur"
        defaultValue
      />
      <ListItem
        data-setting-target="settings.components.verge.layout.fields.toastPosition"
        sx={{ py: '5px', minHeight: 44 }}
      >
        <ListItemText
          primary={t('settings.components.verge.layout.fields.toastPosition')}
        />
        <GuardState
          value={verge?.notice_position ?? 'top-right'}
          onCatch={onError}
          onFormat={(e: any) => e.target.value}
          onChange={(value) => onChangeData({ notice_position: value })}
          onGuard={(value) => patchVerge({ notice_position: value })}
        >
          <Select size="small" sx={{ width: 180, '> div': { py: '7.5px' } }}>
            <MenuItem value="top-right">
              {t(
                'settings.components.verge.layout.options.toastPosition.topRight',
              )}
            </MenuItem>
            <MenuItem value="top-left">
              {t(
                'settings.components.verge.layout.options.toastPosition.topLeft',
              )}
            </MenuItem>
            <MenuItem value="bottom-right">
              {t(
                'settings.components.verge.layout.options.toastPosition.bottomRight',
              )}
            </MenuItem>
            <MenuItem value="bottom-left">
              {t(
                'settings.components.verge.layout.options.toastPosition.bottomLeft',
              )}
            </MenuItem>
          </Select>
        </GuardState>
      </ListItem>
      <SettingItem
        data-setting-target="settings.modals.misc.fields.proxyLayoutColumns"
        label={t('settings.modals.misc.fields.proxyLayoutColumns')}
      >
        <GuardState
          value={verge?.proxy_layout_column || 6}
          onCatch={onError}
          onFormat={(e: any) => e.target.value}
          onChange={(value) => onChangeData({ proxy_layout_column: value })}
          onGuard={(value) => patchVerge({ proxy_layout_column: value })}
        >
          <Select size="small" sx={{ width: 160, '> div': { py: '7.5px' } }}>
            <MenuItem value={6} key={6}>
              {t('settings.modals.misc.options.proxyLayoutColumns.auto')}
            </MenuItem>
            {PROXY_LAYOUT_COLUMN_VALUES.map((i) => (
              <MenuItem value={i} key={i}>
                {i}
              </MenuItem>
            ))}
          </Select>
        </GuardState>
      </SettingItem>
      <VergeSwitchItem
        field="enable_group_icon"
        label="settings.components.verge.layout.fields.proxyGroupIcon"
        defaultValue
      />
      <VergeSwitchItem
        field="enable_hover_jump_navigator"
        label="settings.components.verge.layout.fields.hoverNavigator"
        tooltip="settings.components.verge.layout.tooltips.hoverNavigator"
        defaultValue
      />
      <ListItem
        data-setting-target="settings.components.verge.layout.fields.hoverNavigatorDelay"
        sx={{ py: '5px', minHeight: 44 }}
      >
        <ListItemText
          primary={t(
            'settings.components.verge.layout.fields.hoverNavigatorDelay',
          )}
          secondary={t(
            'settings.components.verge.layout.tooltips.hoverNavigatorDelay',
          )}
        />
        <GuardState
          value={verge?.hover_jump_navigator_delay ?? DEFAULT_HOVER_DELAY}
          waitTime={400}
          onCatch={onError}
          onFormat={(e: any) => clampHoverDelay(Number(e.target.value))}
          onChange={(value) =>
            onChangeData({
              hover_jump_navigator_delay: clampHoverDelay(value),
            })
          }
          onGuard={(value) =>
            patchVerge({ hover_jump_navigator_delay: clampHoverDelay(value) })
          }
        >
          <TextField
            type="number"
            size="small"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            sx={{ width: 120 }}
            disabled={!(verge?.enable_hover_jump_navigator ?? true)}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    {t('shared.units.milliseconds')}
                  </InputAdornment>
                ),
              },
              htmlInput: {
                min: 0,
                max: 5000,
                step: 20,
              },
            }}
          />
        </GuardState>
      </ListItem>
    </SettingList>
  )
}
