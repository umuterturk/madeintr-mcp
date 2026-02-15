import type { MadeintrClient } from '../api-client.js'

export const listProjectsTool = {
  name: 'list_my_projects',
  description: 'List your projects on madeintr.app. Returns project IDs, titles, statuses, and URLs.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      status: {
        type: 'string',
        enum: ['draft', 'published'],
        description: 'Filter by status (optional)',
      },
      limit: {
        type: 'number',
        description: 'Maximum number of results (default 20, max 50)',
      },
    },
  },
}

export async function handleListProjects(
  client: MadeintrClient,
  args: { status?: string; limit?: number },
): Promise<string> {
  const result = await client.listApps({
    status: args.status,
    limit: args.limit,
  })

  if (result.apps.length === 0) {
    const filter = args.status ? ` with status "${args.status}"` : ''
    return `No projects found${filter}.`
  }

  const lines = result.apps.map((app) => {
    const status = app.status === 'published' ? '[Published]' : '[Draft]'
    return `- ${status} **${app.title}** (ID: ${app.id})\n  Category: ${app.category} | Views: ${app.viewCount}\n  URL: ${app.url}`
  })

  return `Found ${result.total} project(s):\n\n${lines.join('\n\n')}`
}
