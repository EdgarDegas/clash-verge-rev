import { GlobalStyles, Box } from '@mui/material'
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router'

import type { SettingEntry, SettingsCategory } from './settings-catalog'
import {
  SettingsSearchContext,
  type SearchDialog,
} from './settings-search-context'

interface SettingsTarget {
  entry?: SettingEntry
  category?: SettingsCategory
}

/** Shows the category or the single setting that the link here asked for. */
export function SettingsLocator({
  children,
}: {
  children: (state: {
    category: SettingsCategory
    onCategoryChange: (category: SettingsCategory) => void
  }) => ReactNode
}) {
  const { key, state } = useLocation()
  const target = state as SettingsTarget | null
  const [registry] = useState(() => new Set<SearchDialog>())
  const [category, setCategory] = useState<SettingsCategory>(
    target?.category ?? 'main',
  )
  const [seenKey, setSeenKey] = useState(key)
  if (seenKey !== key) {
    setSeenKey(key)
    if (!target?.entry) setCategory(target?.category ?? 'main')
  }
  const rootRef = useRef<HTMLDivElement>(null)
  const cancelLocateRef = useRef<() => void>(() => {})
  const locate = (entry: SettingEntry) => {
    cancelLocateRef.current()
    if (entry.dialog) {
      const handles = [...registry].filter(
        (handle) => handle.id === entry.dialog,
      )
      ;(handles.find((handle) => handle.isOpen) ?? handles[0])?.open()
    }
    let highlighted: HTMLElement | null = null
    let stopped = false
    let sawScope = false
    let temporaryTabIndex = false
    let revealed = false
    // The target may sit in a category that is not the visible one.
    const reveal = (element: HTMLElement | null) => {
      if (revealed || !element || element.getClientRects().length) return false
      const owner = element.closest<HTMLElement>('[data-settings-category]')
      if (!owner) return false
      revealed = true
      setCategory(owner.dataset.settingsCategory as SettingsCategory)
      return true
    }
    const cleanup = () => {
      stopped = true
      observer.disconnect()
      clearTimeout(timeout)
      highlighted?.removeAttribute('data-search-highlight')
      if (temporaryTabIndex) highlighted?.removeAttribute('tabindex')
    }
    const find = (timedOut = false) => {
      if (stopped) return
      const marker = entry.dialog
        ? [
            ...document.querySelectorAll(
              `[data-settings-dialog="${entry.dialog}"]`,
            ),
          ].find(
            (marker) =>
              marker.closest('[role="dialog"]')?.getClientRects().length,
          )
        : rootRef.current
      const scope = entry.dialog ? marker?.closest('[role="dialog"]') : marker
      if (!scope) {
        if (sawScope) {
          cleanup()
        }
        return
      }
      if (highlighted) return
      sawScope = true
      const pending = marker?.getAttribute('data-search-ready') === 'false'
      if (pending && !timedOut) return
      let target = pending
        ? (scope.querySelector<HTMLElement>('[data-settings-loading]') ??
          (marker instanceof HTMLElement ? marker : null))
        : scope.querySelector<HTMLElement>(
            `[data-setting-target="${entry.target ?? entry.id}"]`,
          )
      if (reveal(target)) return
      const fields = target
        ? [
            ...target.querySelectorAll<HTMLElement>(
              'input,textarea,select,[role="combobox"]',
            ),
          ]
        : []
      const disabled =
        target?.matches(':disabled,[aria-disabled="true"]') ||
        (fields.length > 0 &&
          fields.every((field) =>
            field.matches(':disabled,[aria-disabled="true"]'),
          ))
      let fallback = pending
      if (!target || !target.getClientRects().length || disabled) {
        const fallbackId = disabled
          ? (entry.prerequisite ?? entry.fallback)
          : entry.fallback
        if (fallbackId) {
          target = scope.querySelector<HTMLElement>(
            `[data-setting-target="${fallbackId}"]`,
          )
          fallback = !disabled || !entry.prerequisite
        }
      }
      if (reveal(target)) return
      if (!target || !target.getClientRects().length) return
      highlighted = target
      target.setAttribute('data-search-highlight', 'true')
      target.scrollIntoView({ block: 'center' })
      const targetFocusable = target.matches(
        'button,input,textarea,select,a[href],[tabindex]',
      )
      const control =
        !fallback && !targetFocusable
          ? [
              ...target.querySelectorAll<HTMLElement>(
                'input:not(:disabled),textarea:not(:disabled),button:not(:disabled),[role="combobox"],a[href]',
              ),
            ].find(
              (element) =>
                element.getClientRects().length &&
                element.getAttribute('aria-disabled') !== 'true',
            )
          : null
      temporaryTabIndex = !control && !targetFocusable
      if (temporaryTabIndex) target.tabIndex = -1
      ;(control ?? target).focus({ preventScroll: true })
    }
    const observer = new MutationObserver(() => find())
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'data-search-ready', 'disabled'],
    })
    const timeout = setTimeout(() => {
      if (!highlighted) {
        find(true)
        if (!highlighted) cleanup()
      }
    }, 5000)
    cancelLocateRef.current = cleanup
    requestAnimationFrame(() => find())
  }
  const locateTarget = useEffectEvent(() => {
    if (target?.entry) locate(target.entry)
  })
  useEffect(() => {
    locateTarget()
    return () => cancelLocateRef.current()
  }, [key])

  return (
    <SettingsSearchContext value={registry}>
      <GlobalStyles
        styles={{
          '[data-search-highlight]': {
            // The app theme strips outlines, so the highlight is a fill.
            backgroundColor: 'var(--selection-color)',
            boxShadow:
              '-12px 0 var(--selection-color), 12px 0 var(--selection-color)',
          },
        }}
      />
      <Box ref={rootRef} sx={{ height: '100%' }}>
        {children({ category, onCategoryChange: setCategory })}
      </Box>
    </SettingsSearchContext>
  )
}
