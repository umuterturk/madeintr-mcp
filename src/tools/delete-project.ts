import type { MadeintrClient } from '../api-client.js'

export const deleteProjectTool = {
  name: 'delete_project',
  description: 'Permanently delete a project from madeintr.app. This cannot be undone.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'string',
        description: 'Project ID to delete',
      },
    },
    required: ['id'],
  },
}

export async function handleDeleteProject(
  client: MadeintrClient,
  args: { id: string },
): Promise<string> {
  await client.deleteApp(args.id)
  return `Project ${args.id} has been permanently deleted.`
}
