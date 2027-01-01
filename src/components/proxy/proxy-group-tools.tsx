import CheckRounded from '@mui/icons-material/CheckRounded'
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded'
import NetworkCheckRounded from '@mui/icons-material/NetworkCheckRounded'
import SearchOffRounded from '@mui/icons-material/SearchOffRounded'
import SearchRounded from '@mui/icons-material/SearchRounded'
import {
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  type SxProps,
  TextField,
} from '@mui/material'
import { useDebounceFn } from 'ahooks'
import { memo, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'

import { useVerge } from '@/hooks/use-verge'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'
import { isValidUrl } from '@/utils/network'

import { BaseSearchBox, type SearchState } from '../base'

import type { HeadState } from './use-head-state'

const SORT_OPTIONS = [
  { value: 0, label: 'proxies.page.tooltips.sortDefault' },
  { value: 1, label: 'proxies.page.tooltips.sortDelay' },
  { value: 2, label: 'proxies.page.tooltips.sortName' },
] as const

interface Props {
  sx?: SxProps
  side?: 'left' | 'right'
  /** The group has no collapsed state, as GLOBAL in global mode. */
  alwaysOpen?: boolean
  url?: string
  groupName: string
  headState: HeadState
  onLocation: (groupName: string) => void
  onCheckDelay: (groupName: string) => void
  onHeadState: (groupName: string, val: Partial<HeadState>) => void
}

export const ProxyGroupTools = memo(function ProxyGroupTools(props: Props) {
  const {
    sx,
    side = 'right',
    alwaysOpen = false,
    url,
    groupName,
    headState,
    onCheckDelay,
    onHeadState,
    onLocation,
  } = props

  const {
    showType,
    sortType,
    filterText,
    textState,
    testUrl,
    filterMatchCase,
    filterMatchWholeWord,
    filterUseRegularExpression,
  } = headState

  const { t } = useTranslation()

  const { verge } = useVerge()
  const defaultLatencyUrl =
    verge?.default_latency_test?.trim() ||
    'http://cp.cloudflare.com/generate_204'

  const inputRef = useRef<HTMLInputElement>(null)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)

  useEffect(() => {
    delayManager.setUrl(groupName, testUrl?.trim() || url || defaultLatencyUrl)
  }, [groupName, testUrl, defaultLatencyUrl, url])

  // 过滤输入是高频操作，且每次都会触发整组代理的重新过滤/排序与虚拟列表重渲染，
  // 因此对写入 headState 的动作做防抖，避免每输入一个字符就过滤一次。
  const { run: applyFilter, flush: flushFilter } = useDebounceFn(
    (state: SearchState) => {
      onHeadState(groupName, {
        filterText: state.text,
        filterMatchCase: state.matchCase,
        filterMatchWholeWord: state.matchWholeWord,
        filterUseRegularExpression: state.useRegularExpression,
      })
    },
    { wait: 600 },
  )

  // 关闭过滤框或卸载时立即应用最后一次输入，避免丢失未生效的过滤条件。
  useEffect(() => {
    if (textState !== 'filter') flushFilter()
  }, [textState, flushFilter])
  useEffect(() => () => flushFilter(), [flushFilter])

  const isOpen = alwaysOpen || headState.open

  const ensureOpen = () => {
    if (!isOpen)
      // eslint-disable-next-line @eslint-react/dom-no-flush-sync
      flushSync(() => onHeadState(groupName, { open: true }))
  }

  const toggleInput = (input: 'filter' | 'url') => {
    if (input === 'filter' && textState !== 'filter') ensureOpen()
    onHeadState(groupName, { textState: textState === input ? null : input })
    // After the menu has handed its focus back.
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const handleCheckDelay = () => {
    ensureOpen()
    // Remind the user that it is custom test url
    if (testUrl?.trim() && textState !== 'filter') {
      onHeadState(groupName, { textState: 'url' })
    }
    if (testUrl?.trim() && !isValidUrl(testUrl)) {
      showNotice.warning('proxies.feedback.warnings.invalidTestUrl')
      return
    }
    onCheckDelay(groupName)
  }

  const textInput = (
    <>
      {textState === 'filter' && (
        <Box sx={{ flex: '1 1 auto' }}>
          <BaseSearchBox
            inputRef={inputRef}
            defaultValue={filterText}
            matchCase={filterMatchCase}
            matchWholeWord={filterMatchWholeWord}
            useRegularExpression={filterUseRegularExpression}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            onSearch={(_, state) => applyFilter(state)}
          />
        </Box>
      )}

      {textState === 'url' && (
        <TextField
          inputRef={inputRef}
          autoComplete="new-password"
          hiddenLabel
          autoSave="off"
          value={testUrl}
          size="small"
          variant="outlined"
          placeholder={t('proxies.page.placeholders.delayCheckUrl')}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
          onChange={(e) => onHeadState(groupName, { testUrl: e.target.value })}
          sx={{ flex: '1 1 auto', input: { py: 0.65, px: 1 } }}
        />
      )}
    </>
  )

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: side === 'left' ? 'start' : 'end',
        alignItems: 'center',
        gap: 0.5,
        height: 36,
        flex: 1,
        ml: side === 'left' ? 0 : 2,
        ...sx,
      }}
    >
      {side === 'right' && textInput}

      {isOpen && (
        <IconButton
          size="small"
          color={filterText ? 'primary' : 'inherit'}
          title={t('proxies.page.tooltips.filter')}
          aria-label={t('proxies.page.tooltips.filter')}
          onClick={(e) => {
            e.stopPropagation()
            toggleInput('filter')
          }}
        >
          {textState === 'filter' ? (
            <SearchOffRounded fontSize="inherit" />
          ) : (
            <SearchRounded fontSize="inherit" />
          )}
        </IconButton>
      )}

      <IconButton
        size="small"
        color="inherit"
        title={t('proxies.page.tooltips.delayCheck')}
        aria-label={t('proxies.page.tooltips.delayCheck')}
        onClick={(e) => {
          e.stopPropagation()
          handleCheckDelay()
        }}
      >
        <NetworkCheckRounded fontSize="inherit" />
      </IconButton>

      <IconButton
        size="small"
        color="inherit"
        title={t('shared.actions.more')}
        aria-label={t('shared.actions.more')}
        aria-haspopup="menu"
        onClick={(e) => {
          e.stopPropagation()
          setMenuAnchor(e.currentTarget)
        }}
      >
        <MoreHorizRounded fontSize="inherit" />
      </IconButton>

      <Menu
        open={!!menuAnchor}
        anchorEl={menuAnchor}
        // The menu is a React child of the header button, which toggles on click.
        onClick={(e) => {
          e.stopPropagation()
          setMenuAnchor(null)
        }}
        slotProps={{ list: { dense: true, sx: { py: 0.5 } } }}
      >
        <MenuItem
          onClick={() => {
            ensureOpen()
            onLocation(groupName)
          }}
        >
          <ListItemIcon />
          {t('proxies.page.tooltips.locate')}
        </MenuItem>
        <Divider />
        {SORT_OPTIONS.map(({ value, label }) => (
          <MenuItem
            key={value}
            role="menuitemradio"
            aria-checked={sortType === value}
            onClick={() => {
              ensureOpen()
              onHeadState(groupName, { sortType: value })
            }}
          >
            <ListItemIcon>
              {sortType === value && <CheckRounded fontSize="small" />}
            </ListItemIcon>
            {t(label)}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          onClick={() => {
            ensureOpen()
            onHeadState(groupName, { showType: !showType })
          }}
        >
          <ListItemIcon />
          {showType
            ? t('proxies.page.tooltips.showBasic')
            : t('proxies.page.tooltips.showDetail')}
        </MenuItem>
        <MenuItem onClick={() => toggleInput('url')}>
          <ListItemIcon>
            {textState === 'url' && <CheckRounded fontSize="small" />}
          </ListItemIcon>
          {t('proxies.page.tooltips.delayCheckUrl')}
        </MenuItem>
      </Menu>
      {side === 'left' && textInput}
    </Box>
  )
})
