import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, X, Share2, Bookmark, ShieldCheck, Quote, Sparkles } from 'lucide-react'
import { HADITHS, SUNNAHS, SUNNAH_CATS } from '../data/hadith'
import { db } from '../lib/db'

export default function Hadith() {
  const [tab, setTab] = useState('hadith')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('الكل')
  const [open, setOpen] = useState(null)
  const [savedId, setSavedId] = useState(null)
  const [copied, setCopied] = useState(false)

  const hadiths = useMemo(() => {
    const needle = q.trim()
    return HADITHS.filter((h) => (!needle || h.text.includes(needle) || h.title.includes(needle) || h.topic.includes(needle)))
  }, [q])

  const sunnahs = useMemo(() => {
    const needle = q.trim()
    return SUNNAHS.filter((s) => (cat === 'الكل' || s.cat === cat) && (!needle || s.title.includes(needle) || s.desc.includes(needle)))
  }, [q, cat])

  const saveHadith = async (h) => {
    await db.insert('hadith_saves', { hadithId: h.id, title: h.title, text: h.text, source: h.source }).catch(() => {})
    setSavedId(h.id)
    setTimeout(() => setSavedId(null), 2000)
  }

  const share = async (h) => {
    const text = `${h.text}\n\n${h.source}\n— من تطبيق أثر`
    if (navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch {
        /* dismissed */
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* ignore */
    }
  }

  const sheet = open && createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={() => setOpen(null)}
    >
      <div
        className="w-full max-w-lg pop-in"
        style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between px-5 py-3" style={{ background: 'var(--surface)', borderBottom: '1px solid var(--line)' }}>
          <div className="min-w-0">
            <p className="text-[10px] muted">{open.topic}</p>
            <h3 className="text-[13px] font-extrabold ink truncate">{open.title}</h3>
          </div>
          <button onClick={() => setOpen(null)} className="h-9 w-9 shrink-0 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <X size={15} className="muted" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-[13px] leading-[2.05] ink" style={{ textAlign: 'justify' }}>{open.text}</p>
          <div className="card-tint p-3 flex items-center gap-2">
            <ShieldCheck size={15} className="gold shrink-0" />
            <div>
              <p className="text-[11px] font-bold ink">{open.grade}</p>
              <p className="text-[10px] muted">{open.source}</p>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <Quote size={13} className="gold" />
              <p className="text-[11px] font-extrabold gold-deep">الشرح والمعنى</p>
            </div>
            <p className="text-[12px] leading-[1.95] muted" style={{ textAlign: 'justify' }}>{open.explanation}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => saveHadith(open)} className="btn-ghost flex-1 py-2.5 text-[12px] inline-flex items-center justify-center gap-1.5">
              <Bookmark size={13} /> {savedId === open.id ? 'تم الحفظ' : 'حفظ'}
            </button>
            <button onClick={() => share(open)} className="btn-gold flex-1 py-2.5 text-[12px] inline-flex items-center justify-center gap-1.5">
              <Share2 size={13} /> {copied ? 'تم النسخ' : 'مشاركة'}
            </button>
          </div>
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )

  return (
    <div className="space-y-4">
      <header className="fade-up">
        <h1 className="display text-3xl md:text-4xl ink">الحديث والسُّنن</h1>
        <p className="text-xs muted mt-1">أحاديثُ من الصحيحين والسنن • شرحٌ ودرجةُ صحّة</p>
      </header>

      <div className="flex gap-2 fade-up">
        <button onClick={() => setTab('hadith')} className={`chip px-4 py-2 text-[12px] ${tab === 'hadith' ? 'chip-on' : ''}`}>الأحاديث المختارة</button>
        <button onClick={() => setTab('sunnah')} className={`chip px-4 py-2 text-[12px] ${tab === 'sunnah' ? 'chip-on' : ''}`}>السنن اليومية</button>
      </div>

      <div className="card-flat flex items-center gap-2 px-3 py-2.5 fade-up">
        <Search size={15} className="muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث في النصوص…"
          className="flex-1 bg-transparent outline-none text-sm ink placeholder:text-[var(--muted)]"
        />
      </div>

      {tab === 'sunnah' && (
        <div className="flex gap-2 overflow-x-auto pb-1 scroll-slim">
          {['الكل', ...SUNNAH_CATS].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`chip px-3 py-1.5 text-[11px] whitespace-nowrap ${cat === c ? 'chip-on' : ''}`}>{c}</button>
          ))}
        </div>
      )}

      {tab === 'hadith' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {hadiths.map((h, i) => (
            <button
              key={h.id}
              onClick={() => {
                setOpen(h)
                db.upsert('resume', { kind: 'hadith', id: h.id, label: `حديث: ${h.title}`, href: '/hadith', at: new Date().toISOString() }, 'me').catch(() => {})
              }}
              className="card p-4 text-right fade-up"
              style={{ animationDelay: `${Math.min(i * 35, 300)}ms` }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] px-2 py-0.5 rounded-full gold-bg gold-deep font-bold">{h.topic}</span>
                <span className="text-[9px] muted inline-flex items-center gap-1"><ShieldCheck size={10} /> {h.grade}</span>
              </div>
              <h3 className="text-[13px] font-extrabold ink mb-1.5">{h.title}</h3>
              <p className="text-[12px] leading-[1.9] muted line-clamp-3">{h.text}</p>
              <p className="text-[9px] muted mt-2">{h.source}</p>
            </button>
          ))}
        </div>
      )}

      {tab === 'sunnah' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sunnahs.map((s, i) => (
            <div key={s.id} className="card p-4 fade-up" style={{ animationDelay: `${Math.min(i * 25, 250)}ms` }}>
              <div className="flex items-center gap-2 mb-1.5">
                <Sparkles size={13} className="gold" />
                <h3 className="text-[13px] font-extrabold ink">{s.title}</h3>
              </div>
              <p className="text-[12px] leading-[1.9] muted">{s.desc}</p>
              <p className="text-[9px] gold-deep mt-2">📖 {s.evidence}</p>
            </div>
          ))}
        </div>
      )}

      {((tab === 'hadith' && !hadiths.length) || (tab === 'sunnah' && !sunnahs.length)) && (
        <p className="text-center text-xs muted py-10">لا نتائج مطابقة.</p>
      )}

      {sheet}
    </div>
  )
}
