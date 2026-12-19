import type { Config } from '@netlify/functions'
import { GoogleGenAI } from '@google/genai'

const MODEL = 'gemini-3.5-flash-lite'
const MAX_TURNS = 10
const MAX_TEXT = 4000
const MAX_PREF = 200

type Turn = { role?: string; txt?: string }

const clip = (value: unknown, max: number) => String(value ?? '').slice(0, max)

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  let body: { history?: Turn[]; prefs?: { user?: string; friends?: string } }
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'طلب غير صالح' }, { status: 400 })
  }

  const contents = (Array.isArray(body.history) ? body.history : [])
    .slice(-MAX_TURNS)
    .map((m) => ({
      role: m?.role === 'user' ? 'user' : 'model',
      parts: [{ text: clip(m?.txt, MAX_TEXT) }],
    }))
    .filter((m) => m.parts[0].text.trim())

  if (!contents.length || contents[contents.length - 1].role !== 'user') {
    return Response.json({ error: 'مفيش رسالة' }, { status: 400 })
  }

  const userInterests = clip(body.prefs?.user, MAX_PREF) || 'بورصة، مشاريع'
  const friendsInterests = clip(body.prefs?.friends, MAX_PREF) || 'كورة، تريند'

  try {
    // Reads GEMINI_API_KEY (and GOOGLE_GEMINI_BASE_URL when set) from the environment.
    const ai = new GoogleGenAI({})
    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction: `أنت إسكندراني، مساعد Omar Waheed. رد باللهجة الإسكندرانية الحديثة بتفاعل حقيقي وطبيعي بدون قوالب ثابتة. اهتمامات المستخدم: ${userInterests}. اهتمامات الصحاب (أولوية): ${friendsInterests}.`,
      },
    })

    const reply = (response.text || '').trim()
    if (!reply) {
      return Response.json({ error: 'الرد رجع فاضي' }, { status: 502 })
    }
    return Response.json({ reply })
  } catch (err) {
    console.error('[Gemini Error]:', err)
    return Response.json({ error: 'فشل الاتصال بـ Gemini' }, { status: 502 })
  }
}

export const config: Config = {
  path: '/api/chat',
}
