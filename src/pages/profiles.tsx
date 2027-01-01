import {
  DragDropProvider,
  KeyboardSensor,
  PointerSensor,
  type DragEndEvent,
} from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import {
  AddRounded,
  RefreshRounded,
  SyncProblemRounded,
} from '@mui/icons-material'
import { Box, Button, Grid, IconButton, Typography } from '@mui/material'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { readTextFile } from '@tauri-apps/plugin-fs'
import { useLockFn } from 'ahooks'
import { throttle } from 'lodash-es'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useTranslation } from 'react-i18next'

import {
  BaseEmpty,
  BasePage,
  OverflowMenu,
  type DialogRef,
} from '@/components/base'
import { ProfileItem } from '@/components/profile/profile-item'
import { ProfileMore } from '@/components/profile/profile-more'
import {
  ProfileViewer,
  type ProfileViewerRef,
} from '@/components/profile/profile-viewer'
import { ConfigViewer } from '@/components/setting/mods/config-viewer'
import { useProfiles } from '@/hooks/use-profiles'
import {
  createProfile,
  deleteProfile,
  enhanceProfiles,
  getRuntimeLogs,
  importProfile,
  reorderProfile,
  updateProfile,
} from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { errorDetail, showNotice } from '@/services/notice-service'
import {
  fetchProfilesIntoCache,
  getProfileSwitch,
  selectProfile,
  subscribeProfileSwitch,
} from '@/services/profiles'
import { revalidateQuery, useQuery } from '@/services/query-client'
import {
  useProfileLoadingCache,
  useProfileUpdates,
  useSetProfileLoading,
} from '@/store/app-store-context'
import { debugLog } from '@/utils/debug'
import { isValidUrl } from '@/utils/network'

// 与 src-tauri/src/main.rs 的 worker_limit 上限(8)保持一致，避免前后端更新风暴不对齐
const PROFILE_UPDATE_WORKER_LIMIT = 8
const profilePointerSensor = PointerSensor.configure({
  activationConstraints: () => undefined,
})

