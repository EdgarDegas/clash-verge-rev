import { ToggleButton, ToggleButtonGroup } from '@mui/material'
import type { ReactNode } from 'react'

interface Option<T extends string> {
  value: T
  label: ReactNode
}

interface Props<T extends string> {
  value: T | undefined
  options: readonly Option<T>[]
  onChange: (value: T) => void
  ariaLabel?: string
  fullWidth?: boolean
}

export const BaseSegmented = <T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  fullWidth,
}: Props<T>) => (
  <ToggleButtonGroup
    exclusive
    size="small"
    aria-label={ariaLabel}
    fullWidth={fullWidth}
    value={value ?? null}
    // Clicking the selected segment reports null; the choice must stay.
    onChange={(_, next: T | null) => next !== null && onChange(next)}
    sx={({ palette }) => ({
      p: '3px',
      gap: '2px',
      maxWidth: '100%',
      boxSizing: 'border-box',
      overflowX: 'auto',
      scrollbarWidth: 'none',
      '&::-webkit-scrollbar': { display: 'none' },
      borderRadius: '10px',
      bgcolor: 'var(--fill-color)',
      '& .MuiToggleButton-root': {
        m: 0,
        px: 1.5,
        py: '4px',
        minHeight: 30,
        border: 0,
        borderRadius: '7px',
        fontSize: 13,
        lineHeight: 1.4,
        fontWeight: 500,
        textTransform: 'none',
        whiteSpace: 'nowrap',
        flexShrink: fullWidth ? 1 : 0,
        color: 'text.secondary',
        '&.Mui-selected, &.Mui-selected:hover': {
          fontWeight: 600,
          color: 'text.primary',
          bgcolor: palette.mode === 'light' ? '#fff' : '#454545',
        },
      },
    })}
  >
    {options.map((option) => (
      <ToggleButton key={option.value} value={option.value} disableRipple>
        {option.label}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
)
