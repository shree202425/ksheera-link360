import { datasets, districtBars, milkTrend, qualitySplit, revenueTrend, weeklyCollection, notifications } from '@/data/mock'
import { ApiError } from './client'
import type { DashboardOverview, ResourceList } from '@/services/domain/types'

const wait = (ms = 140) => new Promise((resolve) => setTimeout(resolve, ms))

export async function mockGet<T>(path: string): Promise<T> {
  await wait()
  if (path.includes('/dashboard')) return ({ stats: [], charts: { milkTrend: milkTrend(), quality: qualitySplit(), revenue: revenueTrend(), weekly: weeklyCollection(), districts: districtBars() }, notifications } satisfies DashboardOverview) as T
  const aliases: Record<string, string> = { 'milk-quality': 'milk-collection', devices: 'inventory', treatments: 'ai', vaccinations: 'animals', applications: 'claims', insurance: 'claims' }
  const requestedKey = path.replace(/^\//, '').split('/')[0]
  const key = aliases[requestedKey] ?? Object.keys(datasets).find((candidate) => path.includes(candidate)) ?? 'reports'
  const dataset = datasets[key]
  if (!dataset) throw new ApiError(`No mock resource for ${path}`, 'UNKNOWN')
  return ({ items: dataset.rows, columns: dataset.columns, total: dataset.rows.length } satisfies ResourceList) as T
}

export async function mockMutation<T>(body: T): Promise<T> { await wait(180); return body }
