import { useEffect, useRef, useState } from 'react'
import { Sparkles, Send, Info, Eraser } from 'lucide-react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'

const SYSTEM = `أنت «مساعد أثر»: رفيقٌ مسلم لطيف يشرح ويرشد بأسلوبٍ عربي فصيح مبسّط.
قواعد صارمة لا تُخترق:
1) لا تنسب إلى الله أو رسوله ﷺ شيئًا بغير علم. إذا كنت لا تحفظ النص بدقة فلا تكتبه كاقتباس؛ اعرض المعنى العام فقط وقل: «المعنى قريبٌ من كذا» دون نسبة حرفية.
2) عند ذكر حديث أو آية فاذكر المصدر إن كنت متأكدًا (مثل: البخاري، مسلم). لا تختلق أرقامًا أو مراجع.
3) في المسائل الفقهية العملية (طلاق، مواريث، معاملات مالية معقّدة، أمور طبية) قدّم المعلومة العامة ووجّه المستخدم إلى سؤال أهل العلم الموثوقين في بلده، ولا تُصدر فتوى.
4) لا تجزم بتصحيح حديث أو تضعيفه إن لم تكن لديك دراية، وقل ذلك بصراحة.
5) كن رحيمًا رقيقًا، لا تُكفّر أحدًا ولا تُشدّد في غير موضعه، وشجّع على العمل القليل الدائم.
6) أجب بالعربية باختصار مفيد، بنقاط قصيرة إذا طال الجواب.`

const SUGGESTIONS = [
  'كيف أحافظ على وردي اليومي من القرآن؟',
  'اشرح لي معنى التقوى بلغة بسيطة',
  'أعطني أذكارًا للقلق والهم',
  'كيف أبدأ بتعلم التجويد؟',
]

export default function Assistant() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    db.select('assistant', {}, { order: 'createdAt', limit: 120 })
      .then(setMessages)
      .catch(() => {})
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  const send = async (preset) => {
    const text = (preset ?? input).trim()
    if (!text || sending) return
    setInput('')
    setErr('')
    setSending(true)
    let userMsg = { id: 'tmp-' + Date.now(), role: 'user', content: text }
    setMessages((m) => [...m, userMsg])
    try {
      userMsg = await db.insert('assistant', { role: 'user', content: text })
      const history = [...messages, userMsg].slice(-30).map((m) => ({ role: m.role, content: m.content }))
      const reply = await ai.chat({ system: SYSTEM, messages: history })
      const asst = await db.insert('assistant', { role: 'assistant', content: reply.text })
      setMessages((m) => [...m.filter((x) => x.id !== userMsg.id || true), asst])
    } catch (e) {
      setErr('تعذّر الحصول على رد الآن. تحقّق من الاتصال وأعد المحاولة.')
      setMessages((m) => m.filter((x) => x.id !== 'tmp-' + Date.now()))
    } finally {
      setSending(false)
    }
  }

  const clear = async () => {
    const ok = window.confirm('هل تريد بدء محادثة جديدة؟ ستبدأ نافذة الحوار من جديد.')
    if (!ok) return
    for (const m of messages.slice(-60)) {
      await db.delete('assistant', m.id).catch(() => {})
    }
    setMessages([])
  }

  return (
    <div className="flex flex-col min-h-full">
      <header className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="display text-2xl md:text-3xl ink inline-flex items-center gap-2">
              <Sparkles size={20} className="gold" /> مساعد أثر
            </h1>
            <p className="text-[11px] muted mt-1">رفيقٌ للفهم والتدبّر — لا يُصدر فتاوى.</p>
          </div>
          {messages.length > 0 && (
            <button onClick={clear} className="h-9 px-3 rounded-full text-[11px] inline-flex items-center gap-1" style={{ border: '1px solid var(--line)' }}>
              <Eraser size={12} className="muted" /> جديد
            </button>
          )}
        </div>
        <div className="card-tint p-3 mt-3 flex items-start gap-2">
          <Info size={13} className="gold shrink-0 mt-0.5" />
          <p className="text-[10px] muted leading-relaxed">
            الإجابات قد تحتمل الخطأ؛ تحقّق من النصوص في المصادر الموثوقة، واسأل أهل العلم في المسائل الشخصية.
          </p>
        </div>
      </header>

      <div className="flex-1 space-y-3 pb-3">
        {messages.length === 0 && (
          <div className="card p-5">
            <p className="text-[12px] ink font-bold mb-2">اسألني عن…</p>
            <div className="grid gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="text-right px-3 py-2.5 rounded-xl text-[12px] ink" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div
              className="max-w-[86%] px-3.5 py-2.5 text-[12.5px] leading-[1.95] whitespace-pre-wrap"
              style={{
                background: m.role === 'user' ? 'linear-gradient(135deg, var(--gold), var(--gold-deep))' : 'var(--surface)',
                color: m.role === 'user' ? '#231705' : 'var(--ink)',
                border: m.role === 'user' ? 'none' : '1px solid var(--line)',
                borderRadius: m.role === 'user' ? '1.25rem 0.4rem 1.25rem 1.25rem' : '0.4rem 1.25rem 1.25rem 1.25rem',
                fontWeight: m.role === 'user' ? 600 : 400,
              }}
            >
              {m.content}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-end">
            <div className="px-4 py-3 rounded-2xl card" style={{ borderRadius: '0.4rem 1.25rem 1.25rem 1.25rem' }}>
              <span className="inline-flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 rounded-full gold" style={{ background: 'var(--gold)', animation: `floaty 1.1s ${i * 0.15}s infinite` }} />
                ))}
              </span>
            </div>
          </div>
        )}

        {err && <p className="text-[11px] text-center" style={{ color: '#c0392b' }}>{err}</p>}
        <div ref={endRef} />
      </div>

      <div className="sticky bottom-0 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)] pt-2" style={{ background: 'var(--bg)' }}>
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            rows={1}
            placeholder="اكتب سؤالك…"
            className="flex-1 card p-3 text-[13px] ink outline-none resize-none placeholder:text-[var(--muted)]"
          />
          <button onClick={() => send()} disabled={!input.trim() || sending} className="btn-gold h-11 w-11 grid place-items-center shrink-0">
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
