import {
  ContentPasteRounded,
  ExpandLessRounded,
  ExpandMoreRounded,
} from '@mui/icons-material'
import {
  Box,
  Button,
  Collapse,
  IconButton,
  InputAdornment,
  InputLabel,
  styled,
  TextField,
} from '@mui/material'
import { readText } from '@tauri-apps/plugin-clipboard-manager'
import { useLockFn } from 'ahooks'
import type { Ref } from 'react'
import { useImperativeHandle, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { BaseDialog, BaseSegmented, Switch } from '@/components/base'
import { useProfiles } from '@/hooks/use-profiles'
import { createProfile, patchProfile } from '@/services/cmds'
import { mutate } from '@/services/mutate'
import { showNotice } from '@/services/notice-service'
import { version } from '@root/package.json'

import { FileInput } from './file-input'

interface Props {
  onChange: (isActivating?: boolean) => void
  /** Imports a bare URL, taking name and options from the server. Resolves to success. */
  onImport: (url: string) => Promise<boolean>
}

export interface ProfileViewerRef {
  create: () => void
  edit: (item: IProfileItem) => void
}

type ProfileViewerProps = Props & { ref?: Ref<ProfileViewerRef> }

// 同后端 constants::profile::MIN_UPDATE_INTERVAL
const MIN_UPDATE_INTERVAL = 1440

const isBareUrl = ({ name, desc, option }: IProfileItem) =>
  !name &&
  !desc &&
  !option?.user_agent &&
  !option?.timeout_seconds &&
  !option?.update_interval &&
  !option?.with_proxy &&
  !option?.self_proxy &&
  !option?.danger_accept_invalid_certs &&
  option?.allow_auto_update !== false

export function ProfileViewer({ onChange, onImport, ref }: ProfileViewerProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [openType, setOpenType] = useState<'new' | 'edit'>('new')
  const [loading, setLoading] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const { profiles } = useProfiles()

  const fileDataRef = useRef<string | null>(null)

  const { control, watch, setValue, reset, handleSubmit, getValues } =
    useForm<IProfileItem>({
      defaultValues: {
        type: 'remote',
        name: '',
        desc: '',
        url: '',
        option: {
          with_proxy: false,
          self_proxy: false,
          allow_auto_update: true,
        },
      },
    })

  // The handle only closes over stable form/state setters.
  useImperativeHandle(
    ref,
    () => ({
      create: () => {
        setOpenType('new')
        setShowAdvanced(false)
        setOpen(true)
      },
      edit: (item: IProfileItem) => {
        if (item) {
          Object.entries(item).forEach(([key, value]) => {
            setValue(key as any, value)
          })
        }
        setOpenType('edit')
        setShowAdvanced(true)
        setOpen(true)
      },
    }),
    [setValue],
  )

  const handleOk = useLockFn(
    handleSubmit(async (form) => {
      setLoading(true)
      try {
        if (!form.type) {
          throw new Error(t('profiles.modals.profileForm.errors.typeRequired'))
        }
        if (form.type === 'remote' && !form.url) {
          throw new Error(t('profiles.modals.profileForm.errors.urlRequired'))
        }

        if (openType === 'new' && form.type === 'remote' && isBareUrl(form)) {
          if (await onImport(form.url!)) handleClose()
          return
        }

        const option = form.option ? { ...form.option } : undefined
        if (option?.timeout_seconds) {
          option.timeout_seconds = +option.timeout_seconds
        } else if (option) {
          option.timeout_seconds = undefined
        }
        if (option?.update_interval) {
          option.update_interval = +option.update_interval
        } else if (option) {
          option.update_interval = undefined
        }
        if (option?.user_agent === '') {
          option.user_agent = undefined
        }

        // Without a name the backend takes the one the subscription announces.
        const name =
          form.name ||
          (openType === 'new' && form.type === 'remote'
            ? undefined
            : `${form.type} file`)
        const item = {
          type: form.type,
          name,
          desc: form.desc,
          option,
          ...(form.type === 'remote' ? { url: form.url } : {}),
        }
        const isRemote = form.type === 'remote'
        const isUpdate = openType === 'edit'

        const isActivating = isUpdate && form.uid === (profiles?.current ?? '')

        // Preserve proxy settings when the remote retry succeeds through another route.
        const originalOptions = {
          with_proxy: form.option?.with_proxy,
          self_proxy: form.option?.self_proxy,
        }

        if (!isRemote) {
          if (openType === 'new') {
            await mutate(() => createProfile(item, fileDataRef.current), {
              id: 'create-profile',
              errorNotice: false,
            })
          } else {
            if (!form.uid) {
              throw new Error(
                t('profiles.modals.profileForm.errors.uidMissing'),
              )
            }
            await mutate(() => patchProfile(form.uid!, item), {
              id: 'patch-profile',
              errorNotice: false,
            })
          }
        } else {
          try {
            if (openType === 'new') {
              await mutate(() => createProfile(item, fileDataRef.current), {
                id: 'create-profile',
                errorNotice: false,
              })
            } else {
              if (!form.uid) {
                throw new Error(
                  t('profiles.modals.profileForm.errors.uidMissing'),
                )
              }
              await mutate(() => patchProfile(form.uid!, item), {
                id: 'patch-profile',
                errorNotice: false,
              })
            }
          } catch {
            showNotice.info(
              'profiles.modals.profileForm.feedback.notifications.creationRetry',
            )

            const retryItem = {
              ...item,
              option: {
                ...item.option,
                with_proxy: false,
                self_proxy: true,
              },
            }

            if (openType === 'new') {
              await mutate(
                () => createProfile(retryItem, fileDataRef.current),
                {
                  id: 'create-profile',
                  errorNotice: false,
                },
              )
            } else {
              if (!form.uid) {
                throw new Error(
                  t('profiles.modals.profileForm.errors.uidMissing'),
                )
              }
              await mutate(() => patchProfile(form.uid!, retryItem), {
                id: 'patch-profile',
                errorNotice: false,
              })

              await mutate(
                () => patchProfile(form.uid!, { option: originalOptions }),
                {
                  id: 'patch-profile',
                  errorNotice: false,
                },
              )
            }

            showNotice.success(
              'profiles.modals.profileForm.feedback.notifications.creationSuccess',
            )
          }
        }

        setOpen(false)
        setTimeout(() => reset(), 500)
        fileDataRef.current = null

        setTimeout(() => {
          onChange(isActivating)
        }, 0)
      } catch (err) {
        showNotice.error('profiles.modals.profileForm.errors.saveFailed', err)
      } finally {
        setLoading(false)
      }
    }),
  )

  const handleClose = () => {
    try {
      setOpen(false)
      fileDataRef.current = null
      setTimeout(() => reset(), 500)
    } catch (e) {
      console.warn('[ProfileViewer] handleClose error:', e)
    }
  }

  const onPaste = async () => {
    const clipboard = (await readText())?.trim()
    if (clipboard) setValue('url', clipboard)
  }

  const text = {
    fullWidth: true,
    size: 'small',
    margin: 'normal',
    variant: 'outlined',
    autoComplete: 'off',
    autoCorrect: 'off',
  } as const

  const formType = watch('type')
  const isRemote = formType === 'remote'
  const isLocal = formType === 'local'

  return (
    <BaseDialog
      open={open}
      title={
        openType === 'new'
          ? t('profiles.modals.profileForm.title.create')
          : t('profiles.modals.profileForm.title.edit')
      }
      contentSx={{ width: 375, pb: 0, maxHeight: '80%' }}
      okBtn={t('shared.actions.save')}
      cancelBtn={t('shared.actions.cancel')}
      onClose={handleClose}
      onCancel={handleClose}
      onOk={handleOk}
      loading={loading}
    >
      {openType === 'new' && (
        <Controller
          name="type"
          control={control}
          render={({ field }) => (
            <BaseSegmented
              fullWidth
              ariaLabel={t('profiles.modals.profileForm.fields.type')}
              value={field.value as 'remote' | 'local'}
              options={[
                {
                  value: 'remote',
                  label: t('profiles.modals.profileForm.types.remote'),
                },
                {
                  value: 'local',
                  label: t('profiles.modals.profileForm.types.local'),
                },
              ]}
              onChange={field.onChange}
            />
          )}
        />
      )}

      {isRemote && (
        <Controller
          name="url"
          control={control}
          render={({ field }) => (
            <TextField
              {...text}
              {...field}
              autoFocus={openType === 'new'}
              placeholder="https://"
              slotProps={{
                input: {
                  endAdornment: !field.value && (
                    <InputAdornment position="end">
                      <IconButton
                        edge="end"
                        size="small"
                        title={t('profiles.page.importForm.actions.paste')}
                        aria-label={t('profiles.page.importForm.actions.paste')}
                        onClick={onPaste}
                      >
                        <ContentPasteRounded fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              label={t('profiles.modals.profileForm.fields.subscriptionUrl')}
            />
          )}
        />
      )}

      {isLocal && openType === 'new' && (
        <FileInput
          onChange={(file, val) => {
            setValue('name', getValues('name') || file.name)
            fileDataRef.current = val
          }}
        />
      )}

      <Controller
        name="name"
        control={control}
        render={({ field }) => (
          <TextField {...text} {...field} label={t('shared.labels.name')} />
        )}
      />

      <Controller
        name="desc"
        control={control}
        render={({ field }) => (
          <TextField
            {...text}
            {...field}
            label={t('profiles.modals.profileForm.fields.description')}
          />
        )}
      />

      {isRemote && (
        <>
          <Button
            size="small"
            color="inherit"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((shown) => !shown)}
            endIcon={
              showAdvanced ? <ExpandLessRounded /> : <ExpandMoreRounded />
            }
          >
            {t('shared.editorModes.advanced')}
          </Button>
          <Collapse in={showAdvanced} unmountOnExit>
            <Controller
              name="option.user_agent"
              control={control}
              render={({ field }) => (
                <TextField
                  {...text}
                  {...field}
                  placeholder={`clash-verge/v${version}`}
                  label={t('profiles.modals.profileForm.fields.userAgent')}
                />
              )}
            />
            <Controller
              name="option.timeout_seconds"
              control={control}
              render={({ field }) => (
                <TextField
                  {...text}
                  {...field}
                  type="number"
                  placeholder="60"
                  label={t('profiles.modals.profileForm.fields.httpTimeout')}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          {t('shared.units.seconds')}
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              )}
            />
            <Controller
              name="option.update_interval"
              control={control}
              render={({ field }) => {
                const interval = Number(field.value)
                const tooFrequent =
                  Number.isFinite(interval) &&
                  interval > 0 &&
                  interval < MIN_UPDATE_INTERVAL

                return (
                  <TextField
                    {...text}
                    {...field}
                    type="number"
                    label={t(
                      'profiles.modals.profileForm.fields.updateInterval',
                    )}
                    helperText={
                      tooFrequent
                        ? t(
                            'profiles.modals.profileForm.warnings.frequentUpdate',
                            { minutes: MIN_UPDATE_INTERVAL },
                          )
                        : undefined
                    }
                    slotProps={{
                      formHelperText: { sx: { color: 'warning.main' } },
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            {t('shared.units.minutes')}
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )
              }}
            />
            <Controller
              name="option.with_proxy"
              control={control}
              render={({ field }) => (
                <StyledBox>
                  <InputLabel>
                    {t('profiles.modals.profileForm.fields.useSystemProxy')}
                  </InputLabel>
                  <Switch
                    checked={field.value!}
                    {...field}
                    onChange={(_, checked) => {
                      field.onChange(checked)
                      if (checked) setValue('option.self_proxy', false)
                    }}
                    color="primary"
                  />
                </StyledBox>
              )}
            />
            <Controller
              name="option.self_proxy"
              control={control}
              render={({ field }) => (
                <StyledBox>
                  <InputLabel>
                    {t('profiles.modals.profileForm.fields.useClashProxy')}
                  </InputLabel>
                  <Switch
                    checked={field.value!}
                    {...field}
                    onChange={(_, checked) => {
                      field.onChange(checked)
                      if (checked) setValue('option.with_proxy', false)
                    }}
                    color="primary"
                  />
                </StyledBox>
              )}
            />
            <Controller
              name="option.danger_accept_invalid_certs"
              control={control}
              render={({ field }) => (
                <StyledBox>
                  <InputLabel>
                    {t('profiles.modals.profileForm.fields.acceptInvalidCerts')}
                  </InputLabel>
                  <Switch checked={field.value!} {...field} color="primary" />
                </StyledBox>
              )}
            />
            <Controller
              name="option.allow_auto_update"
              control={control}
              render={({ field }) => (
                <StyledBox>
                  <InputLabel>
                    {t('profiles.modals.profileForm.fields.allowAutoUpdate')}
                  </InputLabel>
                  <Switch
                    checked={field.value ?? true}
                    {...field}
                    color="primary"
                  />
                </StyledBox>
              )}
            />
          </Collapse>
        </>
      )}
    </BaseDialog>
  )
}

const StyledBox = styled(Box)(() => ({
  margin: '8px 0 8px 8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}))
