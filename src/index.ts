#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { MadeintrClient } from './api-client.js'
import { handleSubmitProject } from './tools/submit-project.js'
import { handleUpdateProject } from './tools/update-project.js'
import { handleListProjects } from './tools/list-projects.js'
import { handleGetProject } from './tools/get-project.js'
import { handleDeleteProject } from './tools/delete-project.js'
import { handleUploadImage } from './tools/upload-image.js'

const apiKey = process.env.MADEINTR_API_KEY
if (!apiKey) {
  console.error('Error: MADEINTR_API_KEY environment variable is required.')
  console.error('Get your API key at https://madeintr.app/dashboard/api-keys')
  process.exit(1)
}

const client = new MadeintrClient(apiKey, process.env.MADEINTR_API_URL)

const server = new McpServer({
  name: 'madeintr',
  version: '0.1.0',
})

const categoryEnum = z.enum([
  'games', 'tools', 'utilities', 'art', 'music',
  'books', 'comics', 'physical-games', 'educational', 'other',
])

const platformEnum = z.enum(['web', 'github', 'play-store', 'app-store', 'steam', 'other'])

// submit_project
server.tool(
  'submit_project',
  'Submit a new project to madeintr.app. Creates a project listing with title, description, category, and optional images/links.',
  {
    title: z.string().max(100).describe('Project title (max 100 characters)'),
    category: categoryEnum.describe('Project category'),
    shortDescription: z.string().max(200).optional().describe('Brief description (max 200 characters)'),
    description: z.string().max(10000).optional().describe('Detailed project description in Markdown (added as a markdown section)'),
    tags: z.array(z.string()).max(10).optional().describe('Tags for discoverability (max 10)'),
    primaryLink: z.object({
      label: z.string().describe('Link label'),
      url: z.string().describe('URL'),
      platform: platformEnum.describe('Platform type'),
    }).optional().describe('Primary external link'),
    coverImagePath: z.string().optional().describe('Local file path to cover image (will be uploaded)'),
    screenshotPaths: z.array(z.string()).max(5).optional().describe('Local file paths to screenshots (max 5)'),
    youtubeUrl: z.string().optional().describe('YouTube video URL to embed'),
    status: z.enum(['draft', 'published']).default('draft').describe('Publish immediately or save as draft'),
  },
  async (args) => {
    try {
      const result = await handleSubmitProject(client, args)
      return { content: [{ type: 'text' as const, text: result }] }
    } catch (err) {
      return { content: [{ type: 'text' as const, text: `Error: ${(err as Error).message}` }], isError: true }
    }
  },
)

// update_project
server.tool(
  'update_project',
  'Update an existing project on madeintr.app. Any field provided will overwrite the existing value.',
  {
    id: z.string().describe('Project ID (from submit_project or list_my_projects)'),
    title: z.string().max(100).optional().describe('New title'),
    shortDescription: z.string().max(200).optional().describe('New brief description'),
    category: categoryEnum.optional().describe('New category'),
    tags: z.array(z.string()).max(10).optional().describe('New tags (replaces existing)'),
    coverImagePath: z.string().optional().describe('Local path to new cover image'),
    primaryLink: z.object({
      label: z.string(),
      url: z.string(),
      platform: platformEnum,
    }).optional().describe('New primary link'),
    status: z.enum(['draft', 'published']).optional().describe('Change publish status'),
  },
  async (args) => {
    try {
      const result = await handleUpdateProject(client, args)
      return { content: [{ type: 'text' as const, text: result }] }
    } catch (err) {
      return { content: [{ type: 'text' as const, text: `Error: ${(err as Error).message}` }], isError: true }
    }
  },
)

// list_my_projects
server.tool(
  'list_my_projects',
  'List your projects on madeintr.app. Returns project IDs, titles, statuses, and URLs.',
  {
    status: z.enum(['draft', 'published']).optional().describe('Filter by status'),
    limit: z.number().max(50).optional().describe('Max results (default 20)'),
  },
  async (args) => {
    try {
      const result = await handleListProjects(client, args)
      return { content: [{ type: 'text' as const, text: result }] }
    } catch (err) {
      return { content: [{ type: 'text' as const, text: `Error: ${(err as Error).message}` }], isError: true }
    }
  },
)

// get_project
server.tool(
  'get_project',
  'Get full details of a specific project by ID.',
  {
    id: z.string().describe('Project ID'),
  },
  async (args) => {
    try {
      const result = await handleGetProject(client, args)
      return { content: [{ type: 'text' as const, text: result }] }
    } catch (err) {
      return { content: [{ type: 'text' as const, text: `Error: ${(err as Error).message}` }], isError: true }
    }
  },
)

// delete_project
server.tool(
  'delete_project',
  'Permanently delete a project from madeintr.app. This cannot be undone.',
  {
    id: z.string().describe('Project ID to delete'),
  },
  async (args) => {
    try {
      const result = await handleDeleteProject(client, args)
      return { content: [{ type: 'text' as const, text: result }] }
    } catch (err) {
      return { content: [{ type: 'text' as const, text: `Error: ${(err as Error).message}` }], isError: true }
    }
  },
)

// upload_image
server.tool(
  'upload_image',
  'Upload an image to madeintr.app storage. Returns a URL that can be used as a cover image or in project sections.',
  {
    filePath: z.string().describe('Absolute path to the image file on local disk'),
  },
  async (args) => {
    try {
      const result = await handleUploadImage(client, args)
      return { content: [{ type: 'text' as const, text: result }] }
    } catch (err) {
      return { content: [{ type: 'text' as const, text: `Error: ${(err as Error).message}` }], isError: true }
    }
  },
)

// Start server
const transport = new StdioServerTransport()
await server.connect(transport)
