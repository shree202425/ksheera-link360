import type { RoleId, StatCardData } from '@/types'

export type ResourceRow = Record<string, string | number>
export interface ResourceList { items: ResourceRow[]; columns: { key: string; header: string; tone?: boolean; money?: boolean; align?: 'left' | 'right' }[]; total: number }
export interface DashboardOverview { stats: StatCardData[]; charts: { milkTrend: unknown[]; quality: unknown[]; revenue: unknown[]; weekly: unknown[]; districts: unknown[] }; notifications: unknown[] }
export interface Farmer { id: string; name: string; village: string; taluk: string; district: string; status: string }
export interface MilkCollection { id: string; date: string; litres: number; fat: number; snf: number; amount: number; status: string }
export interface Payment { id: string; date: string; amount: number; status: string }
export interface Product { id: string; name: string; category: string; price: number; stock: number }
export interface Appointment { id: string; date: string; subject: string; status: string }
export interface Notification { id: string; title: string; desc: string; time: string }
export interface InsuranceClaim { id: string; farmer: string; policy: string; amount: number; status: string }
export interface User { id: string; name: string; email: string; role: RoleId; status: string }
export interface AnalyticsSeries { label: string; value: number; delta?: number }
