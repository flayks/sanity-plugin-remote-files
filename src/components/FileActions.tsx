import type {RemoteFileActionProps, RemoteFileDocument} from '../types'
import {useRemoteFileActions} from './ProviderContext'

/** Renders the custom `fileActions` from the plugin config */
export function FileActions({file, onUpdate, ...props}: RemoteFileActionProps) {
  const actions = useRemoteFileActions()

  // commit() never returns the `posterUrl` alias
  function handleUpdate(updated: RemoteFileDocument) {
    onUpdate({posterUrl: file.posterUrl, ...updated})
  }

  return (
    <>
      {actions.map((Action, index) => (
        // oxlint-disable-next-line react/no-array-index-key
        <Action key={`${file._id}-${index}`} {...props} file={file} onUpdate={handleUpdate} />
      ))}
    </>
  )
}
