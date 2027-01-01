import {
  DragDropProvider,
  PointerSensor,
  type DragEndEvent,
} from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import { AddRounded, NetworkCheckRounded } from '@mui/icons-material'
import { Box, Button } from '@mui/material'
import { nanoid } from 'nanoid'
import { useEffect, useRef, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

// test icons
import apple from '@/assets/image/test/apple.svg?raw'
import github from '@/assets/image/test/github.svg?raw'
import google from '@/assets/image/test/google.svg?raw'
import youtube from '@/assets/image/test/youtube.svg?raw'
import { BaseEmpty, BasePage, SortableItem } from '@/components/base'
import { IpInfoCard } from '@/components/home/ip-info-card'
import { PageTabs } from '@/components/layout/page-tabs'
import { TestItem } from '@/components/test/test-item'
import { TestViewer, type TestViewerRef } from '@/components/test/test-viewer'
import { useVerge } from '@/hooks/use-verge'
import { emitTestAll } from '@/services/bus'

import { testTabs } from './_navigation-meta'

const TEST_LIST_SENSORS = [PointerSensor]

// 默认测试列表，移到组件外部避免重复创建
const DEFAULT_TEST_LIST = [
  {
    uid: nanoid(),
    name: 'Apple',
    url: 'https://www.apple.com',
    icon: apple,
  },
  {
    uid: nanoid(),
    name: 'GitHub',
    url: 'https://www.github.com',
    icon: github,
  },
  {
    uid: nanoid(),
    name: 'Google',
    url: 'https://www.google.com',
    icon: google,
  },
  {
    uid: nanoid(),
    name: 'YouTube',
    url: 'https://www.youtube.com',
    icon: youtube,
  },
]

const TestsPage = () => {
  const { t } = useTranslation()
  const { verge, mutateVerge, patchVerge } = useVerge()
  const viewerRef = useRef<TestViewerRef>(null)

  // 使用useMemo优化测试列表，避免每次渲染重新计算
  const testList = useMemo(() => {
    return verge?.test_list ?? DEFAULT_TEST_LIST
  }, [verge?.test_list])

  // 使用useCallback优化函数引用，避免不必要的重新渲染
  const onTestListItemChange = useCallback(
    (uid: string, patch?: Partial<IVergeTestItem>) => {
      if (!patch) {
        mutateVerge()
        return
      }

      const newList = testList.map((x) =>
        x.uid === uid ? { ...x, ...patch } : x,
      )

      mutateVerge((prev) => ({ ...prev, test_list: newList }))
    },
    [testList, mutateVerge],
  )

  const onDeleteTestListItem = useCallback(
    (uid: string) => {
      const newList = testList.filter((x) => x.uid !== uid)
      patchVerge({ test_list: newList })
      mutateVerge((prev) => ({ ...prev, test_list: newList }))
    },
    [testList, patchVerge, mutateVerge],
  )

  const onDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { operation, canceled } = event
      const { source, target } = operation

      if (canceled || !target || !isSortable(source)) return

      const { index: newIndex, initialIndex: oldIndex } = source.sortable
      if (
        oldIndex < 0 ||
        newIndex < 0 ||
        oldIndex >= testList.length ||
        newIndex >= testList.length ||
        oldIndex === newIndex
      ) {
        return
      }

      const activeId = testList[oldIndex].uid
      const overId = testList[newIndex].uid

      if (activeId == null || overId == null || activeId === overId) return

      const newList = [...testList]
      const [removed] = newList.splice(oldIndex, 1)
      newList.splice(newIndex, 0, removed)

      // 优化：先本地更新，再异步 patch，避免UI卡死
      mutateVerge((prev) => ({ ...prev, test_list: newList }))
      const patchFn = () => {
        try {
          patchVerge({ test_list: newList })
        } catch {}
      }
      if (window.requestIdleCallback) {
        window.requestIdleCallback(patchFn)
      } else {
        setTimeout(patchFn, 0)
      }
    },
    [testList, mutateVerge, patchVerge],
  )

  // 仅在verge首次加载时初始化测试列表
  useEffect(() => {
    if (verge && !verge.test_list) {
      patchVerge({ test_list: DEFAULT_TEST_LIST })
    }
  }, [verge, patchVerge])

  return (
    <BasePage
      back="/settings"
      title={t('tests.page.title')}
      tabs={<PageTabs tabs={testTabs} />}
      header={
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddRounded />}
            onClick={() => viewerRef.current?.create()}
          >
            {t('shared.actions.new')}
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<NetworkCheckRounded />}
            disabled={testList.length === 0}
            onClick={emitTestAll}
          >
            {t('tests.page.actions.testAll')}
          </Button>
        </Box>
      }
    >
      <Box sx={{ mb: 2 }}>
        <IpInfoCard />
      </Box>
      {testList.length === 0 ? (
        <BaseEmpty />
      ) : (
        <DragDropProvider sensors={TEST_LIST_SENSORS} onDragEnd={onDragEnd}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 1.5,
            }}
          >
            {testList.map((item, index) => (
              <SortableItem key={item.uid} id={item.uid!} index={index}>
                <TestItem
                  itemData={item}
                  onEdit={() => viewerRef.current?.edit(item)}
                  onDelete={onDeleteTestListItem}
                />
              </SortableItem>
            ))}
          </Box>
        </DragDropProvider>
      )}

      <TestViewer ref={viewerRef} onChange={onTestListItemChange} />
    </BasePage>
  )
}

export default TestsPage