const ProfilePage = () => {
  const { t } = useTranslation()
  const [profileDndRevision, setProfileDndRevision] = useState(0)
  const [activatings, setActivatings] = useState<string[]>([])
  const profileSwitch = useSyncExternalStore(
    subscribeProfileSwitch,
    getProfileSwitch,
  )

  const [batchMode, setBatchMode] = useState(false)
  const [selectedProfiles, setSelectedProfiles] = useState<Set<string>>(
    () => new Set(),
  )

  const { profiles = {}, mutateProfiles, error, isStale } = useProfiles()
  const currentProfile = profiles.current

  useEffect(() => {
    const unlisten = getCurrentWindow().onDragDropEvent(async (event) => {
      if (event.payload.type !== 'drop') return
      const paths = event.payload.paths

      for (const file of paths) {
        if (!file.endsWith('.yaml') && !file.endsWith('.yml')) {
          showNotice.error('profiles.page.feedback.errors.onlyYaml')
          continue
        }
        const item = {
          type: 'local',
          name: file.split(/\/|\\/).pop() ?? 'New Profile',
          desc: '',
          url: '',
          option: {
            with_proxy: false,
            self_proxy: false,
          },
        } as IProfileItem
        const data = await readTextFile(file)
        await mutate(() => createProfile(item, data), {
          id: 'create-profile',
          errorNotice: false,
          revalidate: [['getProfiles']],
        })
      }
      await mutate(() => enhanceProfiles(), {
        id: 'enhance-profiles',
        errorNotice: false,
      })
    })

    return () => {
      void unlisten.then((cleanup) => cleanup())
    }
  }, [])

  const onEmergencyRefresh = useLockFn(async () => {
    debugLog('[紧急刷新] 开始强制刷新所有数据')

    try {
      await Promise.all([revalidateQuery(['getRuntimeLogs']), mutateProfiles()])

      await new Promise((resolve) => setTimeout(resolve, 500))
      await onEnhance(false)

      showNotice.success(
        'profiles.page.feedback.notices.forceRefreshCompleted',
        2000,
      )
    } catch (error) {
      console.error('[紧急刷新] 失败:', error)
      showNotice.error(
        'profiles.page.feedback.notices.emergencyRefreshFailed',
        { message: errorDetail(error) },
        4000,
      )
    }
  })

  const { data: chainLogs = {}, refetch: refetchLogs } = useQuery({
    queryKey: ['getRuntimeLogs'],
    queryFn: getRuntimeLogs,
  })
  const refetchLogsRef = useRef(refetchLogs)
  refetchLogsRef.current = refetchLogs
  const mutateLogs = useCallback(() => refetchLogsRef.current(), [])

  const viewerRef = useRef<ProfileViewerRef>(null)
  const configRef = useRef<DialogRef>(null)

  const profileItems = useMemo(() => {
    const items = profiles.items || []

    const type1 = ['local', 'remote']

    return items.filter((i) => i?.type && type1.includes(i.type))
  }, [profiles])

  const currentActivatings = () => {
    return [...new Set([profiles.current ?? ''])].filter(Boolean)
  }

  const onImport = async (url: string): Promise<boolean> => {
    if (!isValidUrl(url)) {
      showNotice.error('profiles.page.feedback.errors.invalidUrl')
      return false
    }

    const prevCurrent = profiles.current

    const handleImportSuccess = async (noticeKey: string) => {
      showNotice.success(noticeKey)
      await performRobustRefresh(prevCurrent)
    }
    try {
      await mutate(() => importProfile(url), {
        id: 'import-profile',
        errorNotice: false,
      })
      await handleImportSuccess('shared.feedback.notifications.importSuccess')
      return true
    } catch (initialErr) {
      console.warn('[订阅导入] 首次导入失败:', initialErr)

      const initialDetail = errorDetail(initialErr)
      if (initialDetail.toLowerCase().includes('legacy tls')) {
        showNotice.error(initialErr)
        return false
      }

      showNotice.info('profiles.page.feedback.notifications.importRetry')
      try {
        await mutate(
          () =>
            importProfile(url, {
              with_proxy: false,
              self_proxy: true,
            }),
          {
            id: 'import-profile',
            errorNotice: false,
          },
        )
        await handleImportSuccess(
          'shared.feedback.notifications.importWithClashProxy',
        )
        return true
      } catch (retryErr) {
        showNotice.error(
          'profiles.page.feedback.notifications.importFail',
          retryErr,
        )
        return false
      }
    }
  }

  // `useProfiles` already retries three times; add only one business-level retry.
  const performRobustRefresh = async (prevCurrent?: string | null) => {
    let retryCount = 0
    const maxRetries = 1
    const baseDelay = 200

    while (retryCount < maxRetries) {
      try {
        debugLog(`[导入刷新] 第${retryCount + 1}次尝试刷新配置数据`)

        const fresh = await fetchProfilesIntoCache()

        await new Promise((resolve) =>
          setTimeout(resolve, baseDelay * (retryCount + 1)),
        )

        if (fresh?.current !== prevCurrent) {
          await onEnhance(false)
        }
        return
      } catch (error) {
        console.error(`[导入刷新] 第${retryCount + 1}次刷新失败:`, error)
        retryCount++
        await new Promise((resolve) =>
          setTimeout(resolve, baseDelay * retryCount),
        )
      }
    }

    console.warn(`[导入刷新] 常规刷新失败，尝试清除缓存重新获取`)
    try {
      const fresh = await fetchProfilesIntoCache()
      if (fresh?.current !== prevCurrent) {
        await onEnhance(false)
      }
      showNotice.error(
        'profiles.page.feedback.notifications.importNeedsRefresh',
        3000,
      )
    } catch (finalError) {
      console.error(`[导入刷新] 最终刷新尝试失败:`, finalError)
      showNotice.error(
        'profiles.page.feedback.notifications.importSuccess',
        5000,
      )
    }
  }

  const onDragEnd = async (event: DragEndEvent) => {
    const { operation, canceled } = event
    const { source, target } = operation
    if (canceled || !target || !isSortable(source)) return

    const { index: newIndex, initialIndex: oldIndex } = source.sortable
    if (
      oldIndex < 0 ||
      newIndex < 0 ||
      oldIndex >= profileItems.length ||
      newIndex >= profileItems.length ||
      oldIndex === newIndex
    ) {
      return
    }

    const activeId = profileItems[oldIndex]?.uid
    const overId = profileItems[newIndex]?.uid
    if (activeId == null || overId == null || activeId === overId) return

    try {
      await mutate(() => reorderProfile(activeId, overId), {
        id: 'reorder-profile',
        errorNotice: false,
      })
      mutateProfiles()
    } catch (error) {
      setProfileDndRevision((revision) => revision + 1)
      showNotice.error(error)
    }
  }

  const onSelect = useCallback(
    (profile: string, force: boolean) =>
      selectProfile(profile, force, currentProfile),
    [currentProfile],
  )

  const onEnhance = useLockFn(async (notifySuccess: boolean) => {
    if (getProfileSwitch()) return

    const currentProfiles = currentActivatings()
    setActivatings((prev) => [...new Set([...prev, ...currentProfiles])])

    try {
      const result = await mutate(() => enhanceProfiles(), {
        id: 'enhance-profiles',
        errorNotice: false,
      })
      if (!(result.ok && result.value === true)) return
      mutateLogs()
      if (notifySuccess) {
        showNotice.success(
          'profiles.page.feedback.notifications.profileReactivated',
          1000,
        )
      }
    } catch (err: any) {
      showNotice.error(err, 3000)
    } finally {
      setActivatings([])
    }
  })

  const onDelete = useLockFn(async (uid: string) => {
    const current = profiles.current === uid
    try {
      setActivatings([...(current ? currentActivatings() : []), uid])
      await mutate(() => deleteProfile(uid), {
        id: 'delete-profile',
        errorNotice: false,
      })
      mutateProfiles()
      mutateLogs()
    } catch (err: any) {
      showNotice.error(err)
    } finally {
      setActivatings([])
    }
  })

  const loadingCache = useProfileLoadingCache()
  const { updateRevisions: completedUpdateRevisions, timerRevisions } =
    useProfileUpdates()
  const setLoadingProfiles = useSetProfileLoading()

  const runProfileUpdates = useCallback(
    async (uids: string[]) => {
      if (uids.length === 0) return

      const throttleMutate = throttle(mutateProfiles, 2000, {
        trailing: true,
      })
      let cursor = 0

      const updateOne = async (uid: string) => {
        try {
          // Per-uid id: the worker pool must not dedupe distinct subscriptions.
          await mutate(() => updateProfile(uid), {
            id: `update-profile:${uid}`,
            errorNotice: false,
          })
          throttleMutate()
        } catch (err: any) {
          console.error(`更新订阅 ${uid} 失败:`, err)
        }
      }

      const worker = async () => {
        while (cursor < uids.length) {
          const uid = uids[cursor++]
          await updateOne(uid)
        }
      }

      try {
        const active = Math.min(PROFILE_UPDATE_WORKER_LIMIT, uids.length)
        await Promise.allSettled(Array.from({ length: active }, worker))
      } finally {
        setLoadingProfiles(uids, false)
        void mutateProfiles()
      }
    },
    [mutateProfiles, setLoadingProfiles],
  )
  const onUpdateAll = useLockFn(async () => {
    const items = profileItems.filter((e) => e.type === 'remote')
    const target = items
      .map((item) => item.uid!)
      .filter((uid) => !loadingCache.has(uid))

    setLoadingProfiles(target, true)
    await runProfileUpdates(target)
  })

  const toggleBatchMode = () => {
    setBatchMode(!batchMode)
    if (!batchMode) {
      setSelectedProfiles(new Set())
    }
  }

  const toggleProfileSelection = useCallback((uid: string) => {
    setSelectedProfiles((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(uid)) {
        newSet.delete(uid)
      } else {
        newSet.add(uid)
      }
      return newSet
    })
  }, [])

  // Item-grid callbacks stay identity-stable so ProfileItem's memo holds
  // across unrelated page state (switch spinners).
  // onEnhance/onDelete are useLockFn wrappers whose identity changes every
  // render, so they are read through refs here.
  const onEnhanceRef = useRef(onEnhance)
  onEnhanceRef.current = onEnhance
  const onDeleteRef = useRef(onDelete)
  onDeleteRef.current = onDelete

  const handleItemEdit = useCallback((item: IProfileItem) => {
    viewerRef.current?.edit(item)
  }, [])

  const handleItemSave = useCallback(
    async (uid: string, prev?: string, curr?: string) => {
      if (prev !== curr && profiles.current === uid) {
        await onEnhanceRef.current(false)
      }
    },
    [profiles],
  )

  const handleItemDelete = useCallback(
    (uid: string) => {
      if (batchMode) {
        toggleProfileSelection(uid)
      } else {
        onDeleteRef.current(uid)
      }
    },
    [batchMode, toggleProfileSelection],
  )

  const selectAllProfiles = () => {
    setSelectedProfiles(new Set(profileItems.map((item) => item.uid!)))
  }

  const clearAllSelections = () => {
    setSelectedProfiles(new Set())
  }

  const isAllSelected = () => {
    return (
      profileItems.length > 0 && profileItems.length === selectedProfiles.size
    )
  }

  const deleteSelectedProfiles = useLockFn(async () => {
    if (selectedProfiles.size === 0) return

    try {
      const currentActivating =
        profiles.current && selectedProfiles.has(profiles.current)
          ? [profiles.current]
          : []

      setActivatings((prev) => [...new Set([...prev, ...currentActivating])])

      for (const uid of selectedProfiles) {
        await mutate(() => deleteProfile(uid), {
          id: 'delete-profile',
          errorNotice: false,
        })
      }

      await mutateProfiles()
      await mutateLogs()

      setSelectedProfiles(new Set())
      setBatchMode(false)

      showNotice.success('profiles.page.feedback.notifications.batchDeleted')
    } catch (err: any) {
      showNotice.error(err)
    } finally {
      setActivatings([])
    }
  })

  return (
    <BasePage
      title={t('layout.components.navigation.tabs.sources')}
      subtitle={t('home.now.sources.intro')}
      header={
        batchMode ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" color="textSecondary" noWrap>
              {t('profiles.page.batch.summary.selected')}{' '}
              {selectedProfiles.size} {t('profiles.page.batch.summary.items')}
            </Typography>
            <Button
              size="small"
              onClick={isAllSelected() ? clearAllSelections : selectAllProfiles}
            >
              {isAllSelected()
                ? t('profiles.page.batch.actions.deselectAll')
                : t('profiles.page.batch.actions.selectAll')}
            </Button>
            <Button
              size="small"
              variant="contained"
              color="error"
              title={t('profiles.page.batch.actions.delete')}
              onClick={deleteSelectedProfiles}
              disabled={selectedProfiles.size === 0}
            >
              {t('shared.actions.delete')}
            </Button>
            <Button size="small" variant="outlined" onClick={toggleBatchMode}>
              {t('profiles.page.batch.actions.done')}
            </Button>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {(error || isStale) && (
              <IconButton
                size="small"
                color="warning"
                title={t(
                  'profiles.page.feedback.tooltips.forceRefreshStaleData',
                )}
                aria-label={t(
                  'profiles.page.feedback.tooltips.forceRefreshStaleData',
                )}
                onClick={onEmergencyRefresh}
              >
                <SyncProblemRounded />
              </IconButton>
            )}
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshRounded />}
              title={t('profiles.page.actions.updateAll')}
              disabled={!profileItems.some((item) => item.type === 'remote')}
              onClick={onUpdateAll}
            >
              {t('proxies.page.provider.actions.updateAll')}
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={<AddRounded />}
              onClick={() => viewerRef.current?.create()}
            >
              {t('home.now.sources.add')}
            </Button>
            <OverflowMenu
              items={[
                {
                  label: t('profiles.page.batch.title'),
                  onClick: toggleBatchMode,
                  disabled: profileItems.length === 0,
                },
                {
                  label: t('profiles.page.actions.reactivate'),
                  onClick: () => void onEnhance(true),
                },
                {
                  label: t('profiles.page.actions.viewRuntimeConfig'),
                  onClick: () => configRef.current?.open(),
                },
              ]}
            />
          </Box>
        )
      }
    >
      {profileItems.length === 0 ? (
        <Box sx={{ py: 6 }}>
          <BaseEmpty
            textKey="proxies.page.empty.noSubscriptions.title"
            extra={
              <Button
                size="small"
                variant="contained"
                startIcon={<AddRounded />}
                sx={{ mt: 2 }}
                onClick={() => viewerRef.current?.create()}
              >
                {t('home.now.sources.add')}
              </Button>
            }
          />
        </Box>
      ) : (
        <DragDropProvider
          key={profileDndRevision}
          sensors={[profilePointerSensor, KeyboardSensor]}
          onDragEnd={onDragEnd}
        >
          <Box
            sx={{
              display: 'grid',
              gap: 1,
              // The fill of the chosen row reaches past the text, the text lines up.
              mx: -1.5,
            }}
          >
            {profileItems.map((item, index) => (
              <ProfileItem
                key={item.uid}
                id={item.uid!}
                index={index}
                selected={
                  (profileSwitch?.profile ?? currentProfile) === item.uid
                }
                activating={
                  activatings.includes(item.uid!) ||
                  (profileSwitch?.showProgress === true &&
                    profileSwitch.profile === item.uid)
                }
                itemData={item}
                timerUpdateRevision={timerRevisions.get(item.uid!) ?? 0}
                completedUpdateRevision={
                  completedUpdateRevisions.get(item.uid!) ?? 0
                }
                mutateProfiles={mutateProfiles}
                onSelect={onSelect}
                onEdit={handleItemEdit}
                onSave={handleItemSave}
                onDelete={handleItemDelete}
                batchMode={batchMode}
                isSelected={selectedProfiles.has(item.uid!)}
                onSelectionChange={toggleProfileSelection}
              />
            ))}
          </Box>
        </DragDropProvider>
      )}

      <Typography
        component="h2"
        sx={{ mt: 4, mb: 1, fontSize: 17, fontWeight: 680 }}
      >
        {t('profiles.page.sections.allProfiles')}
      </Typography>
      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6 }}>
          <ProfileMore
            id="Merge"
            onSave={async (prev, curr) => {
              if (prev !== curr) {
                await onEnhance(false)
              }
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6 }}>
          <ProfileMore
            id="Script"
            logInfo={chainLogs['Script']}
            onSave={async (prev, curr) => {
              if (prev !== curr) {
                await onEnhance(false)
              }
            }}
          />
        </Grid>
      </Grid>

      <ProfileViewer
        ref={viewerRef}
        onImport={onImport}
        onChange={async (isActivating) => {
          mutateProfiles()
          if (isActivating) {
            await onEnhance(false)
          }
        }}
      />
      <ConfigViewer ref={configRef} />
    </BasePage>
  )
}

export default ProfilePage
