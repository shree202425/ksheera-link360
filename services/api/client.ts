import { apiConfig } from './config'

export type ApiErrorCode = 'NETWORK_ERROR' | 'TIMEOUT' | 'UNAUTHORIZED' | 'VALIDATION' | 'UNKNOWN'

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status?: number
  readonly details?: unknown
  constructor(message: string, code: ApiErrorCode = 'UNKNOWN', status?: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

type RequestOptions = RequestInit & { token?: string; timeoutMs?: number }
export type RequestInterceptor = (request: Request) => Request | Promise<Request>

let tokenProvider: (() => string | undefined | Promise<string | undefined>) | undefined
let requestInterceptor: RequestInterceptor | undefined
let accessToken: string | undefined
let refreshPromise: Promise<string | undefined> | undefined
let demoTransportEnabled = false

export const apiAuth = {
  setTokenProvider(provider: typeof tokenProvider) { tokenProvider = provider },
  setRequestInterceptor(interceptor?: RequestInterceptor) { requestInterceptor = interceptor },
}

export function setAccessToken(token?: string) { accessToken = token }
export function getAccessToken() { return accessToken }
export function clearAccessToken() { accessToken = undefined }
export function setDemoTransportEnabled(enabled: boolean) { demoTransportEnabled = enabled }
export function isDemoTransportEnabled() { return demoTransportEnabled }
apiAuth.setTokenProvider(() => accessToken)

function buildApiUrl(path: string) {
  const baseUrl = apiConfig.baseUrl.replace(/\/+$/, '')
  const target = `${baseUrl}${path}`
  if (/^https?:\/\//i.test(target)) return target
  const origin = typeof window === 'undefined' ? 'http://localhost:3000' : window.location.origin
  return new URL(target, origin).toString()
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise
  refreshPromise = (async () => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), apiConfig.timeoutMs)
    try {
      const response = await fetch(buildApiUrl('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        credentials: 'include',
        signal: controller.signal,
      })
      if (!response.ok) return undefined
      const result = await response.json() as { access_token?: string; data?: { access_token?: string } }
      const token = result.data?.access_token ?? result.access_token
      if (token) setAccessToken(token)
      return token
    } catch {
      return undefined
    } finally {
      clearTimeout(timeout)
      refreshPromise = undefined
    }
  })()
  return refreshPromise
}

async function request<T>(path: string, options: RequestOptions = {}, canRefresh = true): Promise<T> {
  if (apiConfig.mock) throw new ApiError('Mock transport required', 'NETWORK_ERROR')
  const { token: explicitToken, timeoutMs = apiConfig.timeoutMs, ...requestOptions } = options
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const token = explicitToken ?? await tokenProvider?.()
    const headers = new Headers(requestOptions.headers)
    headers.set('Content-Type', 'application/json')
    if (token) headers.set('Authorization', `Bearer ${token}`)
    let req = new Request(buildApiUrl(path), {
      ...requestOptions,
      headers,
      signal: controller.signal,
      credentials: requestOptions.credentials ?? 'include',
    })
    req = requestInterceptor ? await requestInterceptor(req) : req
    const response = await fetch(req)
    if (response.status === 401 && canRefresh && !path.startsWith('/auth/')) {
      const refreshedToken = await refreshAccessToken()
      if (refreshedToken) return request<T>(path, { ...options, token: refreshedToken }, false)
    }
    if (!response.ok) {
      let message = `Request failed with ${response.status}`
      let details: unknown
      try {
        details = await response.json()
        if (typeof details === 'object' && details !== null) {
          const payload = details as { detail?: unknown; message?: unknown }
          if (typeof payload.detail === 'string') message = payload.detail
          else if (typeof payload.message === 'string') message = payload.message
        }
      } catch {
        details = await response.text()
      }
      const code: ApiErrorCode = response.status === 401 ? 'UNAUTHORIZED' : response.status === 422 ? 'VALIDATION' : 'UNKNOWN'
      throw new ApiError(message, code, response.status, details)
    }
    return response.status === 204 ? undefined as T : await response.json() as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') throw new ApiError('Request timed out', 'TIMEOUT')
    throw new ApiError('Unable to reach the API', 'NETWORK_ERROR', undefined, error)
  } finally { clearTimeout(timeout) }
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'DELETE' }),
}
