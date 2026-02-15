import path from 'node:path'
import type { MadeintrClient } from '../api-client.js'
import { detectContentType, validateImageFile } from '../api-client.js'

export const submitProjectTool = {
  name: 'submit_project',
  description: 'Submit a new project to madeintr.app. Creates a project listing with title, description, category, and optional images/links.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      title: {
        type: 'string',
        description: 'Project title (max 100 characters)',
      },
      category: {
        type: 'string',
        enum: ['games', 'tools', 'utilities', 'art', 'music', 'books', 'comics', 'physical-games', 'educational', 'other'],
        description: 'Project category',
      },
      shortDescription: {
        type: 'string',
        description: 'Brief description (max 200 characters)',
      },
      description: {
        type: 'string',
        description: 'Detailed project description in Markdown (max 10000 characters). Added as a markdown section.',
      },
      tags: {
        type: 'array',
        items: { type: 'string' },
        description: 'Tags for discoverability (max 10 tags)',
      },
      primaryLink: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Link label (e.g., "Website", "GitHub")' },
          url: { type: 'string', description: 'URL of the link' },
          platform: {
            type: 'string',
            enum: ['web', 'github', 'play-store', 'app-store', 'steam', 'other'],
            description: 'Platform type',
          },
        },
        required: ['label', 'url', 'platform'],
        description: 'Primary external link (e.g., project website or repo)',
      },
      coverImagePath: {
        type: 'string',
        description: 'Local file path to cover image (will be uploaded automatically)',
      },
      screenshotPaths: {
        type: 'array',
        items: { type: 'string' },
        description: 'Local file paths to screenshot images (max 5, will be uploaded)',
      },
      youtubeUrl: {
        type: 'string',
        description: 'YouTube video URL to embed',
      },
      status: {
        type: 'string',
        enum: ['draft', 'published'],
        description: 'Whether to publish immediately or save as draft (default: draft)',
      },
    },
    required: ['title', 'category'],
  },
}

function extractYoutubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 10)
}

interface SubmitArgs {
  title: string
  category: string
  shortDescription?: string
  description?: string
  tags?: string[]
  primaryLink?: { label: string; url: string; platform: string }
  coverImagePath?: string
  screenshotPaths?: string[]
  youtubeUrl?: string
  status?: string
}

export async function handleSubmitProject(
  client: MadeintrClient,
  args: SubmitArgs,
): Promise<string> {
  const sections: Record<string, unknown>[] = []
  let coverImageURL = ''

  // Upload cover image if provided
  if (args.coverImagePath) {
    const validation = validateImageFile(args.coverImagePath)
    if (!validation.valid) {
      return `Error with cover image: ${validation.error}`
    }
    const contentType = detectContentType(args.coverImagePath)!
    const filename = path.basename(args.coverImagePath)
    const { uploadUrl, downloadUrl } = await client.getUploadUrl(filename, contentType)
    await client.uploadFile(uploadUrl, args.coverImagePath, contentType)
    coverImageURL = downloadUrl
  }

  // Add markdown section for description
  if (args.description) {
    sections.push({
      id: generateId(),
      type: 'markdown',
      content: args.description,
    })
  }

  // Upload screenshots and create images section
  if (args.screenshotPaths && args.screenshotPaths.length > 0) {
    const urls: string[] = []
    for (const screenshotPath of args.screenshotPaths.slice(0, 5)) {
      const validation = validateImageFile(screenshotPath)
      if (!validation.valid) {
        return `Error with screenshot ${screenshotPath}: ${validation.error}`
      }
      const contentType = detectContentType(screenshotPath)!
      const filename = path.basename(screenshotPath)
      const { uploadUrl, downloadUrl } = await client.getUploadUrl(filename, contentType)
      await client.uploadFile(uploadUrl, screenshotPath, contentType)
      urls.push(downloadUrl)
    }
    sections.push({
      id: generateId(),
      type: 'images',
      urls,
    })
  }

  // Add YouTube video section
  if (args.youtubeUrl) {
    const videoId = extractYoutubeId(args.youtubeUrl)
    if (!videoId) {
      return `Error: Could not extract YouTube video ID from URL: ${args.youtubeUrl}`
    }
    sections.push({
      id: generateId(),
      type: 'video',
      videoId,
    })
  }

  const payload: Record<string, unknown> = {
    title: args.title,
    category: args.category,
    shortDescription: args.shortDescription ?? '',
    tags: args.tags ?? [],
    coverImageURL,
    primaryLink: args.primaryLink ?? null,
    sections,
    status: args.status ?? 'draft',
  }

  const result = await client.createApp(payload)

  const statusText = (args.status ?? 'draft') === 'published'
    ? 'Published'
    : 'Saved as draft'

  return `Project "${args.title}" submitted successfully! ${statusText}.\n\nProject ID: ${result.id}\nURL: ${result.url}\n\nYou can update it using the update_project tool with ID: ${result.id}`
}
