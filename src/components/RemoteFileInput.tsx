import {CloseIcon} from '@sanity/icons/Close'
import {EyeOpenIcon} from '@sanity/icons/EyeOpen'
import {SearchIcon} from '@sanity/icons/Search'
import {UploadIcon} from '@sanity/icons/Upload'
import {Box, Button, Card, Dialog, Flex, Stack, Text} from '@sanity/ui'
import {useToast} from '@sanity/ui/toast'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {set, unset, useClient} from 'sanity'

import {acceptErrorToast, matchesAccept} from '../accept'
import {formatFileInfo, isPreviewableVideo} from '../format'
import {REMOTE_FILE_PROJECTION, useRemoteFileUpload} from '../hooks'
import type {RemoteFileDocument, RemoteFileFieldOptions, RemoteFileInputProps} from '../types'
import {FileActions} from './FileActions'
import {FileDetailsDialog} from './FileDetailsDialog'
import {FilePreview} from './FilePreview'
import {getProvider, useRemoteFilesProviders} from './ProviderContext'
import {RemoteFilesBrowser} from './RemoteFilesBrowser'

/** `remoteFile` input to upload, select or remove a file */
export function RemoteFileInput(props: RemoteFileInputProps) {
  const {onChange, readOnly, schemaType, value} = props
  const client = useClient({apiVersion: '2025-01-01'})
  const toast = useToast()
  const providers = useRemoteFilesProviders()
  const options: RemoteFileFieldOptions = schemaType.options || {}
  const provider = useMemo(
    () => getProvider(providers, options.provider),
    [options.provider, providers],
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<RemoteFileDocument | null>(null)
  const [browserOpen, setBrowserOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const {upload, uploading} = useRemoteFileUpload(provider)
  const isPosterMissing = Boolean(
    options.requirePoster && file && isPreviewableVideo(file.contentType) && !file.posterUrl,
  )

  // Fetch the referenced file document when the value changes
  useEffect(() => {
    const ref = value?.asset?._ref
    if (!ref) {
      // oxlint-disable-next-line react/set-state-in-effect
      setFile(null)
      return undefined
    }
    let cancelled = false
    const load = async () => {
      try {
        const nextFile = await client.fetch<RemoteFileDocument | null>(
          `*[_id == $id][0] ${REMOTE_FILE_PROJECTION}`,
          {id: ref},
        )
        if (!cancelled) setFile(nextFile)
      } catch (error) {
        if (cancelled) return
        toast.push({
          status: 'error',
          title: 'Could not load the remote file',
          description: error instanceof Error ? error.message : String(error),
        })
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [client, toast, value?.asset?._ref])

  function selectFile(nextFile: RemoteFileDocument) {
    if (
      !matchesAccept(options.accept, {
        contentType: nextFile.contentType,
        filename: nextFile.filename,
      })
    ) {
      toast.push(acceptErrorToast(options.accept))
      return
    }

    onChange(set({_type: 'remoteFile', asset: {_type: 'reference', _ref: nextFile._id}}))
    setFile(nextFile)
    setBrowserOpen(false)
  }

  async function handleUpload(nextUpload: File) {
    if (!matchesAccept(options.accept, nextUpload)) {
      toast.push(acceptErrorToast(options.accept))
      return
    }

    const document = await upload(nextUpload)
    if (document) selectFile(document)
  }

  // The field may be empty or hold another file
  const handleUpdate = useCallback((updated: RemoteFileDocument) => {
    setFile((current) => (current?._id === updated._id ? updated : current))
  }, [])

  function removeFile() {
    onChange(unset())
    setFile(null)
  }

  return (
    <Stack gap={3}>
      {file ? (
        <Card border radius={2} overflow="hidden">
          <FilePreview controls file={file} fit="contain" height={320} />
          <Stack padding={4} gap={3}>
            <Text size={2} weight="semibold">
              {file.title || file.filename}
            </Text>
            <Text muted size={1}>
              {formatFileInfo(file)}
            </Text>
            <Flex gap={2} paddingTop={2} wrap="wrap">
              <Button
                disabled={readOnly}
                icon={SearchIcon}
                mode="ghost"
                onClick={() => setBrowserOpen(true)}
                text="Select"
              />
              <Button
                icon={EyeOpenIcon}
                mode="ghost"
                onClick={() => setDetailsOpen(true)}
                text={isPosterMissing ? 'Poster missing' : 'Details'}
                tone={isPosterMissing ? 'critical' : 'default'}
              />
              <Button
                disabled={readOnly}
                icon={CloseIcon}
                mode="ghost"
                onClick={removeFile}
                text="Remove"
                tone="critical"
              />
              <FileActions
                context="input"
                file={file}
                onUpdate={handleUpdate}
                provider={getProvider(providers, file.provider)}
                readOnly={Boolean(readOnly)}
              />
            </Flex>
          </Stack>
        </Card>
      ) : (
        <Card border padding={4} radius={2} tone="transparent">
          <Stack gap={3}>
            <Text weight="semibold">No remote file selected</Text>
            <Text muted size={1}>
              Upload a new file or select one from the remote file library.
            </Text>
            <Flex gap={2} paddingTop={2} wrap="wrap">
              <Button
                disabled={readOnly || !provider}
                icon={UploadIcon}
                loading={uploading}
                onClick={() => inputRef.current?.click()}
                text="Upload"
                tone="primary"
              />
              <Button
                disabled={readOnly}
                icon={SearchIcon}
                mode="ghost"
                onClick={() => setBrowserOpen(true)}
                text="Select"
              />
            </Flex>
          </Stack>
        </Card>
      )}

      <input
        accept={options.accept}
        hidden
        onChange={(event) => {
          const nextFile = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (nextFile) void handleUpload(nextFile)
        }}
        ref={inputRef}
        type="file"
      />

      {browserOpen && (
        <Dialog
          header="Select remote file"
          id="remote-file-browser"
          onClickOutside={() => setBrowserOpen(false)}
          onClose={() => setBrowserOpen(false)}
          width={4}
        >
          <Box padding={4}>
            <RemoteFilesBrowser
              accept={options.accept}
              initialProvider={provider?.id}
              onRemoveSelected={removeFile}
              onSelect={selectFile}
              providers={providers}
              selectedFileId={file?._id}
            />
          </Box>
        </Dialog>
      )}

      {detailsOpen && file && (
        <FileDetailsDialog
          file={file}
          initialTab={isPosterMissing ? 'poster' : 'details'}
          onClose={() => setDetailsOpen(false)}
          onDeleted={removeFile}
          onUpdate={handleUpdate}
          provider={getProvider(providers, file.provider)}
          requirePoster={options.requirePoster}
        />
      )}
    </Stack>
  )
}
