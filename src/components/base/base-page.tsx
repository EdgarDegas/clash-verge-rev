import { ArrowBackRounded } from '@mui/icons-material'
import { Box, IconButton, Typography } from '@mui/material'
import { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { BaseErrorBoundary } from './base-error-boundary'

interface Props {
  title?: ReactNode // the page title
  subtitle?: ReactNode // one line below the title
  back?: string // the page this one was opened from
  tabs?: ReactNode // next to the title
  header?: ReactNode // page actions, at the end of the header
  toolbar?: ReactNode // filters and search for the content below
  contentStyle?: React.CSSProperties
  children?: ReactNode
  full?: boolean
}

export const BasePage: React.FC<Props> = (props) => {
  const {
    title,
    subtitle,
    back,
    tabs,
    header,
    toolbar,
    contentStyle,
    full,
    children,
  } = props
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <BaseErrorBoundary>
      <div className="base-page">
        <header>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              columnGap: 1.5,
              minWidth: 0,
            }}
          >
            {back && (
              <IconButton
                aria-label={t('shared.actions.back')}
                onClick={() => void navigate(back)}
                sx={{ ml: -1, color: 'text.primary' }}
              >
                <ArrowBackRounded />
              </IconButton>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography
                component="h1"
                sx={{
                  fontSize: back ? 22 : { xs: 27, sm: 32 },
                  fontWeight: 750,
                  lineHeight: 1.12,
                  letterSpacing: '-.02em',
                }}
              >
                {title}
              </Typography>
              {subtitle && (
                <Typography color="textSecondary" sx={{ mt: 0.5 }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
            {tabs}
          </Box>

          {header}
        </header>

        {toolbar && <div className="base-toolbar">{toolbar}</div>}

        <div className={full ? 'base-container no-padding' : 'base-container'}>
          <section>
            <div className="base-content" style={contentStyle}>
              {children}
            </div>
          </section>
        </div>
      </div>
    </BaseErrorBoundary>
  )
}
