import { ButtonBase } from '@mui/material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'

import { mainPages } from '@/pages/_navigation-meta'
import getSystem from '@/utils/get-system'

import { FindDialog } from './find-dialog'
import { UpdateButton } from './update-button'

const SHORTCUT = getSystem() === 'macos' ? '⌘K' : 'Ctrl K'

export const LayoutTopbar = () => {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [finding, setFinding] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        setFinding(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="the-topbar">
      <nav aria-label={t('layout.components.navigation.label')}>
        {mainPages.map(({ label, path, covers }) => {
          const current = (covers as readonly string[]).includes(pathname)
          return (
            <ButtonBase
              key={path}
              disableRipple
              aria-current={current ? 'page' : undefined}
              onClick={() => void navigate(path)}
              sx={{
                px: { xs: 1.1, sm: 1.6 },
                height: 34,
                flexShrink: 0,
                borderRadius: '8px',
                fontSize: 14,
                fontWeight: 560,
                color: current ? 'text.primary' : 'text.secondary',
                bgcolor: current ? 'var(--fill-color)' : 'transparent',
                '&:hover': { color: 'text.primary' },
              }}
            >
              {t(label)}
            </ButtonBase>
          )
        })}
      </nav>
      <UpdateButton />
      <ButtonBase
        disableRipple
        onClick={() => setFinding(true)}
        sx={{
          gap: 2,
          px: 1.5,
          height: 34,
          borderRadius: '8px',
          fontSize: 14,
          color: 'text.secondary',
          bgcolor: 'var(--fill-color)',
        }}
      >
        {t('home.now.find.button')}
        <kbd style={{ fontFamily: 'inherit' }}>{SHORTCUT}</kbd>
      </ButtonBase>
      {finding && <FindDialog onClose={() => setFinding(false)} />}
    </div>
  )
}
