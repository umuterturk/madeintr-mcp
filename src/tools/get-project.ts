import type { MadeintrClient } from '../api-client.js'

export const getProjectTool = {
  name: 'get_project',
  description: 'Get full details of a specific project by ID.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'string',
        description: 'Project ID',
      },
    },
    required: ['id'],
  },
}

export async function handleGetProject(
  client: MadeintrClient,
  args: { id: string },
): Promise<string> {
  const app = await client.getApp(args.id)

  const sections = (app.sections as Record<string, unknown>[]) ?? []
  const sectionSummary = sections.map((s) => {
    switch (s.type) {
      case 'markdown': return `  - Markdown section (${(s.content as string).length} chars)`
      case 'images': return `  - Images section (${(s.urls as string[]).length} images)`
      case 'video': return `  - Video section (YouTube: ${s.videoId})`
      case 'link': return `  - Link: ${s.label} (${s.url})`
      default: return `  - Unknown section type: ${s.type}`
    }
  })

  const tags = (app.tags as string[]) ?? []
  const primaryLink = app.primaryLink as Record<string, unknown> | null

  return [
    `**${app.title}** (${app.status})`,
    `ID: ${app.id}`,
    `URL: ${app.url}`,
    `Category: ${app.category}`,
    tags.length > 0 ? `Tags: ${tags.join(', ')}` : null,
    app.shortDescription ? `Description: ${app.shortDescription}` : null,
    app.coverImageURL ? `Cover image: ${app.coverImageURL}` : null,
    primaryLink ? `Primary link: ${primaryLink.label} - ${primaryLink.url} (${primaryLink.platform})` : null,
    `Views: ${app.viewCount}`,
    `Created: ${app.createdAt}`,
    `Updated: ${app.updatedAt}`,
    sections.length > 0 ? `\nSections (${sections.length}):\n${sectionSummary.join('\n')}` : 'No sections',
  ].filter(Boolean).join('\n')
}
