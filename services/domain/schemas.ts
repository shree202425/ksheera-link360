import { z } from 'zod'

export const resourceQuerySchema = z.object({ query: z.string().trim().max(100).optional(), status: z.string().trim().max(40).optional(), page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) })
export const milkCollectionSchema = z.object({ litres: z.number().positive().max(1000), fat: z.number().min(0).max(15), snf: z.number().min(0).max(20), shift: z.enum(['Morning', 'Evening']) })
export const paymentSchema = z.object({ amount: z.number().positive(), reference: z.string().trim().min(2).max(80) })
export const appointmentSchema = z.object({ date: z.string().date(), subject: z.string().trim().min(2).max(120) })
export const notificationSchema = z.object({ title: z.string().trim().min(2).max(120), desc: z.string().trim().min(2).max(500) })
export const claimSchema = z.object({ farmerId: z.string().min(1), amount: z.number().positive(), description: z.string().trim().min(10).max(1000) })
export type ResourceQuery = z.infer<typeof resourceQuerySchema>
