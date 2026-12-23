import { NextResponse } from 'next/server'

const supported = new Set(['en-IN', 'kn-IN', 'hi-IN', 'ta-IN', 'te-IN'])

export async function POST(request: Request) {
  const key = process.env.SARVAM_API_KEY
  if (!key) return NextResponse.json({ error: 'Sarvam voice is not configured. Text chat remains available.' }, { status: 503 })
  try {
    const body = await request.json() as { text?: string; target_language_code?: string }
    if (!body.text || body.text.length > 3000 || !supported.has(body.target_language_code ?? '')) return NextResponse.json({ error: 'Unsupported speech request.' }, { status: 400 })
    const response = await fetch('https://api.sarvam.ai/text-to-speech', { method: 'POST', headers: { 'Content-Type': 'application/json', 'api-subscription-key': key }, body: JSON.stringify({ inputs: [body.text], target_language_code: body.target_language_code, model: 'bulbul:v3' }) })
    if (!response.ok) return NextResponse.json({ error: 'Speech service unavailable.' }, { status: 502 })
    const data = await response.json() as { audios?: string[] }
    return NextResponse.json({ audio: data.audios?.[0] ?? null })
  } catch { return NextResponse.json({ error: 'Speech service unavailable.' }, { status: 502 }) }
}
