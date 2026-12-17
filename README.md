<h2 align="center">
  🌐  Remote Files Plugin for Sanity  🌐
</h2>
<p align="center">
  Upload, browse and reference files stored outside of Sanity Studio.<br/>
  Useful for large videos, audio files, archives, PDFs or any file you want to keep in R2, S3 or another storage backend.
</p>

<img width="1920" height="1080" alt="sanity plugin remote files" src="https://github.com/user-attachments/assets/14e9cb15-15da-4a3e-ad51-cef0bef4da61" />

## Features

- **Remote files tool**: Browse, search, upload and manage your remote file library.
- **Usage filter**: Show all files, the ones used in documents or the unused ones, with a count for each.
- **`remoteFile` field type**: Upload or select remote files directly from document fields.
- **Playable previews**: Play audio and video straight from the field, without opening the details dialog.
- **File details dialog**: Preview files, edit internal titles, inspect metadata and see how many and which documents use a file.
- **Cloudflare R2 provider**: Worker-backed upload/delete flow with an interactive setup command.
- **S3-compatible provider**: Express API template for S3 or S3-compatible storage.
- **Flexible providers**: Use the bundled R2/S3 providers or add your own.
- **Backend-only secrets**: Provider credentials stay in your Worker/API, not in Sanity documents.

## Installation

```sh
# npm
npm i sanity-plugin-remote-files

# yarn
yarn add sanity-plugin-remote-files

# pnpm
pnpm add sanity-plugin-remote-files

# bun
bun add sanity-plugin-remote-files
```

## Usage

Add it as a plugin in `sanity.config.ts` (or `.js`):

```ts
import {defineConfig} from 'sanity'
import {cloudflareR2Provider, remoteFiles} from 'sanity-plugin-remote-files'

export default defineConfig({
  // ...
  // lets the plugin send the user's token to provider
  auth: {
    loginMethod: 'token',
  },
  plugins: [
    remoteFiles({
      // configure title and description for specific needs like hosting videos only
      // tool: {
      //   title: 'Videos',
      //   description: 'Browser, upload and manage videos.',
      // },
      providers: [
        cloudflareR2Provider({
          id: 'r2', // unique id allowing to setup multiple providers
          endpoint: process.env.SANITY_STUDIO_R2_ENDPOINT,
          publicUrl: process.env.SANITY_STUDIO_R2_PUBLIC_URL,
          uploadPrefix: '', // 'uploads', 'videos', 'assets'…
          sendUserToken: true,
        }),
      ],
    }),
  ],
})
```

Then use the `remoteFile` field type in your schema, in this example for videos:

```ts
import {defineField, defineType} from 'sanity'

export const page = defineType({
  name: 'page',
  type: 'document',
  fields: [
    defineField({
      name: 'video',
      title: 'Video',
      type: 'remoteFile',
      options: {
        // accept: 'video/*', // limit to videos only
        // requirePoster: true, // require a poster when the selected file is a video
        provider: 'r2', // specify the provider id to use
      },
    }),
  ],
})
```

## Setup Cloudflare R2

Run the interactive R2 setup after installing the plugin:

```sh
npx sanity-plugin-remote-files setup r2 remote-files-r2-worker
```

The setup will:

- Create or reuse an R2 bucket
- Generate and deploy the Worker used by the plugin
- Configure the public file URL and allowed Studio origins
- Print the Sanity config snippet to add to your Studio

If you only want the Worker files without running Cloudflare setup:

```sh
npx sanity-plugin-remote-files setup r2 remote-files-r2-worker --template-only
```

## Setup S3

S3 setup scaffolds a small Express API template. Bucket, IAM and deployment differ between AWS setups, so those stay explicit.

```sh
npx sanity-plugin-remote-files setup s3 remote-files-s3-api
```

## Securing the backend

With `sendUserToken: true` and `auth: {loginMethod: 'token'}`, the Studio sends the logged-in user's Sanity token. Both templates accept it only for users allowed to create documents in your dataset, so no secret sits in the Studio bundle. Without `SANITY_PROJECT_ID` or `REMOTE_FILES_SECRET`, every request gets `401`.

That token acts as the user on your Sanity project, so only enable `sendUserToken` for a backend you trust, over HTTPS.

A delete with a user token gets `409` while a `remoteFiles.file` document still has that key. Users who cannot delete the document cannot delete the object either.

| Variable                | Default      | Purpose                                           |
| ----------------------- | ------------ | ------------------------------------------------- |
| `SANITY_PROJECT_ID`     | —            | Checks the user's token against your project.     |
| `SANITY_DATASET`        | `production` | Dataset whose edit rights are checked.            |
| `REMOTE_FILES_SECRET`   | —            | Optional shared bearer token, see below.          |
| `ALLOWED_ORIGINS`       | —            | Comma-separated Studio origins allowed by CORS.   |
| `MAX_UPLOAD_MB`         | `100`        | Rejects larger uploads with `413`.                |
| `ALLOWED_CONTENT_TYPES` | all          | Comma-separated `video/mp4` or `video/*` entries. |

