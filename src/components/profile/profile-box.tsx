import { Box, styled } from '@mui/material'

export const ProfileBox = styled(Box)(
  ({ theme, 'aria-selected': selected }) => ({
    position: 'relative',
    display: 'block',
    cursor: 'pointer',
    textAlign: 'left',
    padding: '14px 12px',
    boxSizing: 'border-box',
    borderRadius: '12px',
    backgroundColor: selected ? 'var(--fill-color)' : 'transparent',
    color: theme.palette.text.secondary,
    '& h2': { color: theme.palette.text.primary },
    '&:hover': { backgroundColor: 'var(--fill-color)' },
  }),
)
