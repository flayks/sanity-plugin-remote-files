import {createContext, useContext} from 'react'
import type {LayoutProps} from 'sanity'

import type {RemoteFileAction, RemoteFilesProvider} from '../types'

/** Providers for the input and tool, set by the layout */
export const ProviderContext = createContext<RemoteFilesProvider[]>([])

/** Custom file actions for the input and tool, set by the layout */
export const FileActionsContext = createContext<RemoteFileAction[]>([])

/** Studio layout that provides the configured providers and file actions */
export function createProviderLayout(
  providers: RemoteFilesProvider[],
  fileActions: RemoteFileAction[] = [],
) {
  return function ProviderLayout(props: LayoutProps) {
    return (
      <ProviderContext.Provider value={providers}>
        <FileActionsContext.Provider value={fileActions}>
          {props.renderDefault(props)}
        </FileActionsContext.Provider>
      </ProviderContext.Provider>
    )
  }
}

/** Access all configured providers. */
export function useRemoteFilesProviders(): RemoteFilesProvider[] {
  return useContext(ProviderContext)
}

/** Access the configured custom file actions. */
export function useRemoteFileActions(): RemoteFileAction[] {
  return useContext(FileActionsContext)
}

/** Find a provider by id, falling back to the first one. */
export function getProvider(
  providers: RemoteFilesProvider[],
  providerId?: string,
): RemoteFilesProvider | undefined {
  if (!providers.length) return undefined
  return providers.find((p) => p.id === providerId) || providers[0]
}
