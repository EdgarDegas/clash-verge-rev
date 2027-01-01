import { SpeedRounded } from '@mui/icons-material'
import { Box, Button, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { BasePage, BaseSegmented } from '@/components/base'
import { CoreProblem } from '@/components/network/core-problem'
import {
  formatSpeed,
  sumSpeed,
  useDeviceConnections,
} from '@/components/network/flows'
import { HealthChecks } from '@/components/network/health-checks'
import { NetworkMap } from '@/components/network/network-map'
import { useInternetCheck } from '@/components/network/use-internet-check'
import { useSpeedTest } from '@/components/network/use-speed-test'
import { CLASH_MODES } from '@/hooks/clash-mode'
import { useClashModeController } from '@/hooks/use-clash-mode-controller'
import { useSystemState } from '@/hooks/use-system-state'

const NowPage = () => {
  const { t } = useTranslation()
  const { runningMode, isLoading } = useSystemState()
  const { active } = useDeviceConnections()
  const { currentMode, onChangeMode } = useClashModeController()
  const running = runningMode !== 'NotRunning'
  const internet = useInternetCheck(running)
  const speedTest = useSpeedTest()

  const devices = new Set(active.map((flow) => flow.device)).size

  const title = isLoading
    ? t('home.now.status.checking')
    : !running
      ? t('home.now.status.offline')
      : internet.state === 'bad'
        ? t('home.now.status.noInternet')
        : t('home.now.status.online')

  const summary =
    !running && !isLoading
      ? t('home.now.status.coreStopped')
      : t(
          devices === 1 ? 'home.now.status.usageOne' : 'home.now.status.usage',
          {
            number: devices,
            speed: formatSpeed(sumSpeed(active)),
          },
        )

  return (
    <BasePage
      title={title}
      subtitle={summary}
      contentStyle={{
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
      header={
        running && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {speedTest.available && (
              <Button
                variant="outlined"
                startIcon={<SpeedRounded />}
                loading={speedTest.testing}
                loadingPosition="start"
                onClick={speedTest.run}
                sx={{ height: 36 }}
              >
                {t('home.now.places.test')}
              </Button>
            )}
            <BaseSegmented
              ariaLabel={t('home.page.cards.proxyMode')}
              value={currentMode}
              options={CLASH_MODES.map((mode) => ({
                value: mode,
                label: t(`home.now.modes.${mode}`),
              }))}
              onChange={onChangeMode}
            />
          </Box>
        )
      }
    >
      {!running && !isLoading ? (
        <CoreProblem />
      ) : active.length > 0 ? (
        <NetworkMap flows={active} />
      ) : (
        <Box
          sx={{
            flex: 1,
            minHeight: 220,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Typography color="textSecondary">
            {t('home.now.map.empty')}
          </Typography>
        </Box>
      )}
      <HealthChecks running={running} internet={internet} />
    </BasePage>
  )
}

export default NowPage
