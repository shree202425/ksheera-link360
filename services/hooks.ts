'use client'

import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '@/services/api/client'
import { resourceService } from '@/services/domain/services'
import type { ResourceList } from '@/services/domain/types'

export function useResource(resource: string, enabled = true) {
  const [data, setData] = useState<ResourceList | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<ApiError | null>(null)
  const reload = useCallback(async () => {
    setLoading(true); setError(null)
    try { setData(await resourceService.list(resource)) } catch (cause) { setError(cause instanceof ApiError ? cause : new ApiError('Unable to load resource', 'UNKNOWN')) } finally { setLoading(false) }
  }, [resource])
  useEffect(() => { if (enabled) void reload() }, [enabled, reload])
  return { data, loading, error, reload }
}

export function useDashboardResource(resource: string) { return useResource(resource) }
