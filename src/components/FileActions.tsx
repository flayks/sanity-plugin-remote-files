import type {RemoteFileActionProps} from '../types'
import {useRemoteFileActions} from './ProviderContext'

/** Renders the custom `fileActions` from the plugin config */
export function FileActions(props: RemoteFileActionProps) {
  const actions = useRemoteFileActions()

  return (
    <>
      {actions.map((Action, index) => (
        // oxlint-disable-next-line react/no-array-index-key
        <Action key={index} {...props} />
      ))}
    </>
  )
}
