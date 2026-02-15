import path from 'node:path'
import type { MadeintrClient } from '../api-client.js'
import { detectContentType, validateImageFile } from '../api-client.js'

export const updateProjectTool = {
  name: 'update_project',
  description: 'Update an existing project on madeintr.app. Any field provided will overwrite the existing value.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'string',
        description: 'Project ID (from submit_project or list_my_projects)',
      },
      title: { type: 'string', description: 'New title (max 100 characters)' },
      shortDescription: { type: 'string', description: 'New brief description (max 200 characters)' },
      category: {
        type: 'string',
        enum: ['games', 'tools', 'utilities', 'art', 'music', 'books', 'comics', 'physical-games', 'educational', 'other'],
      },
      tags: { type: 'array', items: { type: 'string' }, description: 'New tags (replaces existing)' },
      coverImagePath: { type: 'string', description: 'Local path to new cover image' },
      primaryLink: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          url: { type: 'string' },
          platform: { type: 'string', enum: ['web', 'github', 'play-store', 'app-store', 'steam', 'other'] },
        },
        required: ['label', 'url', 'platform'],
      },
      status: { type: 'string', enum: ['draft', 'published'], description: 'Change publish status' },
    },
    required: ['id'],
  },
}

interface UpdateArgs {
  id: string
  title?: string
  shortDescription?: string
  category?: string
  tags?: string[]
  coverImagePath?: string
  primaryLink?: { label: string; url: string; platform: string }
  status?: string
}

export async function handleUpdateProject(
  client: MadeintrClient,
  args: UpdateArgs,
): Promise<string> {
  const payload: Record<string, unknown> = {}

  if (args.title !== undefined) payload.title = args.title
  if (args.shortDescription !== undefined) payload.shortDescription = args.shortDescription
  if (args.category !== undefined) payload.category = args.category
  if (args.tags !== undefined) payload.tags = args.tags
  if (args.primaryLink !== undefined) payload.primaryLink = args.primaryLink
  if (args.status !== undefined) payload.status = args.status

  // Upload new cover image if provided
  if (args.coverImagePath) {
    const validation = validateImageFile(args.coverImagePath)
    if (!validation.valid) {
      return `Error with cover image: ${validation.error}`
    }
    const contentType = detectContentType(args.coverImagePath)!
    const filename = path.basename(args.coverImagePath)
    const { uploadUrl, downloadUrl } = await client.getUploadUrl(filename, contentType)
    await client.uploadFile(uploadUrl, args.coverImagePath, contentType)
    payload.coverImageURL = downloadUrl
  }

  if (Object.keys(payload).length === 0) {
    return 'No fields to update. Provide at least one field to change.'
  }

  const result = await client.updateApp(args.id, payload)

  return `Project updated successfully!\n\nID: ${result.id}\nURL: ${result.url}\nUpdated at: ${result.updatedAt}`
}
