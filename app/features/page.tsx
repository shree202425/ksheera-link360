'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Dog,
  Droplets,
  FileBarChart,
  HeartPulse,
  Landmark,
  LineChart,
  MessageCircle,
  PackageSearch,
  QrCode,
  ScanLine,
  ShieldCheck,
  ShoppingCart,
  Syringe,
  Ticket,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type Feature = {
  title: string
  category: string
  overview: string
  details: string
  capabilities: string[]
  icon: LucideIcon
}

const categories = [
  {
    title: 'Milk collection & quality',
    intro: 'Reliable records from the collection point to the farmer passbook.',
    features: [
      {
        title: 'Daily Milk Collection',
        category: 'Milk collection & quality',
        overview: 'Digitised shift-wise entries with automated fat, SNF and grade capture.',
        details: 'Society staff record a delivery against the farmer and collection shift. Quality values and the configured rate rule feed a transparent entry that can be reviewed in the collection calendar and passbook.',
        capabilities: ['Morning and evening shift records', 'Milk quality and rate visibility', 'Searchable collection history'],
        icon: Droplets,
      },
      {
        title: 'Milk Quality Records',
        category: 'Milk collection & quality',
        overview: 'Keep quality readings connected to each collection record.',
        details: 'Quality records provide a traceable view of the values used by configured collection and pricing workflows, helping staff explain how each entry was recorded.',
        capabilities: ['Fat and SNF capture', 'Quality history by farmer', 'Clear links to collection records'],
        icon: CheckCircle2,
      },
      {
        title: 'Milk Rate Management',
        category: 'Milk collection & quality',
        overview: 'Manage configured rates used to calculate collection values.',
        details: 'Society workflows use configured demo rate rules to calculate and present collection values. Rates and the resulting records can be reviewed transparently; they are not represented as an official KMF formula.',
        capabilities: ['Configurable demo rate rules', 'Rate visibility with collection data', 'Transparent farmer-facing records'],
        icon: LineChart,
      },
      {
        title: 'Connected Devices',
        category: 'Milk collection & quality',
        overview: 'Organize the devices associated with collection operations.',
        details: 'The device module gives authorized society staff a place to review connected equipment records and support a consistent digital collection workflow.',
        capabilities: ['Device inventory', 'Operational records', 'Collection workflow support'],
        icon: Database,
      },
    ],
  },
  {
    title: 'Payments & digital records',
    intro: 'Make transactions easier to review and explain.',
    features: [
      {
        title: 'QR Digital Receipts',
        category: 'Payments & digital records',
        overview: 'Instant, verifiable receipts for every transaction — no paper, no disputes.',
        details: 'Each receipt provides a digital reference for a recorded transaction. Farmers and society staff can use it to verify the transaction details and keep a consistent record.',
        capabilities: ['QR-linked receipt references', 'Quick transaction lookup', 'Shareable digital records'],
        icon: QrCode,
      },
      {
        title: 'Digital Passbook',
        category: 'Payments & digital records',
        overview: 'A clear history of milk deliveries, credits and deductions.',
        details: 'The passbook brings a farmer’s collection and payment history together in one view, making it easier to understand the activity behind a balance.',
        capabilities: ['Collection and settlement history', 'Itemized transaction context', 'Farmer-friendly record access'],
        icon: BookOpen,
      },
      {
        title: 'Payment Management',
        category: 'Payments & digital records',
        overview: 'Track farmer settlements and related payment records.',
        details: 'Payment records help authorized users review settlement status, payment history and relevant deductions. Payment channels shown depend on the configured workflow.',
        capabilities: ['Settlement tracking', 'Payment history', 'Deduction transparency'],
        icon: Wallet,
      },
    ],
  },
  {
    title: 'Livestock care & insurance',
    intro: 'Connect animal records with the services that support healthy herds.',
    features: [
      {
        title: 'Veterinary Doctor & Livestock',
        category: 'Livestock care & insurance',
        overview: 'Animal registry, artificial insemination tracking and care reminders.',
        details: 'Livestock tools keep animal profiles and care events organized. Care reminders and alerts are informational aids and do not replace a qualified veterinarian’s diagnosis.',
        capabilities: ['Animal profiles and history', 'Reproduction and care tracking', 'Health reminders and guidance'],
        icon: HeartPulse,
      },
      {
        title: 'Vaccination Records',
        category: 'Livestock care & insurance',
        overview: 'Keep vaccination history and upcoming care actions in view.',
        details: 'Vaccination entries make it easier to review an animal’s recorded care history and plan follow-ups with the veterinary team.',
        capabilities: ['Vaccination history', 'Animal-linked care entries', 'Follow-up planning'],
        icon: Syringe,
      },
      {
        title: 'Livestock Insurance',
        category: 'Livestock care & insurance',
        overview: 'Policy issuance, inspection, claims and settlement — fully digital.',
        details: 'The insurance workflow organizes policy and claim information so farmers and authorized officers can follow the recorded status of a case.',
        capabilities: ['Policy records', 'Inspection and claim tracking', 'Status visibility'],
        icon: ShieldCheck,
      },
      {
        title: 'Claims Management',
        category: 'Livestock care & insurance',
        overview: 'Keep insurance claim steps and supporting records organized.',
        details: 'Claims tools help authorized users record claim information, track review steps and provide a clearer status trail to the relevant stakeholders.',
        capabilities: ['Claim intake records', 'Review and inspection stages', 'Case status history'],
        icon: ClipboardCheck,
      },
    ],
  },
  {
    title: 'Farmer services & commerce',
    intro: 'Make useful products, support and public programmes easier to reach.',
    features: [
      {
        title: 'Product Purchase',
        category: 'Farmer services & commerce',
        overview: 'Browse and manage dairy-related product purchase records.',
        details: 'The product module connects farmers to available supplies and keeps purchase details organized alongside their other service records.',
        capabilities: ['Product browsing', 'Purchase records', 'Order visibility'],
        icon: ShoppingCart,
      },
      {
        title: 'Coupons',
        category: 'Farmer services & commerce',
        overview: 'Keep eligible offers and coupon records in one place.',
        details: 'The coupons module presents configured offers and makes related redemption details easier for farmers and support teams to review.',
        capabilities: ['Offer visibility', 'Coupon records', 'Simple redemption context'],
        icon: Ticket,
      },
      {
        title: 'Government Schemes',
        category: 'Farmer services & commerce',
        overview: 'Eligibility discovery and one-tap applications for subsidy programmes.',
        details: 'Scheme information helps farmers discover relevant programme details and organize application steps. Availability and eligibility depend on the scheme and official programme rules.',
        capabilities: ['Scheme information', 'Eligibility guidance', 'Application status context'],
        icon: Landmark,
      },
      {
        title: 'Notifications & News',
        category: 'Farmer services & commerce',
        overview: 'Keep important service updates and announcements accessible.',
        details: 'Notifications and announcements give platform teams a way to share timely information with the appropriate users in their portal.',
        capabilities: ['Service notifications', 'News and announcements', 'Audience-aware updates'],
        icon: Bell,
      },
      {
        title: 'Help Center',
        category: 'Farmer services & commerce',
        overview: 'Find support information for common platform tasks.',
        details: 'The help center brings guidance and support workflows closer to the portal, helping users find next steps when they need assistance.',
        capabilities: ['Self-service guidance', 'Common task help', 'Support access'],
        icon: Building2,
      },
    ],
  },
  {
    title: 'Analytics & administration',
    intro: 'Give service teams and administrators tools for informed oversight.',
    features: [
      {
        title: 'Farmer Help Chatbot',
        category: 'Analytics & administration',
        overview: 'A multilingual chat assistant answering common farmer queries around the clock.',
        details: 'The assistant matches questions against a fixed, rule-based set of topics and answers from saved farmer records where the user is signed in. Responses are informational and should be checked with the appropriate professional for critical decisions.',
        capabilities: ['Conversational question support', 'Voice and text interaction', 'Accessible help in the portal'],
        icon: MessageCircle,
      },
      {
        title: 'District Analytics',
        category: 'Analytics & administration',
        overview: 'Heat maps, revenue trends and society benchmarking for administrators.',
        details: 'Analytics dashboards summarize district, society, collection and service records to help authorized administrators monitor patterns and identify where follow-up may be needed.',
        capabilities: ['District and society comparisons', 'Collection and quality trends', 'Role-based analytics views'],
        icon: LineChart,
      },
      {
        title: 'Society & Farmer Directory',
        category: 'Analytics & administration',
        overview: 'Find the farmer, society and service records needed for daily operations.',
        details: 'Directory modules bring structured farmer and society records together for authorized staff, supporting better coordination across the dairy network.',
        capabilities: ['Farmer and society lookup', 'Organized service records', 'Administrative access controls'],
        icon: Building2,
      },
      {
        title: 'Roles & Permissions',
        category: 'Analytics & administration',
        overview: 'Match portal access to each stakeholder’s responsibilities.',
        details: 'Role-based access separates farmer, society, service and administrator experiences so each user can focus on the tools and records relevant to their role.',
        capabilities: ['Role-specific portal views', 'Permission-aware access', 'Clear stakeholder separation'],
        icon: BadgeCheck,
      },
    ],
  },
  {
    title: 'Upcoming features',
    intro: 'Planned modules and enhancements on the roadmap. These are in development and not available in the platform yet.',
    features: [
      {
        title: 'Appointment Management',
        category: 'On the roadmap',
        overview: 'Planned veterinary scheduling, health check-up requests and appointment tracking.',
        details: 'A planned module for scheduling veterinary care for dairy animals. It is in development and not available yet: no appointments can currently be requested, booked, rescheduled or tracked in the platform.',
        capabilities: [
          'Veterinary appointment scheduling',
          'Animal health check-up requests',
          'Vaccination and follow-up scheduling',
          'Appointment status tracking',
        ],
        icon: CalendarClock,
      },
      {
        title: 'Reports',
        category: 'On the roadmap',
        overview: 'Planned milk collection, payment and farmer performance reports.',
        details: 'A planned reporting module that will turn stored collection, payment and transaction records into summaries. It is in development and not available yet: no reports are currently generated or offered for download.',
        capabilities: [
          'Milk collection reports',
          'Payment and transaction reports',
          'Farmer performance summaries',
          'Downloadable reports',
        ],
        icon: FileBarChart,
      },
      {
        title: 'Blockchain milk traceability',
        category: 'On the roadmap',
        overview: 'Farm-to-consumer provenance with tamper-proof ledgers.',
        details: 'A planned traceability capability intended to provide a stronger provenance trail across the dairy journey. This is a roadmap item, not a currently available feature.',
        capabilities: ['Planned chain-of-custody records', 'Provenance visibility', 'Future enhancement'],
        icon: ScanLine,
      },
      {
        title: 'IoT smart weighing scales',
        category: 'On the roadmap',
        overview: 'Auto-sync collection data from BMC units with zero manual entry.',
        details: 'A planned device integration to reduce manual entry at collection centers. Availability depends on future implementation and compatible equipment.',
        capabilities: ['Planned scale connectivity', 'Reduced manual entry', 'Future enhancement'],
        icon: Database,
      },
      {
        title: 'Milk yield forecasting',
        category: 'On the roadmap',
        overview: 'Planned per-animal milk yield forecasting and early health indicators.',
        details: 'A planned analytics capability for future animal-level production insights. It is not a current forecasting service or veterinary diagnosis.',
        capabilities: ['Planned yield forecasting', 'Potential early indicators', 'Future enhancement'],
        icon: Dog,
      },
      {
        title: 'Carbon credit marketplace',
        category: 'On the roadmap',
        overview: 'Reward sustainable dairy practices with tradable green credits.',
        details: 'A planned marketplace concept to explore incentives for sustainable dairy practices. No credits are currently issued or traded through this roadmap item.',
        capabilities: ['Planned sustainability incentives', 'Potential credit discovery', 'Future enhancement'],
        icon: PackageSearch,
      },
    ],
  },
]

