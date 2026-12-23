'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export const LANGUAGES = [
  { code: 'en', label: 'English', speech: 'en-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ — Kannada', speech: 'kn-IN' },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']
export const translations: Record<LanguageCode, Record<string, string>> = {
  en: {
    assistant: 'KsheeraLink Help Chatbot', assistantUnavailable: 'The help chatbot is temporarily unavailable. Please try again.', howCanHelp: 'How can I help you today?', send: 'Send', typeMessage: 'Type your message…', clear: 'Clear conversation', listening: 'Listening…', unavailable: 'Voice input is unavailable in this browser.', speak: 'Read aloud', platform: 'Platform', features: 'Features', impact: 'Impact', stories: 'Stories', news: 'News', contact: 'Contact', farmerLogin: 'Farmer Login', superAdmin: 'Super Admin', dashboard: 'Dashboard', reports: 'Reports & Analytics', farmerDirectory: 'Farmer Directory', farmerRegistration: 'Farmer Registration', staffManagement: 'Dairy Staff Management', milkCollection: 'Daily Milk Collection', milkQuality: 'Milk Quality Records', digitalReceipts: 'Digital Receipts', payments: 'Payment Management', notifications: 'Notifications', settings: 'Settings', signOut: 'Sign out', search: 'Search anything...', language: 'Language', allDistricts: 'Karnataka / All districts', expandSidebar: 'Expand sidebar', collapseSidebar: 'Collapse sidebar', openNavigation: 'Open navigation', closeNavigation: 'Close navigation', back: 'Back', save: 'Save changes', cancel: 'Cancel', loading: 'Loading…', noRecords: 'No records found', previous: 'Previous', next: 'Next', export: 'Export', addRecord: 'Add record', retry: 'Retry', farmer: 'Farmer', societyAdmin: 'Dairy Society Admin', stateAdmin: 'State Admin', veterinaryDoctor: 'Veterinary Doctor', insuranceOfficer: 'Insurance Officer', demoAccess: 'Enter demo access', continuePortal: 'Open portal' },
  kn: {
    assistant: 'KsheeraLink ಸಹಾಯ ಚಾಟ್‌ಬಾಟ್', assistantUnavailable: 'ಸಹಾಯ ಚಾಟ್‌ಬಾಟ್ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', howCanHelp: 'ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?', send: 'ಕಳುಹಿಸಿ', typeMessage: 'ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಟೈಪ್ ಮಾಡಿ…', clear: 'ಸಂಭಾಷಣೆಯನ್ನು ತೆರವುಗೊಳಿಸಿ', listening: 'ಕೇಳಲಾಗುತ್ತಿದೆ…', unavailable: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ.', speak: 'ಓದಿ ಕೇಳಿಸಿ', platform: 'ವೇದಿಕೆ', features: 'ವೈಶಿಷ್ಟ್ಯಗಳು', impact: 'ಪರಿಣಾಮ', stories: 'ಕಥೆಗಳು', news: 'ಸುದ್ದಿ', contact: 'ಸಂಪರ್ಕಿಸಿ', farmerLogin: 'ರೈತ ಲಾಗಿನ್', superAdmin: 'ಸೂಪರ್ ನಿರ್ವಾಹಕ', dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', reports: 'ವರದಿಗಳು ಮತ್ತು ವಿಶ್ಲೇಷಣೆ', farmerDirectory: 'ರೈತರ ಪಟ್ಟಿ', farmerRegistration: 'ರೈತ ನೋಂದಣಿ', staffManagement: 'ಡೇರಿ ಸಿಬ್ಬಂದಿ ನಿರ್ವಹಣೆ', milkCollection: 'ದೈನಂದಿನ ಹಾಲು ಸಂಗ್ರಹಣೆ', milkQuality: 'ಹಾಲಿನ ಗುಣಮಟ್ಟದ ದಾಖಲೆಗಳು', digitalReceipts: 'ಡಿಜಿಟಲ್ ರಸೀದಿಗಳು', payments: 'ಪಾವತಿ ನಿರ್ವಹಣೆ', notifications: 'ಅಧಿಸೂಚನೆಗಳು', settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', signOut: 'ಸೈನ್ ಔಟ್', search: 'ಏನನ್ನಾದರೂ ಹುಡುಕಿ...', language: 'ಭಾಷೆ', allDistricts: 'ಕರ್ನಾಟಕ / ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು', expandSidebar: 'ಸೈಡ್‌ಬಾರ್ ವಿಸ್ತರಿಸಿ', collapseSidebar: 'ಸೈಡ್‌ಬಾರ್ ಸಂಕುಚಿಸಿ', openNavigation: 'ನ್ಯಾವಿಗೇಶನ್ ತೆರೆಯಿರಿ', closeNavigation: 'ನ್ಯಾವಿಗೇಶನ್ ಮುಚ್ಚಿರಿ', back: 'ಹಿಂದಕ್ಕೆ', save: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ', cancel: 'ರದ್ದುಮಾಡಿ', loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…', noRecords: 'ಯಾವುದೇ ದಾಖಲೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ', previous: 'ಹಿಂದಿನ', next: 'ಮುಂದಿನ', export: 'ರಫ್ತು', addRecord: 'ದಾಖಲೆ ಸೇರಿಸಿ', retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', farmer: 'ರೈತ', societyAdmin: 'ಡೇರಿ ಸೊಸೈಟಿ ನಿರ್ವಾಹಕ', stateAdmin: 'ರಾಜ್ಯ ನಿರ್ವಾಹಕ', veterinaryDoctor: 'ಪಶುವೈದ್ಯರು', insuranceOfficer: 'ವಿಮೆ ಅಧಿಕಾರಿ', demoAccess: 'ಡೆಮೊ ಪ್ರವೇಶ', continuePortal: 'ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ' },
}

