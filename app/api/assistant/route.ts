import { NextResponse } from 'next/server'
import { getFarmerWorkspace } from '@/lib/db/farmer-workspace'

export const runtime = 'nodejs'

type Language = 'en' | 'kn'
type ChatMessage = { role: 'user' | 'assistant'; content: string }
type RequestBody = { messages?: ChatMessage[]; language?: Language; role?: string; demo?: boolean }
type Workspace = Awaited<ReturnType<typeof getFarmerWorkspace>>
type Bilingual = Record<Language, string>

const money = (value: unknown) => `₹${Number(value ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const litres = (value: unknown) => `${Number(value ?? 0).toFixed(2)} L`

type Topic = { keywords: RegExp; answer: (workspace: Workspace | null) => Bilingual }

const needsData: Bilingual = {
  en: 'Your farmer records could not be loaded right now. Please open the Farmer Portal dashboard and try again.',
  kn: 'ನಿಮ್ಮ ರೈತ ದಾಖಲೆಗಳನ್ನು ಈಗ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ರೈತ ಪೋರ್ಟಲ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆದು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
}

const topics: Topic[] = [
  {
    keywords: /^(hi|hello|hey|namaste|namaskara)\b|ನಮಸ್ಕಾರ|ಹಲೋ/,
    answer: (w) => ({
      en: `Hello${w ? ` ${w.profile.full_name}` : ''}. I can answer questions about milk collection, payments, passbook, livestock, appointments, products, coupons, and how to use KsheeraLink 360.`,
      kn: `ನಮಸ್ಕಾರ${w ? ` ${w.profile.full_name}` : ''}. ಹಾಲು ಸಂಗ್ರಹ, ಪಾವತಿ, ಪಾಸ್‌ಬುಕ್, ಜಾನುವಾರು, ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್, ಉತ್ಪನ್ನಗಳು, ಕೂಪನ್‌ಗಳು ಮತ್ತು KsheeraLink 360 ಬಳಕೆಯ ಬಗ್ಗೆ ನಾನು ಉತ್ತರಿಸಬಲ್ಲೆ.`,
    }),
  },
  {
    keywords: /today|ಇಂದು/,
    answer: (w) => w ? {
      en: `Today (${w.dashboard.today}) you supplied ${litres(w.dashboard.today_quantity)} worth ${money(w.dashboard.today_amount)}: morning ${litres(w.dashboard.morning_quantity)}, evening ${litres(w.dashboard.evening_quantity)}.`,
      kn: `ಇಂದು (${w.dashboard.today}) ನೀವು ${litres(w.dashboard.today_quantity)} ಹಾಲು ನೀಡಿದ್ದೀರಿ, ಮೌಲ್ಯ ${money(w.dashboard.today_amount)}: ಬೆಳಿಗ್ಗೆ ${litres(w.dashboard.morning_quantity)}, ಸಂಜೆ ${litres(w.dashboard.evening_quantity)}.`,
    } : needsData,
  },
  {
    keywords: /pending|paid|payment|payout|earn|income|money|ಪಾವತಿ|ಬಾಕಿ|ಆದಾಯ|ಗಳಿಕೆ|ಹಣ/,
    answer: (w) => w ? {
      en: `This month you earned ${money(w.dashboard.current_month_earnings)}. Total earnings are ${money(w.dashboard.total_earnings)}, of which ${money(w.dashboard.paid_amount)} is paid and ${money(w.dashboard.pending_amount)} is pending. See Payment Management for each payment period.`,
      kn: `ಈ ತಿಂಗಳು ನಿಮ್ಮ ಗಳಿಕೆ ${money(w.dashboard.current_month_earnings)}. ಒಟ್ಟು ಗಳಿಕೆ ${money(w.dashboard.total_earnings)}, ಇದರಲ್ಲಿ ${money(w.dashboard.paid_amount)} ಪಾವತಿಯಾಗಿದೆ ಮತ್ತು ${money(w.dashboard.pending_amount)} ಬಾಕಿ ಇದೆ. ಪ್ರತಿ ಅವಧಿಯ ವಿವರಗಳಿಗೆ ಪಾವತಿ ನಿರ್ವಹಣೆ ನೋಡಿ.`,
    } : needsData,
  },
  {
    keywords: /fat|snf|clr|quality|ಕೊಬ್ಬು|ಗುಣಮಟ್ಟ/,
    answer: (w) => w ? {
      en: `Your average fat is ${w.reports.average_fat}% and average SNF is ${w.reports.average_snf}% across ${w.reports.total_sessions} collections. Higher fat and SNF usually give a better rate per litre.`,
      kn: `${w.reports.total_sessions} ಸಂಗ್ರಹಗಳಲ್ಲಿ ನಿಮ್ಮ ಸರಾಸರಿ ಕೊಬ್ಬು ${w.reports.average_fat}% ಮತ್ತು ಸರಾಸರಿ SNF ${w.reports.average_snf}%. ಹೆಚ್ಚಿನ ಕೊಬ್ಬು ಮತ್ತು SNF ಸಾಮಾನ್ಯವಾಗಿ ಪ್ರತಿ ಲೀಟರ್‌ಗೆ ಉತ್ತಮ ದರ ನೀಡುತ್ತದೆ.`,
    } : needsData,
  },
  {
    keywords: /milk|collection|litre|liter|quantity|ಹಾಲು|ಸಂಗ್ರಹ|ಲೀಟರ್/,
    answer: (w) => w ? {
      en: `This month you supplied ${litres(w.dashboard.current_month_quantity)}. Overall you have ${w.reports.total_sessions} collections totalling ${litres(w.reports.total_quantity)} (cow ${litres(w.reports.by_milk_type.cow)}, buffalo ${litres(w.reports.by_milk_type.buffalo)}). Open Daily Milk Collection to filter by date and shift.`,
      kn: `ಈ ತಿಂಗಳು ನೀವು ${litres(w.dashboard.current_month_quantity)} ಹಾಲು ನೀಡಿದ್ದೀರಿ. ಒಟ್ಟು ${w.reports.total_sessions} ಸಂಗ್ರಹಗಳು, ${litres(w.reports.total_quantity)} (ಹಸು ${litres(w.reports.by_milk_type.cow)}, ಎಮ್ಮೆ ${litres(w.reports.by_milk_type.buffalo)}). ದಿನಾಂಕ ಮತ್ತು ಪಾಳಿ ಪ್ರಕಾರ ನೋಡಲು ದೈನಂದಿನ ಹಾಲು ಸಂಗ್ರಹ ತೆರೆಯಿರಿ.`,
    } : needsData,
  },
  {
    keywords: /passbook|balance|statement|ಪಾಸ್‌ಬುಕ್|ಪಾಸ್ ಬುಕ್|ಶಿಲ್ಕು/,
    answer: (w) => w ? {
      en: `Your digital passbook closing balance is ${money(w.passbook.closing_balance)} with ${w.passbook.entries.length} entries. Open Digital Passbook to see every credit and debit.`,
      kn: `ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಪಾಸ್‌ಬುಕ್ ಅಂತಿಮ ಶಿಲ್ಕು ${money(w.passbook.closing_balance)}, ಒಟ್ಟು ${w.passbook.entries.length} ನಮೂದುಗಳು. ಎಲ್ಲಾ ಜಮಾ ಮತ್ತು ಖರ್ಚು ನೋಡಲು ಡಿಜಿಟಲ್ ಪಾಸ್‌ಬುಕ್ ತೆರೆಯಿರಿ.`,
    } : needsData,
  },
  {
    keywords: /appointment|vet|doctor|book|ಅಪಾಯಿಂಟ್|ವೈದ್ಯ|ಪಶುವೈದ್ಯ/,
    answer: (w) => {
      const open = w?.appointments.filter((item) => !['cancelled', 'completed'].includes(String(item.status))).length ?? 0
      return {
        en: `You have ${open} active appointment request${open === 1 ? '' : 's'}. To book, open My Appointments, choose the animal, type, date and time, and describe the issue. You can cancel or reschedule an active request there.`,
        kn: `ನಿಮ್ಮ ${open} ಸಕ್ರಿಯ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ವಿನಂತಿಗಳಿವೆ. ಬುಕ್ ಮಾಡಲು ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ತೆರೆಯಿರಿ, ಜಾನುವಾರು, ವಿಧ, ದಿನಾಂಕ ಮತ್ತು ಸಮಯ ಆಯ್ಕೆ ಮಾಡಿ ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ. ಅಲ್ಲಿಯೇ ರದ್ದು ಅಥವಾ ಮರುನಿಗದಿ ಮಾಡಬಹುದು.`,
      }
    },
  },
  {
    keywords: /animal|cow|buffalo|livestock|cattle|ಹಸು|ಎಮ್ಮೆ|ಜಾನುವಾರು|ದನ/,
    answer: (w) => w ? {
      en: `You have ${w.livestock.length} registered animals: ${w.livestock.map((animal) => `${animal.name} (${animal.tag_number}, ${animal.breed} ${animal.species})`).join('; ')}.`,
      kn: `ನಿಮ್ಮಲ್ಲಿ ${w.livestock.length} ನೋಂದಾಯಿತ ಜಾನುವಾರುಗಳಿವೆ: ${w.livestock.map((animal) => `${animal.name} (${animal.tag_number}, ${animal.breed})`).join('; ')}.`,
    } : needsData,
  },
  {
    keywords: /coupon|discount|offer|ಕೂಪನ್|ರಿಯಾಯಿತಿ/,
    answer: (w) => w ? {
      en: `Available coupons: ${w.coupons.map((coupon) => `${coupon.code} - ${coupon.description}`).join('; ') || 'none right now'}. Apply a coupon code at checkout in Product Purchase.`,
      kn: `ಲಭ್ಯವಿರುವ ಕೂಪನ್‌ಗಳು: ${w.coupons.map((coupon) => `${coupon.code} - ${coupon.description}`).join('; ') || 'ಈಗ ಯಾವುದೂ ಇಲ್ಲ'}. ಉತ್ಪನ್ನ ಖರೀದಿಯಲ್ಲಿ ಚೆಕ್‌ಔಟ್ ವೇಳೆ ಕೂಪನ್ ಕೋಡ್ ಬಳಸಿ.`,
    } : needsData,
  },
  {
    keywords: /product|feed|buy|purchase|order|shop|ಉತ್ಪನ್ನ|ಆಹಾರ|ಖರೀದಿ|ಆರ್ಡರ್/,
    answer: (w) => w ? {
      en: `Product Purchase lists ${w.products.length} items such as ${w.products.slice(0, 3).map((product) => product.name).join(', ')}. You have ${w.orders.length} past order${w.orders.length === 1 ? '' : 's'}. Payments in this demo are simulated; no real money is charged.`,
      kn: `ಉತ್ಪನ್ನ ಖರೀದಿಯಲ್ಲಿ ${w.products.length} ವಸ್ತುಗಳಿವೆ, ಉದಾ: ${w.products.slice(0, 3).map((product) => product.name).join(', ')}. ನಿಮ್ಮ ಹಿಂದಿನ ಆರ್ಡರ್‌ಗಳು: ${w.orders.length}. ಈ ಡೆಮೊದಲ್ಲಿ ಪಾವತಿಗಳು ಅನುಕರಣೆ ಮಾತ್ರ; ನಿಜವಾದ ಹಣ ಕಡಿತವಾಗುವುದಿಲ್ಲ.`,
    } : needsData,
  },
  {
    keywords: /receipt|qr|ರಸೀದಿ/,
    answer: () => ({
      en: 'Every milk collection has a QR digital receipt. Open QR Digital Receipts to view or print the receipt for any collection.',
      kn: 'ಪ್ರತಿ ಹಾಲು ಸಂಗ್ರಹಕ್ಕೂ QR ಡಿಜಿಟಲ್ ರಸೀದಿ ಇದೆ. ಯಾವುದೇ ಸಂಗ್ರಹದ ರಸೀದಿ ನೋಡಲು ಅಥವಾ ಮುದ್ರಿಸಲು QR ಡಿಜಿಟಲ್ ರಸೀದಿಗಳು ತೆರೆಯಿರಿ.',
    }),
  },
  {
    keywords: /scheme|government|subsidy|ಯೋಜನೆ|ಸರ್ಕಾರ|ಸಹಾಯಧನ/,
    answer: () => ({
      en: 'Government scheme information is not available in this demonstration yet. The Government Schemes module is planned and coming soon.',
      kn: 'ಈ ಪ್ರಾತ್ಯಕ್ಷಿಕೆಯಲ್ಲಿ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಮಾಹಿತಿ ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ. ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ವಿಭಾಗ ಶೀಘ್ರದಲ್ಲೇ ಬರಲಿದೆ.',
    }),
  },
  {
    keywords: /language|kannada|english|theme|dark|light|setting|ಭಾಷೆ|ಕನ್ನಡ|ಸೆಟ್ಟಿಂಗ್/,
    answer: () => ({
      en: 'Use the language selector in the top bar to switch between English and Kannada, and the moon/sun button for dark or light theme. Your choices are remembered on this device and saved in Settings.',
      kn: 'ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡ ನಡುವೆ ಬದಲಾಯಿಸಲು ಮೇಲಿನ ಪಟ್ಟಿಯಲ್ಲಿನ ಭಾಷಾ ಆಯ್ಕೆ ಬಳಸಿ, ಡಾರ್ಕ್ ಅಥವಾ ಲೈಟ್ ಥೀಮ್‌ಗೆ ಚಂದ್ರ/ಸೂರ್ಯ ಬಟನ್ ಬಳಸಿ. ನಿಮ್ಮ ಆಯ್ಕೆಗಳು ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಉಳಿಯುತ್ತವೆ.',
    }),
  },
  {
    keywords: /help|support|complaint|problem|issue|ಸಹಾಯ|ದೂರು|ಸಮಸ್ಯೆ/,
    answer: () => ({
      en: 'Open Help & Support to raise a ticket. Choose a category, add a subject and description, and you will get a reference number to track it.',
      kn: 'ಟಿಕೆಟ್ ಸಲ್ಲಿಸಲು ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ ತೆರೆಯಿರಿ. ವರ್ಗ, ವಿಷಯ ಮತ್ತು ವಿವರಣೆ ನೀಡಿ; ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ ಸಿಗುತ್ತದೆ.',
    }),
  },
  {
    keywords: /ksheeralink|about|what is|portal|feature|ಬಗ್ಗೆ|ವೈಶಿಷ್ಟ್ಯ/,
    answer: () => ({
      en: 'KsheeraLink 360 is a dairy management platform. The Farmer Portal covers milk collection, digital passbook, payments, QR receipts, reports, product purchase, coupons, appointments, news and support. Admin portals serve Super Admin, District Admin, Dairy Society Admin, Veterinary Doctor and Insurance Officer roles.',
      kn: 'KsheeraLink 360 ಒಂದು ಹೈನುಗಾರಿಕೆ ನಿರ್ವಹಣಾ ವೇದಿಕೆ. ರೈತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಹಾಲು ಸಂಗ್ರಹ, ಡಿಜಿಟಲ್ ಪಾಸ್‌ಬುಕ್, ಪಾವತಿಗಳು, QR ರಸೀದಿಗಳು, ವರದಿಗಳು, ಉತ್ಪನ್ನ ಖರೀದಿ, ಕೂಪನ್‌ಗಳು, ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು, ಸುದ್ದಿ ಮತ್ತು ಬೆಂಬಲ ಇದೆ. ಸೂಪರ್ ಅಡ್ಮಿನ್, ಜಿಲ್ಲಾ ಅಡ್ಮಿನ್, ಡೈರಿ ಸೊಸೈಟಿ ಅಡ್ಮಿನ್, ಪಶುವೈದ್ಯ ಮತ್ತು ವಿಮಾ ಅಧಿಕಾರಿಗಳಿಗೆ ಪ್ರತ್ಯೇಕ ಪೋರ್ಟಲ್‌ಗಳಿವೆ.',
    }),
  },
]

const fallback: Bilingual = {
  en: 'I did not find an answer for that. You can ask about today\'s milk, monthly earnings, pending payments, fat and SNF, passbook balance, livestock, appointments, products, coupons, receipts, or settings.',
  kn: 'ಅದಕ್ಕೆ ಉತ್ತರ ಸಿಗಲಿಲ್ಲ. ಇಂದಿನ ಹಾಲು, ತಿಂಗಳ ಗಳಿಕೆ, ಬಾಕಿ ಪಾವತಿ, ಕೊಬ್ಬು ಮತ್ತು SNF, ಪಾಸ್‌ಬುಕ್ ಶಿಲ್ಕು, ಜಾನುವಾರು, ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್, ಉತ್ಪನ್ನಗಳು, ಕೂಪನ್‌ಗಳು, ರಸೀದಿಗಳು ಅಥವಾ ಸೆಟ್ಟಿಂಗ್ಸ್ ಬಗ್ಗೆ ಕೇಳಬಹುದು.',
}

export async function POST(request: Request) {
  let body: RequestBody
  try {
    body = await request.json() as RequestBody
  } catch {
    return NextResponse.json({ error: 'Invalid conversation.' }, { status: 400 })
  }
  const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : []
  const question = messages.at(-1)
  if (!question || question.role !== 'user' || typeof question.content !== 'string' || !question.content.trim() || question.content.length > 4000) {
    return NextResponse.json({ error: 'Invalid conversation.' }, { status: 400 })
  }
  const language: Language = body.language === 'kn' ? 'kn' : 'en'
  const text = question.content.toLowerCase()
  const topic = topics.find((candidate) => candidate.keywords.test(text))
  if (!topic) return NextResponse.json({ message: fallback[language], source: 'application-knowledge' })

  let workspace: Workspace | null = null
  if (body.role === 'farmer') {
    try {
      workspace = await getFarmerWorkspace()
    } catch (error) {
      console.error('[assistant] farmer workspace read failed', error instanceof Error ? error.message : 'unknown error')
    }
  }
  return NextResponse.json({ message: topic.answer(workspace)[language], source: workspace ? 'farmer-workspace' : 'application-knowledge' })
}
