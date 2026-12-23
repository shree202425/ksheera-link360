import {
  LayoutDashboard, Droplets, BookOpen, Wallet, QrCode, ShoppingCart, Ticket,
  CalendarClock, FileBarChart, Newspaper, MessageCircle, LifeBuoy, Landmark, Rocket,
  Settings, Database, Map, MapPin, Building2, Warehouse, Users, ShieldCheck,
  KeySquare, Bell, ScrollText, LineChart, HardDriveDownload, HardDriveUpload,
  Milk, PackageSearch, Tag, TrendingUp, Building, IndianRupee, Flame, Gavel,
  Dog, ScanLine, HeartPulse, Syringe, FileText, FilePlus2, BadgeCheck,
  RefreshCw, ClipboardCheck, PawPrint, Layers, CheckCircle2,
} from 'lucide-react'
import type { RoleConfig, RoleId } from '@/types'

export const ROLE_CONFIG: Record<RoleId, RoleConfig> = {
  farmer: {
    id: 'farmer',
    name: 'Farmer Portal',
    shortName: 'Farmer',
    audience: 'Dairy Farmer',
    accent: 'primary',
    icon: PawPrint,
    sections: [
      {
        title: 'Dashboard',
        items: [
          { label: 'Dashboard', slug: 'dashboard', icon: LayoutDashboard, kind: 'dashboard' },
        ],
      },
      {
        title: 'Milk & Money',
        items: [
          { label: 'Daily Milk Collection', slug: 'milk-collection', icon: Droplets, kind: 'table', dataset: 'milk-collection' },
          { label: 'Digital Passbook', slug: 'passbook', icon: BookOpen, kind: 'passbook', dataset: 'passbook' },
          { label: 'Payment Management', slug: 'payments', icon: Wallet, kind: 'table', dataset: 'payments' },
          { label: 'QR Digital Receipts', slug: 'receipts', icon: QrCode, kind: 'receipts' },
          { label: 'Reports', slug: 'reports', icon: FileBarChart, kind: 'table', dataset: 'reports', badge: 'Soon' },
        ],
      },
      {
        title: 'Shopping & Booking',
        items: [
          { label: 'Product Purchase', slug: 'products', icon: ShoppingCart, kind: 'table', dataset: 'products' },
          { label: 'Coupons', slug: 'coupons', icon: Ticket, kind: 'table', dataset: 'coupons' },
          { label: 'My Appointments', slug: 'appointments', icon: CalendarClock, kind: 'table', dataset: 'appointments', badge: 'Soon' },
        ],
      },
      {
        title: 'Communication & Support',
        items: [
          { label: 'Notifications', slug: 'notifications', icon: Bell, kind: 'form' },
          { label: 'News & Announcements', slug: 'news', icon: Newspaper, kind: 'form' },
          { label: 'Farmer Help Chatbot', slug: 'chatbot', icon: MessageCircle, kind: 'chatbot' },
          { label: 'Help Center', slug: 'support', icon: LifeBuoy, kind: 'help' },
        ],
      },
      {
        title: 'Services & Account',
        items: [
          { label: 'Government Schemes', slug: 'schemes', icon: Landmark, kind: 'schemes', badge: 'Demo' },
          { label: 'Upcoming Features', slug: 'roadmap', icon: Rocket, kind: 'roadmap', badge: 'Soon' },
          { label: 'Settings', slug: 'settings', icon: Settings, kind: 'settings' },
        ],
      },
    ],
  },

  'super-admin': {
    id: 'super-admin',
    name: 'Super Admin Console',
    shortName: 'Super Admin',
    audience: 'Karnataka State Administrator',
    accent: 'primary',
    icon: ShieldCheck,
    sections: [
      {
        title: 'Overview',
        items: [
          { label: 'System Dashboard', slug: 'dashboard', icon: LayoutDashboard, kind: 'dashboard' },
          { label: 'Reports & Analytics', slug: 'analytics', icon: LineChart, kind: 'analytics' },
        ],
      },
      {
        title: 'Master Data',
        items: [
          { label: 'States', slug: 'states', icon: Map, kind: 'table', dataset: 'states' },
          { label: 'Districts', slug: 'districts', icon: MapPin, kind: 'table', dataset: 'districts' },
          { label: 'Taluks', slug: 'taluks', icon: Layers, kind: 'table', dataset: 'taluks' },
          { label: 'Villages', slug: 'villages', icon: Building, kind: 'table', dataset: 'villages' },
          { label: 'Dairy Societies', slug: 'societies', icon: Building2, kind: 'table', dataset: 'societies' },
          { label: 'Collection Centers', slug: 'collection-centers', icon: Warehouse, kind: 'table', dataset: 'collection-centers' },
          { label: 'Farmers', slug: 'farmers', icon: Users, kind: 'table', dataset: 'farmers' },
          { label: 'Milk Collection', slug: 'milk-collection', icon: Droplets, kind: 'table', dataset: 'milk-collection' },
          { label: 'Milk Quality', slug: 'milk-quality', icon: CheckCircle2, kind: 'table', dataset: 'milk-quality' },
          { label: 'Digital Receipts', slug: 'receipts', icon: QrCode, kind: 'receipts' },
        ],
      },
      {
        title: 'Commerce & Services',
        items: [
          { label: 'Payments', slug: 'payments', icon: Wallet, kind: 'table', dataset: 'payments' },
          { label: 'Products & Inventory', slug: 'products', icon: PackageSearch, kind: 'table', dataset: 'products' },
          { label: 'Veterinary Management', slug: 'veterinary', icon: HeartPulse, kind: 'table', dataset: 'appointments' },
          { label: 'Insurance Policies', slug: 'policies', icon: BadgeCheck, kind: 'table', dataset: 'policies' },
          { label: 'Claims', slug: 'claims', icon: ClipboardCheck, kind: 'table', dataset: 'claims' },
          { label: 'Government Schemes', slug: 'schemes', icon: Landmark, kind: 'schemes' },
        ],
      },
      {
        title: 'Access Control',
        items: [
          { label: 'Users', slug: 'users', icon: Users, kind: 'table', dataset: 'users' },
          { label: 'Roles', slug: 'roles', icon: ShieldCheck, kind: 'table', dataset: 'roles' },
          { label: 'Permissions', slug: 'permissions', icon: KeySquare, kind: 'table', dataset: 'permissions' },
        ],
      },
      {
        title: 'Governance',
        items: [
          { label: 'Notification Center', slug: 'notifications', icon: Bell, kind: 'form' },
          { label: 'Audit Logs', slug: 'audit-logs', icon: ScrollText, kind: 'table', dataset: 'audit-logs' },
          { label: 'Reports', slug: 'reports', icon: FileBarChart, kind: 'table', dataset: 'reports' },
        ],
      },
      {
        title: 'System',
        items: [
          { label: 'Backup', slug: 'backup', icon: HardDriveDownload, kind: 'table', dataset: 'backups' },
          { label: 'Restore', slug: 'restore', icon: HardDriveUpload, kind: 'form' },
          { label: 'Settings', slug: 'settings', icon: Settings, kind: 'settings' },
        ],
      },
    ],
  },

  'society-admin': {
    id: 'society-admin',
    name: 'Dairy Society Admin',
    shortName: 'Society Admin',
    audience: 'Cooperative Society',
    accent: 'primary',
    icon: Building2,
    sections: [
      {
        title: 'Overview',
        items: [
          { label: 'Dashboard', slug: 'dashboard', icon: LayoutDashboard, kind: 'dashboard' },
          { label: 'Reports & Analytics', slug: 'analytics', icon: LineChart, kind: 'analytics' },
        ],
      },
      {
        title: 'Operations',
        items: [
          { label: 'Farmer Directory', slug: 'farmers', icon: Users, kind: 'table', dataset: 'farmers' },
          { label: 'Farmer Registration', slug: 'farmer-registration', icon: FilePlus2, kind: 'form' },
          { label: 'Dairy Staff Management', slug: 'staff', icon: Users, kind: 'table', dataset: 'users' },
          { label: 'Daily Milk Collection', slug: 'milk-collection', icon: Droplets, kind: 'table', dataset: 'milk-collection' },
          { label: 'Milk Quality Records', slug: 'milk-quality', icon: CheckCircle2, kind: 'table', dataset: 'milk-quality' },
          { label: 'Digital Receipts', slug: 'receipts', icon: QrCode, kind: 'receipts' },
          { label: 'Milk Rate Management', slug: 'milk-rates', icon: IndianRupee, kind: 'table', dataset: 'milk-rates' },
          { label: 'Inventory Management', slug: 'inventory', icon: PackageSearch, kind: 'table', dataset: 'inventory' },
          { label: 'Connected Devices', slug: 'devices', icon: Database, kind: 'table', dataset: 'devices' },
        ],
      },
      {
        title: 'Services & Orders',
        items: [
          { label: 'Farmer Payments', slug: 'payments', icon: Wallet, kind: 'table', dataset: 'payments' },
          { label: 'Products & Orders', slug: 'products', icon: ShoppingCart, kind: 'table', dataset: 'products' },
          { label: 'Veterinary Appointments', slug: 'appointments', icon: CalendarClock, kind: 'table', dataset: 'appointments' },
          { label: 'Farmer Insurance', slug: 'policies', icon: BadgeCheck, kind: 'table', dataset: 'policies' },
        ],
      },
      {
        title: 'Insights',
        items: [
          { label: 'Report Management', slug: 'reports', icon: FileBarChart, kind: 'table', dataset: 'reports' },
          { label: 'Notification Management', slug: 'notifications', icon: Bell, kind: 'form' },
          { label: 'Analytics Dashboard', slug: 'analytics-dashboard', icon: LineChart, kind: 'analytics' },
          { label: 'Settings', slug: 'settings', icon: Settings, kind: 'settings' },
        ],
      },
    ],
  },

  'state-admin': {
    id: 'state-admin',
    name: 'District Admin',
    shortName: 'District Admin',
    audience: 'Assigned District',
    accent: 'primary',
    icon: Landmark,
    sections: [
      {
        title: 'Overview',
        items: [
          { label: 'Dashboard', slug: 'dashboard', icon: LayoutDashboard, kind: 'dashboard' },
        ],
      },
      {
        title: 'Societies & Farmers',
        items: [
          { label: 'Society Directory', slug: 'societies', icon: Building2, kind: 'table', dataset: 'societies' },
          { label: 'Farmer Statistics', slug: 'farmer-statistics', icon: Users, kind: 'analytics' },
          { label: 'Society Performance', slug: 'society-analytics', icon: LineChart, kind: 'analytics' },
        ],
      },
      {
        title: 'Analytics',
        items: [
          { label: 'District Comparison', slug: 'district-analytics', icon: Map, kind: 'analytics' },
          { label: 'Milk Quality Analytics', slug: 'milk-analytics', icon: Milk, kind: 'analytics' },
          { label: 'Revenue Analytics', slug: 'revenue', icon: IndianRupee, kind: 'analytics' },
          { label: 'Payment Monitoring', slug: 'payments', icon: Wallet, kind: 'table', dataset: 'payments' },
          { label: 'Veterinary Services', slug: 'veterinary', icon: HeartPulse, kind: 'table', dataset: 'appointments' },
          { label: 'Insurance Overview', slug: 'policies', icon: BadgeCheck, kind: 'table', dataset: 'policies' },
          { label: 'Livestock Statistics', slug: 'livestock-statistics', icon: Dog, kind: 'analytics' },
        ],
      },
      {
        title: 'Governance',
        items: [
          { label: 'Policy Management', slug: 'policy', icon: Gavel, kind: 'form' },
          { label: 'Reports', slug: 'reports', icon: FileBarChart, kind: 'table', dataset: 'reports' },
        ],
      },
    ],
  },

  'ai-doctor': {
    id: 'ai-doctor',
    name: 'Veterinary Doctor Portal',
    shortName: 'Veterinary Doctor',
    audience: 'Veterinary Officer',
    accent: 'primary',
    icon: HeartPulse,
    sections: [
      {
        title: 'Overview',
        items: [
          { label: 'Dashboard', slug: 'dashboard', icon: LayoutDashboard, kind: 'dashboard' },
        ],
      },
      {
        title: 'Farmers & Animals',
        items: [
          { label: 'Farmer Directory', slug: 'farmers', icon: Users, kind: 'table', dataset: 'farmers' },
          { label: 'Animal Registration', slug: 'animal-registration', icon: FilePlus2, kind: 'form' },
          { label: 'Registered Cows', slug: 'animals', icon: Dog, kind: 'table', dataset: 'animals' },
          { label: 'Animal Identification', slug: 'qr-scanner', icon: ScanLine, kind: 'receipts' },
        ],
      },
      {
        title: 'Appointments & Health',
        items: [
          { label: "Today's Appointments", slug: 'appointments', icon: CalendarClock, kind: 'table', dataset: 'appointments' },
          { label: 'Diagnosis & Treatment', slug: 'treatments', icon: HeartPulse, kind: 'table', dataset: 'treatments' },
          { label: 'Vaccination Records', slug: 'vaccinations', icon: Syringe, kind: 'table', dataset: 'vaccinations' },
          { label: 'Pregnancy & Calving', slug: 'reproduction', icon: PawPrint, kind: 'table', dataset: 'animals' },
          { label: 'Follow-up Reminders', slug: 'follow-up', icon: Bell, kind: 'table', dataset: 'reports' },
        ],
      },
      {
        title: 'Insights',
        items: [
          { label: 'Reports', slug: 'reports', icon: FileBarChart, kind: 'table', dataset: 'reports' },
          { label: 'Settings', slug: 'settings', icon: Settings, kind: 'settings' },
        ],
      },
    ],
  },

  'insurance-officer': {
    id: 'insurance-officer',
    name: 'Insurance Officer',
    shortName: 'Insurance',
    audience: 'Livestock Insurance',
    accent: 'primary',
    icon: BadgeCheck,
    sections: [
      {
        title: 'Overview',
        items: [
          { label: 'Dashboard', slug: 'dashboard', icon: LayoutDashboard, kind: 'dashboard' },
        ],
      },
      {
        title: 'Farmers & Policies',
        items: [
          { label: 'Farmer Directory', slug: 'farmers', icon: Users, kind: 'table', dataset: 'farmers' },
          { label: 'Insured Animals', slug: 'animals', icon: Dog, kind: 'table', dataset: 'animals' },
          { label: 'Policy Directory', slug: 'policies', icon: FileText, kind: 'table', dataset: 'policies' },
          { label: 'Policy Details & Coverage', slug: 'policy-details', icon: BadgeCheck, kind: 'form' },
        ],
      },
      {
        title: 'Applications & Claims',
        items: [
          { label: 'Insurance Applications', slug: 'applications', icon: FilePlus2, kind: 'table', dataset: 'applications' },
          { label: 'Document Verification', slug: 'document-verification', icon: ClipboardCheck, kind: 'table', dataset: 'applications' },
          { label: 'Claim Verification', slug: 'claim-verification', icon: ClipboardCheck, kind: 'table', dataset: 'claims' },
          { label: 'Claim Assessment', slug: 'claim-assessment', icon: ScanLine, kind: 'table', dataset: 'claims' },
          { label: 'Claim Settlement', slug: 'settlement', icon: IndianRupee, kind: 'table', dataset: 'claims' },
          { label: 'Renewals & Expiry Alerts', slug: 'renewal', icon: RefreshCw, kind: 'table', dataset: 'policies' },
        ],
      },
      {
        title: 'Insights',
        items: [
          { label: 'Reports', slug: 'reports', icon: FileBarChart, kind: 'table', dataset: 'reports' },
        ],
      },
    ],
  },
}

export const ROLE_ORDER: RoleId[] = [
  'farmer', 'super-admin', 'society-admin', 'state-admin', 'ai-doctor', 'insurance-officer',
]

export function getRole(id: string): RoleConfig | undefined {
  return ROLE_CONFIG[id as RoleId]
}

export function findNavItem(roleId: string, slug: string) {
  const role = getRole(roleId)
  if (!role) return undefined
  for (const section of role.sections) {
    const item = section.items.find((i) => i.slug === slug)
    if (item) return item
  }
  return undefined
}

export function allSlugs(roleId: string): string[] {
  const role = getRole(roleId)
  if (!role) return []
  return role.sections.flatMap((s) => s.items.map((i) => i.slug))
}