const wordTranslations: Record<string, string> = {
  System: 'ಸಿಸ್ಟಮ್', Dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', Reports: 'ವರದಿಗಳು', Analytics: 'ವಿಶ್ಲೇಷಣೆ', States: 'ರಾಜ್ಯಗಳು', Districts: 'ಜಿಲ್ಲೆಗಳು', Taluks: 'ತಾಲೂಕುಗಳು', Villages: 'ಗ್ರಾಮಗಳು', 'Dairy': 'ಡೇರಿ', Societies: 'ಸಂಘಗಳು', 'Collection': 'ಸಂಗ್ರಹಣೆ', Centers: 'ಕೇಂದ್ರಗಳು', Farmers: 'ರೈತರು', 'Milk': 'ಹಾಲು', Quality: 'ಗುಣಮಟ್ಟ', Digital: 'ಡಿಜಿಟಲ್', Receipts: 'ರಸೀದಿಗಳು', Payments: 'ಪಾವತಿಗಳು', Products: 'ಉತ್ಪನ್ನಗಳು', Inventory: 'ದಾಸ್ತಾನು', Veterinary: 'ಪಶುವೈದ್ಯಕೀಯ', Management: 'ನಿರ್ವಹಣೆ', Insurance: 'ವಿಮೆ', Policies: 'ಪಾಲಿಸಿಗಳು', Claims: 'ಕ್ಲೇಮ್‌ಗಳು', Government: 'ಸರ್ಕಾರಿ', Schemes: 'ಯೋಜನೆಗಳು', Users: 'ಬಳಕೆದಾರರು', Roles: 'ಪಾತ್ರಗಳು', Permissions: 'ಅನುಮತಿಗಳು', Notification: 'ಅಧಿಸೂಚನೆ', Center: 'ಕೇಂದ್ರ', Audit: 'ಆಡಿಟ್', Logs: 'ಲಾಗ್‌ಗಳು', Backup: 'ಬ್ಯಾಕಪ್', Restore: 'ಮರುಸ್ಥಾಪನೆ', Farmer: 'ರೈತ', Registration: 'ನೋಂದಣಿ', Staff: 'ಸಿಬ್ಬಂದಿ', Daily: 'ದೈನಂದಿನ', Appointment: 'ನೇಮಕಾತಿ', Appointments: 'ನೇಮಕಾತಿಗಳು', News: 'ಸುದ್ದಿ', Announcements: 'ಘೋಷಣೆಗಳು', Settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', Rate: 'ದರ', Connected: 'ಸಂಪರ್ಕಿತ', Devices: 'ಸಾಧನಗಳು', 'All': 'ಎಲ್ಲಾ', regions: 'ಪ್ರದೇಶಗಳು', overview: 'ಅವಲೋಕನ', federation: 'ಒಕ್ಕೂಟ', monthly: 'ಮಾಸಿಕ', performance: 'ಕಾರ್ಯಕ್ಷಮತೆ', comparison: 'ಹೋಲಿಕೆ', Revenue: 'ಆದಾಯ', monitoring: 'ಮೇಲ್ವಿಚಾರಣೆ', Services: 'ಸೇವೆಗಳು', Livestock: 'ಜಾನುವಾರು', Statistics: 'ಅಂಕಿಅಂಶಗಳು', Policy: 'ನೀತಿ',
}

