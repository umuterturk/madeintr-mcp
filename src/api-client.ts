import fs from 'node:fs'
import path from 'node:path'

const DEFAULT_API_URL = 'https://madeintr.app'

export class MadeintrClient {
  private baseUrl: string
  private apiKey: string

  constructor(apiKey: string, apiUrl?: string) {
    this.apiKey = apiKey
    this.baseUrl = (apiUrl ?? DEFAULT_API_URL).replace(/\/$/, '')
  }

  private async request<T>(
    method: string,
    path: string,
    body?: Record<string, unknown>,
    query?: Record<string, string>,
  ): Promise<T> {
    let url = `${this.baseUrl}${path}`
    if (query) {
      const params = new URLSearchParams(query)
      url += `?${params.toString()}`
    }

    const res = await fetch(url, {
      method,
      headers: {
        'X-API-Key': this.apiKey,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }))
      throw new Error(
        `API error ${res.status}: ${(err as Record<string, unknown>).error ?? JSON.stringify(err)}`
      )
    }

    if (res.status === 204) return undefined as T
    return res.json() as Promise<T>
  }

  async createApp(data: Record<string, unknown>): Promise<{ id: string; slug: string; url: string }> {
    return this.request('POST', '/api/apps', data)
  }

  async updateApp(id: string, data: Record<string, unknown>): Promise<{ id: string; slug: string; url: string; updatedAt: string }> {
    return this.request('PATCH', `/api/apps/${id}`, data)
  }

  async getApp(id: string): Promise<Record<string, unknown>> {
    return this.request('GET', `/api/apps/${id}`)
  }

  async listApps(params?: { status?: string; limit?: number }): Promise<{ apps: Record<string, unknown>[]; total: number }> {
    const query: Record<string, string> = {}
    if (params?.status) query.status = params.status
    if (params?.limit) query.limit = String(params.limit)
    return this.request('GET', '/api/apps', undefined, query)
  }

  async deleteApp(id: string): Promise<void> {
    return this.request('DELETE', `/api/apps/${id}`)
  }

  async getUploadUrl(
    filename: string,
    contentType: string,
  ): Promise<{ uploadUrl: string; downloadUrl: string; storagePath: string }> {
    return this.request('POST', '/api/images/upload-url', { filename, contentType })
  }

  async uploadFile(uploadUrl: string, filePath: string, contentType: string): Promise<void> {
    const absolutePath = path.resolve(filePath)
    const fileBuffer = fs.readFileSync(absolutePath)

    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
      },
      body: fileBuffer,
    })

    if (!res.ok) {
      throw new Error(`Upload failed: ${res.status} ${res.statusText}`)
    }
  }
}

const CONTENT_TYPE_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

export function detectContentType(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase()
  return CONTENT_TYPE_MAP[ext] ?? null
}

export function validateImageFile(filePath: string): { valid: boolean; error?: string } {
  const absolutePath = path.resolve(filePath)

  if (!fs.existsSync(absolutePath)) {
    return { valid: false, error: `File not found: ${absolutePath}` }
  }

  const stat = fs.statSync(absolutePath)
  if (stat.size > 5 * 1024 * 1024) {
    return { valid: false, error: 'File exceeds 5MB limit' }
  }

  const contentType = detectContentType(filePath)
  if (!contentType) {
    return { valid: false, error: `Unsupported image format. Supported: ${Object.keys(CONTENT_TYPE_MAP).join(', ')}` }
  }

  return { valid: true }
}
