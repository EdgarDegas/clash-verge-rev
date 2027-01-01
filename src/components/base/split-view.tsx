import { Box } from '@mui/material'
import type { ReactNode } from 'react'

/** A list to choose from beside what was chosen; stacked when narrow. */
export const SplitView = ({
  list,
  children,
}: {
  list: ReactNode
  children: ReactNode
}) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: 'minmax(210px, 34%) 1fr' },
      gap: { xs: 2.5, sm: 3.5 },
      alignItems: 'start',
      '& > *': { minWidth: 0 },
    }}
  >
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        mx: -1.5,
        position: { sm: 'sticky' },
        top: 0,
        maxHeight: { sm: 'calc(100vh - 190px)' },
        overflowY: { sm: 'auto' },
      }}
    >
      {list}
    </Box>
    <Box>{children}</Box>
  </Box>
)
