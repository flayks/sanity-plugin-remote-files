import '@sanity/ui/styles.css'
import {FolderIcon} from '@sanity/icons/Folder'
import {definePlugin} from 'sanity'

import {createProviderLayout} from './components/ProviderContext'
import {createRemoteFilesTool} from './components/RemoteFilesTool'
import {
  cloudflareR2Provider,
  createRemoteFilesProvider,
  s3Provider,
  signedUrlProvider,
} from './providers/index'
import {remoteFileDocument, remoteFileType} from './schemas'
import type {RemoteFilesPluginConfig} from './types'

export type {
  RemoteFileAction,
  RemoteFileActionProps,
  RemoteFileDocument,
  RemoteFileDeleteHandler,
  RemoteFileFieldOptions,
  RemoteFileInputProps,
  RemoteFileUploadHandler,
  RemoteFilesPluginConfig,
  RemoteFilesProvider,
  RemoteFileValue,
  UploadResult,
} from './types'

export {cloudflareR2Provider, createRemoteFilesProvider, s3Provider, signedUrlProvider}
export {
  formatBytes,
  formatDate,
  formatDuration,
  formatFileInfo,
  formatFileInfoParts,
  getFileIcon,
  isPreviewableAudio,
  isPreviewableImage,
  isPreviewableVideo,
} from './format'
export type {
  CloudflareR2ProviderConfig,
  RemoteFilesProviderConfig,
  S3ProviderConfig,
} from './providers/index'
export type {SignedUploadUrlResult, SignedUrlProviderConfig} from './providers/index'

/**
 * Files in your storage, metadata docs and references in Sanity
 *
 * @example
 * ```ts
 * import {remoteFiles, cloudflareR2Provider} from 'sanity-plugin-remote-files'
 *
 * remoteFiles({
 *   providers: [
 *     cloudflareR2Provider({
 *       id: 'r2',
 *       endpoint: process.env.SANITY_STUDIO_R2_ENDPOINT!,
 *       publicUrl: process.env.SANITY_STUDIO_R2_PUBLIC_URL,
 *       sendUserToken: true,
 *     }),
 *   ],
 *   tool: {title: 'Videos', description: 'Remote video library.'},
 * })
 * ```
 */
/** @public */
export const remoteFiles = definePlugin<RemoteFilesPluginConfig>((config) => {
  const providers = config.providers || []
  const fileActions = config.fileActions || []
  const toolName = config.tool?.name || 'remote-files'
  const toolTitle = config.tool?.title || 'Remote files'
  const toolDescription =
    config.tool?.description || 'Upload, browse and manage files stored outside of Sanity.'

  return {
    name: 'sanity-plugin-remote-files',
    schema: {
      types: [remoteFileDocument, remoteFileType],
    },
    // Layout context gives providers to the input and tool
    studio: {
      components: {
        layout: createProviderLayout(providers, fileActions),
      },
    },
    tools: [
      {
        name: toolName,
        title: toolTitle,
        icon: FolderIcon,
        component: createRemoteFilesTool({
          description: toolDescription,
          providers,
          title: toolTitle,
        }),
      },
    ],
  }
})
