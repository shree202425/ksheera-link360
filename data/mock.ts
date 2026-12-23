import type { StatusTone } from '@/types'

/* ------------------------------------------------------------------ */
/*  Deterministic pseudo-random helpers (stable across SSR/CSR)        */
/* ------------------------------------------------------------------ */

function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function pick<T>(rnd: () => number, arr: T[]): T {
  return arr[Math.floor(rnd() * arr.length)]
}

/* ------------------------------------------------------------------ */
/*  Reference vocabularies (Karnataka dairy context)                   */
/* ------------------------------------------------------------------ */

const FIRST = [
  'Ramesh', 'Lakshmi', 'Suresh', 'Girish', 'Manjula', 'Basavaraj', 'Nagaraj',
  'Shanthamma', 'Prakash', 'Kavya', 'Mahadeva', 'Rekha', 'Ganesh', 'Sunitha',
  'Yogesh', 'Bhavya', 'Chandru', 'Deepa', 'Kiran', 'Anitha',
]
const LAST = [
  'Gowda', 'Naik', 'Patil', 'Rao', 'Shetty', 'Reddy', 'Hegde', 'Kulkarni',
  'Desai', 'Murthy', 'Bhat', 'Poojary',
]
const VILLAGES = [
  'Hosahalli', 'Kadaba', 'Belur', 'Channapatna', 'Malavalli', 'Nagamangala',
  'Srirangapatna', 'Yelandur', 'Gundlupet', 'Krishnarajpet',
]
const TALUKS = ['Mandya', 'Hassan', 'Mysuru', 'Chamarajanagar', 'Tumakuru', 'Ramanagara']
const DISTRICTS = ['Mandya', 'Hassan', 'Mysuru', 'Tumakuru', 'Ramanagara', 'Kolar']
const SOCIETIES = [
  'Hosahalli MPCS', 'Kadaba DCS', 'Belur Milk Union', 'Channapatna DCS',
  'Malavalli MPCS', 'Nagamangala DCS', 'Yelandur MPCS', 'Gundlupet DCS',
]
const BREEDS = ['Holstein Friesian', 'Jersey', 'Gir', 'Sahiwal', 'HF Cross', 'Deoni']

const rnd = seeded(4242)

export function fullName(i: number) {
  const r = seeded(i + 7)
  return `${pick(r, FIRST)} ${pick(r, LAST)}`
}

function money(n: number) {
  return `₹${n.toLocaleString('en-IN')}`
}

function dateOffset(days: number) {
  const d = new Date(2026, 6, 30)
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

/* ------------------------------------------------------------------ */
/*  Status helpers                                                     */
/* ------------------------------------------------------------------ */

export const statusTone: Record<string, StatusTone> = {
  Active: 'success', Paid: 'success', Approved: 'success', Verified: 'success',
  Completed: 'success', Healthy: 'success', Settled: 'success', Online: 'success',
  Pending: 'warning', 'In Review': 'warning', Scheduled: 'warning',
  Processing: 'warning', 'Due Soon': 'warning', Draft: 'warning',
  Rejected: 'danger', Failed: 'danger', Overdue: 'danger', Expired: 'danger',
  Sick: 'danger', Offline: 'danger',
  New: 'info', Submitted: 'info', Renewal: 'info', Open: 'info',
  Inactive: 'neutral', Closed: 'neutral', Archived: 'neutral',
}

/* ------------------------------------------------------------------ */
/*  Chart series                                                       */
/* ------------------------------------------------------------------ */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function milkTrend() {
  const random = seeded(101)
  return MONTHS.map((m, i) => ({
    month: m,
    morning: 380 + Math.round(random() * 120) + i * 6,
    evening: 300 + Math.round(random() * 110) + i * 4,
  }))
}

export function revenueTrend() {
  const random = seeded(202)
  return MONTHS.map((m) => ({
    month: m,
    revenue: 1_800_000 + Math.round(random() * 900_000),
    payout: 1_200_000 + Math.round(random() * 700_000),
  }))
}

export function qualitySplit() {
  return [
    { name: 'A Grade', value: 62, fill: 'var(--color-chart-1)' },
    { name: 'B Grade', value: 26, fill: 'var(--color-chart-2)' },
    { name: 'C Grade', value: 9, fill: 'var(--color-chart-3)' },
    { name: 'Rejected', value: 3, fill: 'var(--color-chart-4)' },
  ]
}

export function fatSnfTrend() {
  return MONTHS.slice(0, 8).map((m) => ({
    day: m,
    fat: +(3.6 + rnd() * 1.2).toFixed(1),
    snf: +(8.2 + rnd() * 0.9).toFixed(1),
  }))
}

export function districtBars() {
  return DISTRICTS.map((d) => ({
    district: d,
    litres: 42_000 + Math.round(rnd() * 58_000),
  }))
}

export function weeklyCollection() {
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
    day,
    litres: 210 + Math.round(rnd() * 160),
  }))
}

