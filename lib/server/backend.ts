export function backendApiBaseUrl(): string | null {
  const configured = process.env.BACKEND_API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim()
  if (configured) {
    if (!/^https?:\/\//i.test(configured)) return null
    return configured.replace(/\/+$/, '').replace(/\/api\/v1$/, '') + '/api/v1'
  }
  if (process.env.NODE_ENV !== 'production') return 'http://127.0.0.1:8000/api/v1'
  return null
}

export function extractBackendMessage(payload: unknown): string | null {
  if (typeof payload === 'string') return payload
  if (!payload || typeof payload !== 'object') return null
  const record = payload as { detail?: unknown; message?: unknown; data?: unknown }
  if (typeof record.detail === 'string') return record.detail
  if (record.detail && typeof record.detail === 'object') {
    const detail = record.detail as { message?: unknown; detail?: unknown }
    if (typeof detail.message === 'string') return detail.message
    if (typeof detail.detail === 'string') return detail.detail
  }
  if (typeof record.message === 'string') return record.message
  if (record.data && typeof record.data === 'object' && typeof (record.data as { message?: unknown }).message === 'string') {
    return (record.data as { message: string }).message
  }
  return null
}
