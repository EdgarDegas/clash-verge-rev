import { Box, ButtonBase, Typography } from '@mui/material'
import type { ReactNode } from 'react'

interface Props {
  title: ReactNode
  secondary?: ReactNode
  start?: ReactNode
  end?: ReactNode
  selected?: boolean
  /** Rows of a plain list sit on lines; rows to choose from sit on fills. */
  lined?: boolean
  onClick?: () => void
}

export const ListRow = ({
  title,
  secondary,
  start,
  end,
  selected,
  lined,
  onClick,
}: Props) => {
  const content = (
    <>
      {start}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 620 }}>
          {title}
        </Typography>
        {secondary && (
          <Typography noWrap color="textSecondary" sx={{ fontSize: 13 }}>
            {secondary}
          </Typography>
        )}
      </Box>
      {end}
    </>
  )
  const layout = {
    display: 'flex',
    alignItems: 'center',
    gap: 1.5,
    width: 1,
    minHeight: 48,
    boxSizing: 'border-box',
    textAlign: 'start',
  } as const

  if (!onClick)
    return (
      <Box
        sx={{
          ...layout,
          py: 1,
          px: lined ? 0 : 1.5,
          borderBottom: lined ? '1px solid var(--divider-color)' : 0,
          '&:last-child': { borderBottom: 0 },
        }}
      >
        {content}
      </Box>
    )

  return (
    <ButtonBase
      disableRipple
      aria-pressed={selected}
      onClick={onClick}
      sx={{
        ...layout,
        py: 1,
        px: 1.5,
        borderRadius: '10px',
        bgcolor: selected ? 'var(--fill-color)' : 'transparent',
        '&:hover': { bgcolor: 'var(--fill-color)' },
      }}
    >
      {content}
    </ButtonBase>
  )
}

export const Dot = ({ color }: { color: string }) => (
  <Box
    aria-hidden
    sx={{
      width: 12,
      height: 12,
      borderRadius: '50%',
      flexShrink: 0,
      bgcolor: color,
    }}
  />
)