/* ------------------------------------------------------------------ */
/*  Table datasets                                                     */
/* ------------------------------------------------------------------ */

type Row = Record<string, string | number>

function rows(n: number, fn: (i: number, r: () => number) => Row): Row[] {
  return Array.from({ length: n }, (_, i) => fn(i, seeded(i * 31 + 3)))
}

export const datasets: Record<string, { columns: { key: string; header: string; tone?: boolean; money?: boolean; align?: 'left' | 'right' }[]; rows: Row[] }> = {
  'milk-collection': {
    columns: [
      { key: 'id', header: 'Entry ID' },
      { key: 'date', header: 'Date' },
      { key: 'shift', header: 'Shift' },
      { key: 'litres', header: 'Litres' },
      { key: 'fat', header: 'Fat %' },
      { key: 'snf', header: 'SNF %' },
      { key: 'rate', header: 'Rate/L', money: true },
      { key: 'amount', header: 'Amount', money: true },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(64, (i, r) => {
      const litres = +(4 + r() * 12).toFixed(1)
      const rate = 34 + Math.round(r() * 12)
      return {
        id: `MC-${25400 + i}`,
        date: dateOffset(i),
        shift: r() > 0.5 ? 'Morning' : 'Evening',
        litres,
        fat: +(3.4 + r() * 1.4).toFixed(1),
        snf: +(8.1 + r() * 0.8).toFixed(1),
        rate,
        amount: Math.round(litres * rate),
        status: r() > 0.15 ? 'Verified' : 'Pending',
      }
    }),
  },
  passbook: {
    columns: [
      { key: 'id', header: 'Txn ID' },
      { key: 'date', header: 'Date' },
      { key: 'particulars', header: 'Particulars' },
      { key: 'credit', header: 'Credit', money: true },
      { key: 'debit', header: 'Debit', money: true },
      { key: 'balance', header: 'Balance', money: true },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(48, (i, r) => {
      const credit = r() > 0.3 ? Math.round(1200 + r() * 6000) : 0
      const debit = credit ? 0 : Math.round(400 + r() * 2500)
      return {
        id: `TXN-${89100 + i}`,
        date: dateOffset(i * 2),
        particulars: credit ? 'Milk payment credit' : pick(r, ['Cattle feed', 'Loan EMI', 'Insurance premium', 'Medicine']),
        credit,
        debit,
        balance: Math.round(18000 + r() * 40000),
        status: 'Paid',
      }
    }),
  },
  payments: {
    columns: [
      { key: 'id', header: 'Payment ID' },
      { key: 'cycle', header: 'Cycle' },
      { key: 'date', header: 'Date' },
      { key: 'litres', header: 'Litres' },
      { key: 'gross', header: 'Gross', money: true },
      { key: 'deductions', header: 'Deductions', money: true },
      { key: 'net', header: 'Net Paid', money: true },
      { key: 'mode', header: 'Mode' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(36, (i, r) => {
      const gross = Math.round(6000 + r() * 20000)
      const deductions = Math.round(gross * (0.04 + r() * 0.06))
      return {
        id: `PAY-${44120 + i}`,
        cycle: `Cycle ${36 - i}`,
        date: dateOffset(i * 10),
        litres: Math.round(180 + r() * 320),
        gross,
        deductions,
        net: gross - deductions,
        mode: pick(r, ['NEFT', 'UPI', 'IMPS']),
        status: r() > 0.12 ? 'Paid' : 'Processing',
      }
    }),
  },
  coupons: {
    columns: [
      { key: 'code', header: 'Coupon' },
      { key: 'title', header: 'Offer' },
      { key: 'category', header: 'Category' },
      { key: 'discount', header: 'Discount' },
      { key: 'expiry', header: 'Valid Till' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(22, (i, r) => ({
      code: `KL${1000 + i}`,
      title: pick(r, ['Cattle Feed Bonus', 'Mineral Mixture Offer', 'Vet Visit Free', 'Fodder Seeds Combo', 'Insurance Cashback']),
      category: pick(r, ['Feed', 'Veterinary', 'Insurance', 'Equipment']),
      discount: `${pick(r, [10, 15, 20, 25, 30])}%`,
      expiry: dateOffset(-1 * Math.round(r() * 60) - 5),
      status: r() > 0.25 ? 'Active' : 'Expired',
    })),
  },
  appointments: {
    columns: [
      { key: 'id', header: 'Ref' },
      { key: 'type', header: 'Service' },
      { key: 'doctor', header: 'Officer' },
      { key: 'date', header: 'Date' },
      { key: 'slot', header: 'Slot' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(20, (i, r) => ({
      id: `APT-${7300 + i}`,
      type: pick(r, ['Vaccination', 'AI Service', 'Health Check', 'Pregnancy Scan', 'Deworming']),
      doctor: `Dr. ${fullName(i + 40)}`,
      date: dateOffset(-1 * Math.round(r() * 30)),
      slot: pick(r, ['09:00 AM', '11:30 AM', '02:00 PM', '04:30 PM']),
      status: pick(r, ['Scheduled', 'Completed', 'Pending']),
    })),
  },
  products: {
    columns: [
      { key: 'sku', header: 'SKU' },
      { key: 'name', header: 'Product' },
      { key: 'category', header: 'Category' },
      { key: 'price', header: 'Price', money: true },
      { key: 'stock', header: 'Stock' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(28, (i, r) => ({
      sku: `SKU-${3100 + i}`,
      name: pick(r, ['Dairy Cattle Feed 50kg', 'Mineral Mixture 5kg', 'Milking Machine', 'Fodder Seeds', 'Calcium Supplement', 'Silage Bales']),
      category: pick(r, ['Feed', 'Equipment', 'Supplement', 'Fodder']),
      price: Math.round(250 + r() * 18000),
      stock: Math.round(r() * 400),
      status: r() > 0.2 ? 'Active' : 'Inactive',
    })),
  },
  farmers: {
    columns: [
      { key: 'id', header: 'Farmer ID' },
      { key: 'name', header: 'Name' },
      { key: 'village', header: 'Village' },
      { key: 'society', header: 'Society' },
      { key: 'cattle', header: 'Cattle' },
      { key: 'avgLitres', header: 'Avg L/day' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(120, (i, r) => ({
      id: `FRM-${102000 + i}`,
      name: fullName(i),
      village: pick(r, VILLAGES),
      society: pick(r, SOCIETIES),
      cattle: Math.round(1 + r() * 12),
      avgLitres: +(6 + r() * 40).toFixed(1),
      status: r() > 0.1 ? 'Active' : 'Inactive',
    })),
  },
  users: {
    columns: [
      { key: 'id', header: 'User ID' },
      { key: 'name', header: 'Name' },
      { key: 'role', header: 'Role' },
      { key: 'scope', header: 'Scope' },
      { key: 'lastActive', header: 'Last Active' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(60, (i, r) => ({
      id: `USR-${5000 + i}`,
      name: fullName(i + 12),
      role: pick(r, ['Super Admin', 'District Admin', 'Dairy Society Admin', 'Veterinary Doctor', 'Insurance Officer']),
      scope: pick(r, DISTRICTS),
      lastActive: `${Math.round(r() * 58) + 1}m ago`,
      status: r() > 0.15 ? 'Active' : 'Inactive',
    })),
  },
  roles: {
    columns: [
      { key: 'role', header: 'Role' },
      { key: 'users', header: 'Users' },
      { key: 'permissions', header: 'Permissions' },
      { key: 'level', header: 'Access Level' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(9, (i, r) => ({
      role: ['Super Admin', 'District Admin', 'Dairy Society Admin', 'Veterinary Doctor', 'Insurance Officer'][i % 5] ?? 'Insurance Officer',
      users: Math.round(2 + r() * 240),
      permissions: Math.round(8 + r() * 40),
      level: pick(r, ['Full', 'Regional', 'Society', 'Restricted']),
      status: 'Active',
    })),
  },
  permissions: {
    columns: [
      { key: 'module', header: 'Module' },
      { key: 'view', header: 'View' },
      { key: 'create', header: 'Create' },
      { key: 'edit', header: 'Edit' },
      { key: 'delete', header: 'Delete' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(16, (i, r) => ({
      module: pick(r, ['Milk Collection', 'Payments', 'Farmers', 'Reports', 'Users', 'Master Data', 'Insurance', 'Animals'])[i % 8] ?? `Module ${i}`,
      view: 'Yes',
      create: r() > 0.3 ? 'Yes' : 'No',
      edit: r() > 0.4 ? 'Yes' : 'No',
      delete: r() > 0.7 ? 'Yes' : 'No',
      status: 'Active',
    })),
  },
  'audit-logs': {
    columns: [
      { key: 'id', header: 'Log ID' },
      { key: 'actor', header: 'Actor' },
      { key: 'action', header: 'Action' },
      { key: 'module', header: 'Module' },
      { key: 'ip', header: 'IP Address' },
      { key: 'time', header: 'Timestamp' },
      { key: 'status', header: 'Result', tone: true },
    ],
    rows: rows(80, (i, r) => ({
      id: `LOG-${900000 + i}`,
      actor: fullName(i + 3),
      action: pick(r, ['Login', 'Update Record', 'Delete', 'Export Report', 'Create User', 'Change Rate']),
      module: pick(r, ['Auth', 'Payments', 'Master Data', 'Users', 'Reports']),
      ip: `10.${Math.round(r() * 200)}.${Math.round(r() * 200)}.${Math.round(r() * 200)}`,
      time: `${dateOffset(Math.floor(i / 4))} ${String(8 + (i % 12)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
      status: r() > 0.08 ? 'Completed' : 'Failed',
    })),
  },
  states: {
    columns: [
      { key: 'code', header: 'Code' },
      { key: 'name', header: 'Application State' },
      { key: 'districts', header: 'Districts' },
      { key: 'societies', header: 'Societies' },
      { key: 'farmers', header: 'Farmers' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(1, (i, r) => ({
      code: 'KA',
      name: 'Karnataka',
      districts: Math.round(12 + r() * 20),
      societies: Math.round(400 + r() * 1200),
      farmers: Math.round(80000 + r() * 400000),
      status: 'Active',
    })),
  },
  districts: {
    columns: [
      { key: 'id', header: 'ID' },
      { key: 'name', header: 'District' },
      { key: 'taluks', header: 'Taluks' },
      { key: 'societies', header: 'Societies' },
      { key: 'collection', header: 'Daily Litres' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(18, (i, r) => ({
      id: `DST-${300 + i}`,
      name: pick(r, DISTRICTS),
      taluks: Math.round(4 + r() * 8),
      societies: Math.round(30 + r() * 120),
      collection: Math.round(20000 + r() * 80000),
      status: 'Active',
    })),
  },
  taluks: {
    columns: [
      { key: 'id', header: 'ID' },
      { key: 'name', header: 'Taluk' },
      { key: 'district', header: 'District' },
      { key: 'villages', header: 'Villages' },
      { key: 'societies', header: 'Societies' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(30, (i, r) => ({
      id: `TLK-${700 + i}`,
      name: pick(r, TALUKS),
      district: pick(r, DISTRICTS),
      villages: Math.round(20 + r() * 60),
      societies: Math.round(8 + r() * 40),
      status: 'Active',
    })),
  },
  villages: {
    columns: [
      { key: 'id', header: 'ID' },
      { key: 'name', header: 'Village' },
      { key: 'taluk', header: 'Taluk' },
      { key: 'farmers', header: 'Farmers' },
      { key: 'society', header: 'Society' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(45, (i, r) => ({
      id: `VLG-${9000 + i}`,
      name: pick(r, VILLAGES),
      taluk: pick(r, TALUKS),
      farmers: Math.round(40 + r() * 400),
      society: pick(r, SOCIETIES),
      status: 'Active',
    })),
  },
  societies: {
    columns: [
      { key: 'id', header: 'Society ID' },
      { key: 'name', header: 'Society' },
      { key: 'district', header: 'District' },
      { key: 'farmers', header: 'Farmers' },
      { key: 'daily', header: 'Daily Litres' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(40, (i, r) => ({
      id: `SOC-${2200 + i}`,
      name: pick(r, SOCIETIES),
      district: pick(r, DISTRICTS),
      farmers: Math.round(60 + r() * 900),
      daily: Math.round(1200 + r() * 9000),
      status: r() > 0.1 ? 'Active' : 'Inactive',
    })),
  },
  'collection-centers': {
    columns: [
      { key: 'id', header: 'Center ID' },
      { key: 'name', header: 'Center' },
      { key: 'society', header: 'Society' },
      { key: 'capacity', header: 'Capacity (L)' },
      { key: 'utilisation', header: 'Utilisation' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(35, (i, r) => ({
      id: `CC-${5500 + i}`,
      name: `${pick(r, VILLAGES)} Center`,
      society: pick(r, SOCIETIES),
      capacity: Math.round(2000 + r() * 6000),
      utilisation: `${Math.round(40 + r() * 55)}%`,
      status: r() > 0.12 ? 'Online' : 'Offline',
    })),
  },
  inventory: {
    columns: [
      { key: 'sku', header: 'SKU' },
      { key: 'item', header: 'Item' },
      { key: 'category', header: 'Category' },
      { key: 'qty', header: 'Quantity' },
      { key: 'reorder', header: 'Reorder Lvl' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(30, (i, r) => {
      const qty = Math.round(r() * 500)
      const reorder = 80
      return {
        sku: `INV-${6100 + i}`,
        item: pick(r, ['Cattle Feed', 'Mineral Mix', 'Cans (40L)', 'Testing Kit', 'Silage', 'Medicine']),
        category: pick(r, ['Feed', 'Equipment', 'Consumable', 'Medicine']),
        qty,
        reorder,
        status: qty < reorder ? 'Due Soon' : 'Active',
      }
    }),
  },
  'milk-rates': {
    columns: [
      { key: 'id', header: 'Rate ID' },
      { key: 'breed', header: 'Category' },
      { key: 'fatFrom', header: 'Fat %' },
      { key: 'snf', header: 'SNF %' },
      { key: 'rate', header: 'Rate/L', money: true },
      { key: 'effective', header: 'Effective' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(16, (i, r) => ({
      id: `RATE-${400 + i}`,
      breed: pick(r, ['Cow Milk', 'Buffalo Milk']),
      fatFrom: +(3 + i * 0.2).toFixed(1),
      snf: +(8 + r()).toFixed(1),
      rate: 30 + Math.round(r() * 20),
      effective: dateOffset(i * 15),
      status: i === 0 ? 'Active' : 'Archived',
    })),
  },
  animals: {
    columns: [
      { key: 'tag', header: 'Tag ID' },
      { key: 'breed', header: 'Breed' },
      { key: 'owner', header: 'Owner' },
      { key: 'age', header: 'Age (yr)' },
      { key: 'lactation', header: 'Lactation' },
      { key: 'health', header: 'Health', tone: true },
    ],
    rows: rows(70, (i, r) => ({
      tag: `KA-${100000 + i}`,
      breed: pick(r, BREEDS),
      owner: fullName(i),
      age: +(1 + r() * 8).toFixed(1),
      lactation: Math.round(r() * 5),
      health: r() > 0.15 ? 'Healthy' : 'Sick',
    })),
  },
  ai: {
    columns: [
      { key: 'id', header: 'AI Ref' },
      { key: 'tag', header: 'Animal Tag' },
      { key: 'semen', header: 'Semen Breed' },
      { key: 'technician', header: 'Technician' },
      { key: 'date', header: 'Date' },
      { key: 'status', header: 'Result', tone: true },
    ],
    rows: rows(40, (i, r) => ({
      id: `AI-${8800 + i}`,
      tag: `KA-${100000 + Math.round(r() * 70)}`,
      semen: pick(r, BREEDS),
      technician: `Dr. ${fullName(i + 22)}`,
      date: dateOffset(i * 3),
      status: pick(r, ['Completed', 'Pending', 'Scheduled']),
    })),
  },
  claims: {
    columns: [
      { key: 'id', header: 'Claim ID' },
      { key: 'policy', header: 'Policy No.' },
      { key: 'farmer', header: 'Farmer' },
      { key: 'animal', header: 'Animal' },
      { key: 'amount', header: 'Claim Amt', money: true },
      { key: 'date', header: 'Filed On' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(44, (i, r) => ({
      id: `CLM-${77100 + i}`,
      policy: `POL-${33000 + i}`,
      farmer: fullName(i),
      animal: `KA-${100000 + Math.round(r() * 70)}`,
      amount: Math.round(15000 + r() * 60000),
      date: dateOffset(i * 4),
      status: pick(r, ['Submitted', 'In Review', 'Approved', 'Settled', 'Rejected']),
    })),
  },
  policies: {
    columns: [
      { key: 'policy', header: 'Policy No.' },
      { key: 'farmer', header: 'Farmer' },
      { key: 'animal', header: 'Animal Tag' },
      { key: 'sum', header: 'Sum Insured', money: true },
      { key: 'premium', header: 'Premium', money: true },
      { key: 'expiry', header: 'Expiry' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(50, (i, r) => ({
      policy: `POL-${33000 + i}`,
      farmer: fullName(i),
      animal: `KA-${100000 + Math.round(r() * 70)}`,
      sum: Math.round(40000 + r() * 80000),
      premium: Math.round(1500 + r() * 4000),
      expiry: dateOffset(-1 * Math.round(r() * 300)),
      status: pick(r, ['Active', 'Renewal', 'Expired']),
    })),
  },
  inspections: {
    columns: [
      { key: 'id', header: 'Inspection' },
      { key: 'policy', header: 'Policy' },
      { key: 'officer', header: 'Officer' },
      { key: 'location', header: 'Location' },
      { key: 'date', header: 'Date' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(30, (i, r) => ({
      id: `INSP-${4400 + i}`,
      policy: `POL-${33000 + i}`,
      officer: fullName(i + 30),
      location: pick(r, VILLAGES),
      date: dateOffset(i * 2),
      status: pick(r, ['Scheduled', 'Completed', 'Pending']),
    })),
  },
  reports: {
    columns: [
      { key: 'id', header: 'Report ID' },
      { key: 'name', header: 'Report' },
      { key: 'type', header: 'Type' },
      { key: 'period', header: 'Period' },
      { key: 'generated', header: 'Generated' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(26, (i, r) => ({
      id: `RPT-${9200 + i}`,
      name: pick(r, ['Monthly Collection', 'Payment Register', 'Quality Analysis', 'Farmer Growth', 'Revenue Summary', 'Audit Extract']),
      type: pick(r, ['PDF', 'Excel', 'CSV']),
      period: pick(r, ['Jul 2026', 'Jun 2026', 'Q2 2026', 'FY 2025-26']),
      generated: dateOffset(i),
      status: r() > 0.15 ? 'Completed' : 'Processing',
    })),
  },
  backups: {
    columns: [
      { key: 'id', header: 'Backup ID' },
      { key: 'type', header: 'Type' },
      { key: 'size', header: 'Size' },
      { key: 'started', header: 'Started' },
      { key: 'duration', header: 'Duration' },
      { key: 'status', header: 'Status', tone: true },
    ],
    rows: rows(20, (i, r) => ({
      id: `BKP-${1200 + i}`,
      type: pick(r, ['Full', 'Incremental', 'Snapshot']),
      size: `${(2 + r() * 30).toFixed(1)} GB`,
      started: `${dateOffset(i)} 02:00`,
      duration: `${Math.round(3 + r() * 40)} min`,
      status: r() > 0.1 ? 'Completed' : 'Failed',
    })),
  },
}

function workflowDataset(prefix: string, columns: { key: string; header: string; tone?: boolean; money?: boolean }[], statuses: string[], makeReference: (i: number, random: () => number) => { subject: string; reference: string }) {
  return { columns, rows: rows(28, (i, r) => {
    const linked = makeReference(i, r)
    return {
      id: `${prefix}-${7000 + i}`,
      ...linked,
      date: dateOffset(i),
      status: pick(r, statuses),
    }
  }) }
}

Object.assign(datasets, {
  'milk-quality': workflowDataset('QLT', [
    { key: 'id', header: 'Record ID' }, { key: 'subject', header: 'Society' }, { key: 'reference', header: 'Collection ID' },
    { key: 'date', header: 'Tested' }, { key: 'status', header: 'Status', tone: true },
  ], ['Verified', 'Pending', 'Rejected'], (i) => ({ subject: SOCIETIES[i % SOCIETIES.length]!, reference: `MC-${25400 + (i % 64)}` })),
  devices: workflowDataset('DEV', [
    { key: 'id', header: 'Device ID' }, { key: 'subject', header: 'Device' }, { key: 'reference', header: 'Society' },
    { key: 'date', header: 'Last Sync' }, { key: 'status', header: 'Status', tone: true },
  ], ['Online', 'Offline', 'Pending'], (i) => ({ subject: i % 2 ? 'Milk Analyzer' : 'Weighing Scale', reference: SOCIETIES[i % SOCIETIES.length]! })),
  applications: workflowDataset('APP', [
    { key: 'id', header: 'Application ID' }, { key: 'subject', header: 'Applicant' }, { key: 'reference', header: 'Animal Tag' },
    { key: 'date', header: 'Submitted' }, { key: 'status', header: 'Status', tone: true },
  ], ['Submitted', 'In Review', 'Approved', 'Rejected'], (i) => ({ subject: fullName(i % 120), reference: `KA-${100000 + (i % 70)}` })),
  treatments: workflowDataset('TRT', [
    { key: 'id', header: 'Record ID' }, { key: 'subject', header: 'Farmer' }, { key: 'reference', header: 'Animal ID' },
    { key: 'date', header: 'Visit Date' }, { key: 'status', header: 'Status', tone: true },
  ], ['Completed', 'Scheduled', 'Pending'], (i) => ({ subject: fullName(i % 120), reference: `KA-${100000 + (i % 70)}` })),
  vaccinations: workflowDataset('VAC', [
    { key: 'id', header: 'Vaccination ID' }, { key: 'subject', header: 'Farmer' }, { key: 'reference', header: 'Animal ID' },
    { key: 'date', header: 'Due Date' }, { key: 'status', header: 'Status', tone: true },
  ], ['Completed', 'Scheduled', 'Overdue'], (i) => ({ subject: fullName(i % 120), reference: `KA-${100000 + (i % 70)}` })),
})

/* ------------------------------------------------------------------ */
/*  Misc content for landing + panels                                  */
/* ------------------------------------------------------------------ */

export const notifications = [
  { id: 1, title: 'Milk payment credited', desc: '₹4,820 for cycle 34 has been settled to your account.', time: '12m ago', tone: 'success' as StatusTone, unread: true },
  { id: 2, title: 'Vaccination reminder', desc: 'FMD booster for tag KA-100042 is due in 3 days.', time: '1h ago', tone: 'warning' as StatusTone, unread: true },
  { id: 3, title: 'New scheme available', desc: 'Nandini Kshemabhagya subsidy applications are now open.', time: '4h ago', tone: 'info' as StatusTone, unread: true },
  { id: 4, title: 'Quality grade improved', desc: 'Your average fat rose to 4.2% this week. Great work!', time: 'Yesterday', tone: 'success' as StatusTone, unread: false },
  { id: 5, title: 'Coupon expiring soon', desc: 'Cattle feed bonus KL1004 expires in 2 days.', time: 'Yesterday', tone: 'warning' as StatusTone, unread: false },
]

export const govtSchemes = [
  { name: 'Nandini Kshemabhagya', dept: 'Dept. of Animal Husbandry', benefit: '₹5 per litre incentive', status: 'Active', deadline: 'Ongoing' },
  { name: 'Pashu Kisan Credit Card', dept: 'NABARD', benefit: 'Collateral-free loans up to ₹3L', status: 'Active', deadline: '31 Aug 2026' },
  { name: 'National Livestock Mission', dept: 'Govt. of India', benefit: '50% subsidy on dairy units', status: 'Active', deadline: '15 Sep 2026' },
  { name: 'Cattle Insurance Scheme', dept: 'KMF', benefit: 'Subsidised premium at 20%', status: 'Active', deadline: 'Ongoing' },
  { name: 'Fodder Development Programme', dept: 'State Govt.', benefit: 'Free fodder seed kits', status: 'Closed', deadline: 'Expired' },
  { name: 'Dairy Entrepreneurship Dev.', dept: 'NABARD', benefit: 'Back-ended capital subsidy', status: 'Active', deadline: '30 Oct 2026' },
]

export const timeline = [
  { title: 'Milk collected — Morning', desc: '9.4 L at Hosahalli Center, Fat 4.1% / SNF 8.6%', time: 'Today, 06:40 AM', tone: 'success' as StatusTone },
  { title: 'Quality test verified', desc: 'Sample graded A. Rate applied ₹42.5/L.', time: 'Today, 07:05 AM', tone: 'info' as StatusTone },
  { title: 'Payment cycle processed', desc: 'Cycle 34 net payout ₹4,820 credited via NEFT.', time: 'Yesterday, 05:30 PM', tone: 'success' as StatusTone },
  { title: 'Vet appointment booked', desc: 'Health check for KA-100042 on 02 Aug, 11:30 AM.', time: '2 days ago', tone: 'warning' as StatusTone },
  { title: 'Insurance renewed', desc: 'Policy POL-33001 renewed for 12 months.', time: '5 days ago', tone: 'info' as StatusTone },
]

export const chatSuggestions = [
  'How is my milk quality this month?',
  'When is my next payment?',
  'Which government schemes am I eligible for?',
  'Book a veterinary appointment',
  'How can I improve my SNF percentage?',
]
