import path from 'node:path'
import type { MadeintrClient } from '../api-client.js'
import { detectContentType, validateImageFile } from '../api-client.js'

export const uploadImageTool = {
  name: 'upload_image',
  description: 'Upload an image to madeintr.app storage. Returns a URL that can be used as a cover image or in project sections.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      filePath: {
        type: 'string',
        description: 'Absolute path to the image file on local disk',
      },
    },
    required: ['filePath'],
  },
}

export async function handleUploadImage(
  client: MadeintrClient,
  args: { filePath: string },
): Promise<string> {
  const { filePath } = args

  const validation = validateImageFile(filePath)
  if (!validation.valid) {
    return `Error: ${validation.error}`
  }

  const contentType = detectContentType(filePath)!
  const filename = path.basename(filePath)

  const { uploadUrl, downloadUrl } = await client.getUploadUrl(filename, contentType)
  await client.uploadFile(uploadUrl, filePath, contentType)

  return `Image uploaded successfully!\n\nDownload URL: ${downloadUrl}\n\nUse this URL as coverImageURL or in an images section when submitting/updating a project.`
}