export default function FeaturesPage() {
  const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null)

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Link href="/#features" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to home
        </Link>

        <header className="mt-10 max-w-3xl">
          <Badge variant="outline" className="mb-4">KsheeraLink 360 platform</Badge>
          <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">Features for every part of the dairy journey</h1>
          <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Explore the tools that connect Karnataka&apos;s farmers, societies, veterinary care and administrators—from everyday milk records to planned platform enhancements.
          </p>
        </header>

        <div className="mt-12 flex flex-col gap-12">
          {categories.map((category) => (
            <section key={category.title} aria-labelledby={`category-${category.title}`}>
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 id={`category-${category.title}`} className="text-xl font-semibold tracking-tight">{category.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{category.intro}</p>
                </div>
                <span className="text-sm text-muted-foreground">{category.features.length} features</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {category.features.map((feature) => (
                  <button
                    key={feature.title}
                    type="button"
                    onClick={() => setSelectedFeature(feature)}
                    className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={`Learn more about ${feature.title}`}
                  >
                    <span className="flex w-full items-start justify-between gap-4">
                      <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <feature.icon className="size-5" aria-hidden="true" />
                      </span>
                      {feature.category === 'On the roadmap'
                        ? <Badge variant="secondary">Coming Soon</Badge>
                        : <ArrowUpRight className="mt-1 size-4 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />}
                    </span>
                    <span className="mt-4 text-base font-semibold text-foreground">{feature.title}</span>
                    <span className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{feature.overview}</span>
                    <span className="mt-auto pt-4 text-xs font-semibold text-primary">Explore feature</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <Dialog open={selectedFeature !== null} onOpenChange={(open) => !open && setSelectedFeature(null)}>
        <DialogContent className="max-h-[min(88dvh,760px)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto p-0 sm:max-w-2xl">
          {selectedFeature && (
            <div className="p-6 sm:p-8">
              <DialogHeader className="gap-4 pr-8">
                <div className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                  <selectedFeature.icon className="size-6" aria-hidden="true" />
                </div>
                <Badge variant="outline" className="w-fit">{selectedFeature.category}</Badge>
                <DialogTitle className="text-2xl font-semibold tracking-tight">{selectedFeature.title}</DialogTitle>
                <DialogDescription className="text-base leading-relaxed">{selectedFeature.overview}</DialogDescription>
              </DialogHeader>
              <div className="mt-6 border-t border-border pt-5">
                <h3 className="font-semibold">How it works</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{selectedFeature.details}</p>
              </div>
              <div className="mt-6">
                <h3 className="font-semibold">
                  {selectedFeature.category === 'On the roadmap' ? 'Planned capabilities' : 'Capabilities & benefits'}
                </h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {selectedFeature.capabilities.map((capability) => (
                    <li key={capability} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{capability}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  )
}
