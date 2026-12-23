'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight, Droplets, Wallet, ShieldCheck, Landmark, MessageCircle, QrCode, LineChart,
  LayoutGrid, Users, Leaf, Clock, Newspaper,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

/* --------------------------- About + Benefits --------------------------- */

const benefits = [
  { icon: Clock, title: 'Real-time transparency', desc: 'Every litre, test and payment is recorded instantly and visible end-to-end.' },
  { icon: Wallet, title: 'Faster, fairer payments', desc: 'Automated fat/SNF-based pricing settles farmer dues within the cycle.' },
  { icon: Leaf, title: 'Healthier livestock', desc: 'Digital animal records and care reminders in one place.' },
  { icon: ShieldCheck, title: 'Government-grade trust', desc: 'Role-based access, audit trails and encrypted data across every district.' },
]

export function AboutSection() {
  return (
    <section id="about" className="border-t border-border/60 bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="outline" className="mb-4">About the platform</Badge>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            A single source of truth for the dairy value chain
          </h2>
          <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
            From village collection centers to the state federation treasury, KsheeraLink 360
            connects every stakeholder through one interoperable digital backbone — replacing
            paper registers, delayed payments and fragmented records.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b) => (
            <Card key={b.title} className="border-border/70">
              <CardHeader>
                <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <b.icon className="size-5" />
                </div>
                <CardTitle className="mt-3 text-base">{b.title}</CardTitle>
                <CardDescription className="leading-relaxed">{b.desc}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ Features ------------------------------ */

const features = [
  { icon: Droplets, title: 'Daily Milk Collection', desc: 'Digitised shift-wise entries with automated fat, SNF and grade capture.' },
  { icon: QrCode, title: 'QR Digital Receipts', desc: 'Instant, verifiable receipts for every transaction — no paper, no disputes.' },
  { icon: Wallet, title: 'Passbook & Payments', desc: 'Live digital passbook with NEFT/UPI settlements and deduction transparency.' },
  { icon: ShieldCheck, title: 'Livestock Insurance', desc: 'Policy issuance, inspection, claims and settlement — fully digital.' },
  { icon: Landmark, title: 'Government Schemes', desc: 'Eligibility discovery and one-tap applications for subsidy programmes.' },
  { icon: MessageCircle, title: 'Farmer Help Chatbot', desc: 'Rule-based chat support answering common farmer questions in English and Kannada.' },
  { icon: LineChart, title: 'District Analytics', desc: 'Heat maps, revenue trends and society benchmarking for administrators.' },
]

export function FeaturesSection() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="outline" className="mb-4">Platform features</Badge>
        <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Everything the dairy ecosystem needs, in one console
        </h2>
        <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
          Purpose-built modules for farmers, societies, veterinary officers, insurers and
          government administrators — each with role-based access.
        </p>
      </div>

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <div
            key={f.title}
            className="group rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-md"
          >
            <div className="grid size-11 place-items-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <f.icon className="size-5" />
            </div>
            <h3 className="mt-4 font-semibold">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
          </div>
        ))}
        <Link
          href="/features"
          className="group block h-full rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <div className="grid size-11 place-items-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <LayoutGrid className="size-5" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-semibold">See More Features</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">Explore all platform features and modules in detail.</p>
          <span className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
            See More Features
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </section>
  )
}

/* ------------------------------- Stats ------------------------------- */

const stats = [
  { value: 'Demo', label: 'Farmer records', icon: Users },
  { value: 'Demo', label: 'Society records', icon: Landmark },
  { value: '24/7', label: 'Digital access', icon: Clock },
  { value: '2', label: 'Interface languages', icon: Newspaper },
]

