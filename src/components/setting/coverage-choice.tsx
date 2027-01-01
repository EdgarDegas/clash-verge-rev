import {
  BlockRounded,
  HomeRounded,
  LaptopMacRounded,
} from '@mui/icons-material'
import { Box, Button, ButtonBase, Typography } from '@mui/material'
import { useLockFn } from 'ahooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BaseDialog } from '@/components/base'
import { useCoverage, type Coverage } from '@/hooks/use-coverage'
import { useDisplayedMixedPort } from '@/hooks/use-displayed-mixed-port'
import { showNotice } from '@/services/notice-service'

const CHOICES = [
  { value: 'home', Icon: HomeRounded },
  { value: 'mac', Icon: LaptopMacRounded },
  { value: 'none', Icon: BlockRounded },
] as const satisfies readonly { value: Coverage; Icon: typeof HomeRounded }[]

/** The one choice of whose traffic goes through this computer. */
export const CoverageChoice = () => {
  const { t } = useTranslation()
  const port = useDisplayedMixedPort()
  const {
    tun,
    coverage,
    setCoverage,
    canShare,
    endsAtRestart,
    keepAfterRestart,
  } = useCoverage()
  const [asking, setAsking] = useState<Coverage | null>(null)

  const apply = useLockFn(async (next: Coverage) => {
    try {
      await setCoverage(next)
    } catch (error) {
      showNotice.error(error)
    }
  })

  const onChoose = (next: Coverage) => {
    // Leaving "home" cuts off every device that relies on this computer.
    if (coverage === 'home' && next !== 'home') setAsking(next)
    else void apply(next)
  }

  return (
    <section data-setting-target="settings.coverage.title">
      <Typography
        component="h2"
        sx={{ fontSize: 17, fontWeight: 680, mb: 1.5 }}
      >
        {t('settings.coverage.title')}
      </Typography>
      <Box
        role="radiogroup"
        aria-label={t('settings.coverage.title')}
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
          gap: 1.25,
        }}
      >
        {CHOICES.filter(({ value }) => value !== 'home' || canShare).map(
          ({ value, Icon }) => {
            const selected = value === coverage
            return (
              <ButtonBase
                key={value}
                role="radio"
                aria-checked={selected}
                disableRipple
                onClick={() => onChoose(value)}
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'row', sm: 'column' },
                  alignItems: { xs: 'center', sm: 'flex-start' },
                  justifyContent: 'flex-start',
                  gap: { xs: 1.75, sm: 1.25 },
                  p: 2,
                  textAlign: 'start',
                  borderRadius: '14px',
                  border: '2px solid',
                  borderColor: selected ? 'text.primary' : 'transparent',
                  bgcolor: selected ? 'var(--card-color)' : 'var(--fill-color)',
                  '&:hover': {
                    borderColor: selected
                      ? 'text.primary'
                      : 'var(--line-color)',
                  },
                }}
              >
                <Icon
                  sx={{
                    fontSize: 28,
                    color: selected ? 'text.primary' : 'text.secondary',
                  }}
                />
                <Box>
                  <Typography sx={{ fontSize: 15, fontWeight: 680 }}>
                    {t(`settings.coverage.${value}`)}
                  </Typography>
                  <Typography
                    color="textSecondary"
                    sx={{ fontSize: 13, lineHeight: 1.45, mt: 0.25 }}
                  >
                    {value === 'mac' && selected && !tun
                      ? t('settings.coverage.macAppsText')
                      : t(`settings.coverage.${value}Text`, { port })}
                  </Typography>
                </Box>
              </ButtonBase>
            )
          },
        )}
      </Box>
      {endsAtRestart && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
            mt: 1.25,
            p: '10px 10px 10px 16px',
            borderRadius: '12px',
            bgcolor: 'var(--problem-color)',
          }}
        >
          <Typography sx={{ fontSize: 14 }}>
            {t('settings.coverage.untilRestart')}
          </Typography>
          <Button
            variant="contained"
            size="small"
            onClick={() => void keepAfterRestart()}
          >
            {t('settings.coverage.keep')}
          </Button>
        </Box>
      )}
      <BaseDialog
        open={asking !== null}
        title={t('settings.coverage.offTitle')}
        okBtn={t('settings.coverage.offConfirm')}
        cancelBtn={t('shared.actions.cancel')}
        contentSx={{ width: { xs: 320, sm: 420 } }}
        onCancel={() => setAsking(null)}
        onClose={() => setAsking(null)}
        onOk={() => {
          if (asking) void apply(asking)
          setAsking(null)
        }}
      >
        <Typography variant="body2">
          {t('settings.coverage.offText')}
        </Typography>
      </BaseDialog>
    </section>
  )
}