const phraseTranslations: Record<LanguageCode, Record<string, string>> = {
  en: {},
  kn: {
    'Farmer Portal': 'ರೈತ ಪೋರ್ಟಲ್', 'Super Admin Console': 'ಸೂಪರ್ ನಿರ್ವಾಹಕ ಕನ್ಸೋಲ್', 'Dairy Society Admin': 'ಡೇರಿ ಸೊಸೈಟಿ ನಿರ್ವಾಹಕ', 'District Admin': 'ಜಿಲ್ಲಾ ನಿರ್ವಾಹಕ', 'Veterinary Doctor': 'ಪಶುವೈದ್ಯರು', 'Insurance Officer': 'ವಿಮೆ ಅಧಿಕಾರಿ', 'Dairy Farmer': 'ಡೇರಿ ರೈತ', 'Karnataka State Administrator': 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ನಿರ್ವಾಹಕ', 'Cooperative Society': 'ಸಹಕಾರಿ ಸಂ���', 'Assigned District': 'ನಿಯೋಜಿತ ಜಿಲ್ಲೆ', 'Dashboard': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', 'Overview': 'ಅವಲೋಕನ', 'Operations': 'ಕಾರ್ಯಾಚರಣೆಗಳು', 'Master Data': 'ಮಾಸ್ಟರ್ ಡೇಟಾ', 'Commerce & Services': 'ವಾಣಿಜ್ಯ ಮತ್ತು ಸೇವೆಗಳು', 'Access Control': 'ಪ್ರವೇಶ ನಿಯಂತ್ರಣ', 'Governance': 'ಆಡಳಿತ', 'System': 'ಸಿಸ್ಟಮ್', 'Milk & Money': 'ಹಾಲು ಮತ್ತು ಹಣ', 'Shopping & Booking': 'ಖರೀದಿ ಮತ್ತು ಬುಕ್ಕಿಂಗ್', 'Communication & Support': 'ಸಂವಹನ ಮತ್ತು ಸಹಾಯ', 'Services & Account': 'ಸೇವೆಗಳು ಮತ್ತು ಖಾತೆ', 'Reports & Analytics': 'ವರದಿಗಳು ಮತ್ತು ವಿಶ್ಲೇಷಣೆ', 'Daily Milk Collection': 'ದೈನಂದಿನ ಹಾಲು ಸಂಗ್ರಹಣೆ', 'Payment Management': 'ಪಾವತಿ ನಿರ್ವಹಣೆ', 'Digital Passbook': 'ಡಿಜಿಟಲ್ ಪಾಸ್‌ಬುಕ್', 'Digital Receipts': 'ಡಿಜಿಟಲ್ ರಸೀದಿಗಳು', 'Farmer Directory': 'ರೈತರ ಪಟ್ಟಿ', 'Farmer Registration': 'ರೈತ ನೋಂದಣಿ', 'Dairy Staff Management': 'ಡೇರಿ ಸಿಬ್ಬಂದಿ ನಿರ್ವಹಣೆ', 'Milk Quality Records': 'ಹಾಲಿನ ಗುಣಮಟ್ಟದ ದಾಖಲೆಗಳು', 'Notifications': 'ಅಧಿಸೂಚನೆಗಳು', 'Settings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', 'Sign out': 'ಸೈನ್ ಔಟ್', 'Search anything...': 'ಏನನ್ನಾದರೂ ಹುಡುಕಿ...', 'Karnataka / All districts': 'ಕರ್ನಾಟಕ / ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು', 'Close navigation': 'ನ್ಯಾವಿಗೇಶನ್ ಮುಚ್ಚಿರಿ', 'Open navigation': 'ನ್ಯಾವಿಗೇಶನ್ ತೆರೆಯಿರಿ', 'Expand sidebar': 'ಸೈಡ್‌ಬಾರ್ ವಿಸ್ತರಿಸಿ', 'Collapse sidebar': 'ಸೈಡ್‌ಬಾರ್ ಸಂಕುಚಿಸಿ', 'Loading…': 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…', 'No records found': 'ಯಾವುದೇ ದಾಖಲೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ', 'Export': 'ರಫ್ತು', 'Add record': 'ದಾಖಲೆ ಸೇರಿಸಿ', 'Previous': 'ಹಿಂದಿನ', 'Next': 'ಮುಂದಿನ', 'Save changes': 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ', 'Return to dashboard': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ', 'Cancel': 'ರದ್ದುಮಾಡಿ',
  },
}

type LanguageContextValue = { language: LanguageCode; setLanguage: (language: LanguageCode) => void; t: (key: string) => string; translate: (text: string) => string; languageInfo: typeof LANGUAGES[number] }
const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>('en')
  useEffect(() => {
    const saved = document.cookie.match(/(?:^|; )kl_language=([^;]+)/)?.[1]
    if (LANGUAGES.some((item) => item.code === saved)) setLanguageState(saved as LanguageCode)
  }, [])
  useEffect(() => { document.documentElement.lang = LANGUAGES.find((item) => item.code === language)?.speech.slice(0, 2) ?? 'en' }, [language])
  const setLanguage = (next: LanguageCode) => { setLanguageState(next); document.cookie = `kl_language=${next}; path=/; max-age=31536000; samesite=lax` }

  const value = useMemo(() => ({ language, setLanguage, t: (key: string) => translations[language][key] ?? translations.en[key] ?? key, translate: (text: string) => phraseTranslations[language][text] ?? phraseTranslations.en[text] ?? (language === 'kn' ? text.split(/(\s+|&)/).map((part) => wordTranslations[part] ?? part).join('') : text), languageInfo: LANGUAGES.find((item) => item.code === language)! }), [language])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() { const value = useContext(LanguageContext); if (!value) throw new Error('useLanguage must be used inside LanguageProvider'); return value }