A provider with its own `headers: {authorization: 'Bearer <secret>'}` sends that instead of the user's token. The secret is then part of the Studio bundle: anyone who can load the Studio can read it and upload or delete files. Only use it behind a login you control.

## Options

### `remoteFiles(config)`

Main plugin function. Adds the `remoteFiles.file` document type, the `remoteFile` field type and the Studio tool.

- `providers: RemoteFilesProvider[]` - configured storage providers
- `tool.name?: string` - tool route name. Default: `'remote-files'`
- `tool.title?: string` - tool title. Default: `'Remote files'`
- `tool.description?: string` - text shown at the top of the tool
- `fileActions?: RemoteFileAction[]` - custom buttons for a file, see [File actions](#file-actions)

### `remoteFile` field options

- `accept?: string` - value passed to the native file input, for example `'video/*'` or `'.pdf'`.
- `provider?: string` - provider id to use for this field. If omitted, the first provider is used.
- `requirePoster?: boolean` - require a poster when this field references a video file. Default: `false`.

Provider ids are stored on file documents and make multiple instances possible:

```ts
remoteFiles({
  providers: [
    cloudflareR2Provider({
      id: 'marketing-r2',
      endpoint: process.env.SANITY_STUDIO_MARKETING_R2_ENDPOINT,
    }),
    cloudflareR2Provider({
      id: 'product-r2',
      endpoint: process.env.SANITY_STUDIO_PRODUCT_R2_ENDPOINT,
    }),
  ],
})
```

### File actions

`fileActions` adds your own buttons next to the built-in ones, in the file details dialog (tool and field) and in the file card of `remoteFile` fields. Each action is a React component that gets the file and returns a button, or `null` to hide it.

```tsx
import {Button} from '@sanity/ui'
import {useClient} from 'sanity'
import type {RemoteFileActionProps} from 'sanity-plugin-remote-files'

function CompressVideoAction({file, readOnly, onUpdate}: RemoteFileActionProps) {
  const client = useClient({apiVersion: '2025-01-01'})

  if (!file.contentType?.startsWith('video/')) return null

  async function compress() {
    const size = await myCompressionService(file.url, file.key)
    const updated = await client.patch(file._id).set({size}).commit()
    onUpdate({...file, ...updated})
  }

  return <Button disabled={readOnly} mode="ghost" onClick={compress} text="Compress" />
}

remoteFiles({
  providers: [/* ... */],
  fileActions: [CompressVideoAction],
})
```

Props:

- `file: RemoteFileDocument` - the file document
- `provider?: RemoteFilesProvider` - the provider that stores the file
- `context: 'details' | 'input'` - the file details dialog, or the file card of a field
- `readOnly: boolean` - the field is read-only (always `false` in the details dialog)
- `onUpdate(file)` - call it with the patched document to refresh the dialog, the library and the field. If the action changes the poster, also set `posterUrl`

## Adding Providers

Providers are not tied to Cloudflare Workers. The bundled R2 setup uses a Worker because it is a good fit for R2, but other providers can use any backend, SDK, signed URL flow or REST API.

Cloudflare R2 and the S3 template both use the same basic idea: the Studio talks to your Worker/API and that backend talks to storage with the real credentials.

The default backend contract is intentionally small:

```txt
POST   /upload      multipart/form-data with a `file` field
DELETE /files/:key  delete a stored object
```

`POST /upload` returns the file metadata the plugin stores in Sanity:

```ts
{
  key: string
  url: string
  filename: string
  contentType?: string
  size?: number
  duration?: number
  width?: number
  height?: number
}
```

If another storage provider can follow that contract, adding it is usually just a small provider factory:

```ts
import {createRemoteFilesProvider} from 'sanity-plugin-remote-files'

export function myProvider(config: {id: string; endpoint: string; title?: string}) {
  return createRemoteFilesProvider(config, {title: 'My Provider'})
}
```

For signed URL flows, use `signedUrlProvider` with a backend endpoint that creates signed upload URLs and a delete endpoint. For anything else, providers can define custom `uploadFile` and `deleteFile` handlers. Keep secrets out of Studio code; prefer calling your own backend for privileged operations.

## Querying

Files are stored as `remoteFiles.file` documents. A `remoteFile` field stores a reference to one of those documents.

```groq
*[_type == 'page']{
  title,
  video{
    asset->{
      _id,
      title,
      filename,
      url,
      key,
      provider,
      contentType,
      duration,
      width,
      height,
      size,
      uploadedAt
    }
  }
}
```

For a cleaner frontend projection:

```groq
*[_type == 'page']{
  title,
  "video": video.asset->{
    "title": coalesce(title, filename),
    filename,
    url,
    contentType,
    duration,
    width,
    height,
    size
  }
}
```

## License

[MIT](LICENSE) © Félix Péault (Flayks)

## Develop & test

This plugin uses [@sanity/plugin-kit](https://github.com/sanity-io/plugins/tree/main/packages/@sanity/plugin-kit)
with default configuration for build & watch scripts.

See [Testing a plugin in Sanity Studio](https://github.com/sanity-io/plugins/tree/main/packages/@sanity/plugin-kit#testing-a-plugin-in-sanity-studio)
on how to run this plugin with hotreload in the studio.