export function StatsSection() {
  return (
    <section id="stats" className="border-y border-border/60 bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col items-center text-center">
            <s.icon className="size-7 opacity-80" />
            <span className="mt-3 text-4xl font-bold tracking-tight">{s.value}</span>
            <span className="mt-1 text-sm text-primary-foreground/70">{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* --------------------------- Success Stories --------------------------- */

const stories = [
  { firstName: 'Lakshmi', lastName: 'Gowda', village: 'Mandya', quote: 'My payment history is clear, and the daily collection record helps me plan feed and household expenses with confidence.' },
  { firstName: 'Ramesh', lastName: 'Kumar', village: 'Tumakuru', quote: 'The guided entry flow reduces mistakes during the morning rush and makes corrections easier to trace.' },
  { firstName: 'Meena', lastName: 'Devi', village: 'Hassan', quote: 'I can check quality readings from my phone and understand what affects the rate I receive each day.' },
  { firstName: 'Anitha', lastName: 'Shetty', village: 'Udupi', quote: 'Reminders for vaccination and animal care are easy to understand, even when I am working away from the office.' },
  { firstName: 'Basavaraj', lastName: 'Patil', village: 'Belagavi', quote: 'Member questions are easier to answer because the collection and settlement trail is organized in one place.' },
  { firstName: 'Suresh', lastName: 'Rao', village: 'Mysuru', quote: 'Having animal history and visit notes together helps me prepare for every farm visit and follow up on treatment.' },
  { firstName: 'Kavya', lastName: 'Rao', village: 'Kolar', quote: 'Structured case notes help our team share context quickly and spend more time on better animal care.' },
  { firstName: 'Nandini', lastName: 'Milk Union', village: 'Bengaluru Rural', quote: 'Dashboards give our team a practical picture of collection, quality, and pending follow-ups across societies.' },
  { firstName: 'Shivamogga', lastName: 'MPCS', village: 'Shivamogga', quote: 'KsheeraLink 360 gives our society a steady digital foundation without losing the local relationships that matter.' },
  { firstName: 'Hosahalli', lastName: 'MPCS', village: 'Hosahalli', quote: 'The digital collection workflow has made shift handovers simpler and gives our members one reliable view of their records.' },
]

export function StoriesSection() {
  const [active, setActive] = useState(0)
  const previous = () => setActive((current) => (current - 1 + stories.length) % stories.length)
  const next = () => setActive((current) => (current + 1) % stories.length)

  return (
    <section id="stories" className="border-t border-border/60 bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="outline" className="mb-4">Testimonials</Badge>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Trusted across the dairy grid</h2>
        </div>
        <div className="relative mx-auto mt-12 max-w-6xl overflow-hidden px-10 sm:px-14">
          <div className="flex items-stretch gap-4 transition-transform duration-500 ease-out" style={{ transform: `translateX(calc(-${active} * (100% + 1rem)))` }}>
            {stories.map((story) => (
              <Card key={`${story.firstName}-${story.lastName}`} className="min-w-full shrink-0 border-border/70 bg-background shadow-sm">
                <CardContent className="flex min-h-56 flex-col justify-center py-8 text-center">
                  <p className="text-2xl tracking-[0.18em] text-foreground" aria-label="5 out of 5 stars">★★★★★</p>
                  <p className="mx-auto mt-5 max-w-sm text-pretty leading-relaxed text-foreground">&ldquo;{story.quote}&rdquo;</p>
                  <p className="mt-6 text-lg font-bold">{story.firstName} {story.lastName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{story.village}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <button type="button" onClick={previous} aria-label="Previous testimonial" className="absolute left-0 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-foreground shadow-sm transition-colors hover:bg-secondary">‹</button>
          <button type="button" onClick={next} aria-label="Next testimonial" className="absolute right-0 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-foreground shadow-sm transition-colors hover:bg-secondary">›</button>
        </div>
        <div className="mt-5 flex justify-center gap-2" aria-label="Testimonial navigation">{stories.map((story, index) => <button key={`${story.firstName}-${story.lastName}`} type="button" onClick={() => setActive(index)} aria-label={`Show testimonial ${index + 1}`} aria-current={active === index} className={`size-2 rounded-full transition-colors ${active === index ? 'bg-primary' : 'bg-border'}`} />)}</div>
        <p className="mt-3 text-center text-xs text-muted-foreground">{active + 1} of {stories.length}</p>
      </div>
    </section>
  )
}

/* -------------------------------- News -------------------------------- */

const news = [
  { date: '28 Jul 2026', tag: 'Policy', title: 'KMF rolls out ₹5/litre incentive across 12 districts' },
  { date: '21 Jul 2026', tag: 'Technology', title: 'KsheeraLink 360 crosses 1.2 million registered farmers' },
  { date: '14 Jul 2026', tag: 'Livestock', title: 'Veterinary health camps reduce mastitis cases by 34%' },
  { date: '02 Jul 2026', tag: 'Finance', title: 'Instant UPI settlement now live for all cooperative societies' },
]

export function ContactSection() {
  return (
    <section id="contact" className="border-t border-border/60 bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <Badge variant="outline" className="mb-4">Contact</Badge>
        <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Let&apos;s connect</h2>
        <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground">
          Reach out to learn more about KsheeraLink 360 and its digital dairy ecosystem.
        </p>
      </div>
    </section>
  )
}

export function NewsSection() {
  return (
    <section id="news" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="outline" className="mb-4">
            <Newspaper className="size-3.5" /> Newsroom
          </Badge>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            Latest from KsheeraLink
          </h2>
        </div>
      </div>
      <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card">
        {news.map((n) => (
          <a
            key={n.title}
            href="#news"
            className="flex flex-col gap-2 p-5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-4">
              <Badge variant="secondary">{n.tag}</Badge>
              <span className="font-medium">{n.title}</span>
            </div>
            <span className="text-sm text-muted-foreground">{n.date}</span>
          </a>
        ))}
      </div>
    </section>
  )
}
