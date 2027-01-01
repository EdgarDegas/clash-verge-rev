import { ChevronRightRounded } from '@mui/icons-material'
import {
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListSubheader,
  Typography,
} from '@mui/material'
import CircularProgress from '@mui/material/CircularProgress'
import React, { ReactNode, useState } from 'react'

import isAsyncFunction from '@/utils/is-async-function'

interface ItemProps {
  'data-setting-target'?: string
  label: ReactNode
  children?: ReactNode
  secondary?: ReactNode
  /** Current value, shown as plain text at the end of the row. */
  value?: ReactNode
  /** Opens something. A row with a control or an action has no onClick. */
  onClick?: () => void | Promise<any>
  /** Does something on the spot. */
  action?: { label: string; run: () => void | Promise<any> }
}

export const SettingItem: React.FC<ItemProps> = ({
  'data-setting-target': searchTarget,
  label,
  children,
  secondary,
  value,
  onClick,
  action,
}) => {
  const clickable = !!onClick

  const valueText = value != null && (
    <Typography variant="body2" color="textSecondary" noWrap sx={{ ml: 2 }}>
      {value}
    </Typography>
  )

  const [isLoading, setIsLoading] = useState(false)
  const run = (task: () => void | Promise<any>) => {
    if (!isAsyncFunction(task)) return void task()
    setIsLoading(true)
    void (task() as Promise<any>).finally(() => setIsLoading(false))
  }

  return clickable ? (
    <ListItem data-setting-target={searchTarget} disablePadding>
      <ListItemButton
        onClick={() => run(onClick)}
        disabled={isLoading}
        // The fill reaches past the text, which stays in line with other rows.
        sx={{
          minHeight: 46,
          py: '5px',
          px: 1.5,
          mx: -1.5,
          borderRadius: '10px',
        }}
      >
        <ListItemText primary={label} secondary={secondary} />
        {valueText}
        {isLoading ? (
          <CircularProgress color="inherit" size={20} />
        ) : (
          <ChevronRightRounded sx={{ color: 'text.secondary' }} />
        )}
      </ListItemButton>
    </ListItem>
  ) : (
    <ListItem
      data-setting-target={searchTarget}
      sx={{
        py: '5px',
        px: 0,
        minHeight: 46,
      }}
    >
      <ListItemText primary={label} secondary={secondary} />
      {valueText}
      {action && (
        <Button
          size="small"
          variant="outlined"
          loading={isLoading}
          onClick={() => run(action.run)}
          sx={{ ml: 2, flexShrink: 0 }}
        >
          {action.label}
        </Button>
      )}
      {children}
    </ListItem>
  )
}

export const SettingList: React.FC<{
  title?: string
  children: ReactNode
}> = ({ title, children }) => (
  <List
    disablePadding
    sx={{
      '& .MuiListItemText-primary': { fontSize: 14, fontWeight: 560 },
      '& > .MuiListItem-root': {
        borderBottom: '1px solid var(--divider-color)',
      },
      '& > .MuiListItem-root:last-child': { borderBottom: 0 },
    }}
  >
    {title && (
      <ListSubheader
        sx={[
          {
            background: 'transparent',
            px: 0,
            fontSize: '14px',
            fontWeight: '680',
            lineHeight: '36px',
          },
          ({ palette }) => {
            return {
              color: palette.text.primary,
            }
          },
        ]}
        disableSticky
      >
        {title}
      </ListSubheader>
    )}

    {children}
  </List>
)
