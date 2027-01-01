import { MoreHorizRounded } from '@mui/icons-material'
import { IconButton, Menu, MenuItem } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

interface OverflowMenuItem {
  label: string
  onClick: () => void
  disabled?: boolean
}

/** Holds the page actions that are used too rarely to stay visible. */
export const OverflowMenu = ({ items }: { items: OverflowMenuItem[] }) => {
  const { t } = useTranslation()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  return (
    <>
      <IconButton
        size="small"
        color="inherit"
        title={t('shared.actions.more')}
        aria-label={t('shared.actions.more')}
        aria-haspopup="menu"
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        <MoreHorizRounded />
      </IconButton>
      <Menu
        open={!!anchorEl}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { sx: { py: 0.5 } } }}
      >
        {items.map(({ label, onClick, disabled }) => (
          <MenuItem
            key={label}
            dense
            disabled={disabled}
            onClick={() => {
              setAnchorEl(null)
              onClick()
            }}
          >
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
