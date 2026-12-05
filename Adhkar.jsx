import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Search, Check, RotateCcw, Copy, Sunrise, Moon, Heart } from 'lucide-react'
import { MORNING, EVENING, DUAS, DUA_CATEGORIES } from '../data/adhkar'
import { db } from '../lib/db'
import { awardMission } from '../hooks/useProfile'

const todayKey = () => new Date().toISOString().slice(0, 10)

export default function Adhkar() {
  const [tab, setTab] = useState('morning')
  const [progress, setProgress] = useState({})
  const [date, setDate] = useState(todayKey())
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('الكل')
  const [openDua, setOpenDua] = useState(null)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    db.get('adhkar_progress', 'me')
      .then((r) => {
        if (r && r.date === todayKey()) {
          setProgress(r.progress || {})
          setDate(r.date)
        }
      })
      .catch(() => {})
  }, [])

  const persist = (next) => {
    setProgress(next)
    db.upsert('adhkar_progress', { date: todayKey(), progress: next }, 'me').catch(() => {})
  }

  const bump = (item) => {
    const cur = progress[item.id] || 0
    const nextCount = cur >= item.repeat ? 0 : cur + 1
    persist({ ...progress, [item.id]: nextCount })
    db.upsert('resume', {
      kind: 'dhikr',
      label: `ذكر: ${item.text.slice(0, 40)}…`,
      href: '/tools/adhkar',
      at: new Date().toISOString(),
    }, 'me').catch(() => {})
    if (nextCount >= item.repeat) awardMission('adhkar').catch(() => {})
  }

  const items = tab === 'morning' ? MORNING : EVENING
  const doneCount = items.filter((i) => (progress[i.id] || 0) >= i.repeat).length

  const duas = useMemo(() => {
    const needle = q.trim()
    return DUAS.filter((d) => (cat === 'الكل' || d.cat === cat) && (!needle || d.title.includes(needle) || d.text.includes(needle)))
  }, [q, cat])

  const copy = async (d) => {
    try {
      await navigator.clipboard.writeText(`${d.title}\n${d.text}\n(${d.source})`)
      setCopied(d.id)
      setTimeout(() => setCopied(''), 1600)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/tools" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[12px]" style={{ border: '1px solid var(--line)' }}>
          <ArrowRight size={14} className="muted" /> الأدوات
        </Link>
        <span className="text-[10px] muted">{date === todayKey() ? 'سجل اليوم' : 'سجل جديد'}</span>
      </div>

      <header className="text-center">
        <h1 className="display text-3xl ink">الأذكار وحصن المسلم</h1>
        <p className="text-[11px] muted mt-1">نصوصٌ ثابتة بعدّادٍ لمسيّ لكل ذكر</p>
      </header>

      <div className="flex gap-2">
        <button onClick={() => setTab('morning')} className={`flex-1 chip py-2 text-[12px] inline-flex items-center justify-center gap-1.5 ${tab === 'morning' ? 'chip-on' : ''}`}>
          <Sunrise size={13} /> الصباح
        </button>
        <button onClick={() => setTab('evening')} className={`flex-1 chip py-2 text-[12px] inline-flex items-center justify-center gap-1.5 ${tab === 'evening' ? 'chip-on' : ''}`}>
          <Moon size={13} /> المساء
        </button>
        <button onClick={() => setTab('duas')} className={`flex-1 chip py-2 text-[12px] inline-flex items-center justify-center gap-1.5 ${tab === 'duas' ? 'chip-on' : ''}`}>
          <Heart size={13} /> المناسبات
        </button>
      </div>

      {tab !== 'duas' && (
        <>
          <div className="card-flat px-3 py-2 flex items-center justify-between">
            <span className="text-[11px] muted">أتممتَ {doneCount} من {items.length}</span>
            <button onClick={() => persist({})} className="text-[11px] gold-deep inline-flex items-center gap-1">
              <RotateCcw size={11} /> إعادة
            </button>
          </div>
          <div className="space-y-3">
            {items.map((item, idx) => {
              const c = progress[item.id] || 0
              const done = c >= item.repeat
              return (
                <div key={item.id} className="card p-4 fade-up" style={{ animationDelay: `${Math.min(idx * 25, 260)}ms` }}>
                  <p className="quran text-[1.05rem] md:text-[1.2rem] leading-[2.15] ink">{item.text}</p>
                  <p className="text-[10px] muted mt-2 leading-relaxed">{item.note}</p>
                  <div className="flex items-center justify-between mt-3">
                    <span className="text-[9px] gold-deep chip px-2 py-0.5">{item.source}</span>
                    <button
                      onClick={() => bump(item)}
                      className={`px-4 py-2 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 ${done ? 'btn-ghost' : 'btn-gold'}`}
                    >
                      {done ? <><Check size={13} /> تم ({item.repeat})</> : <>{c} / {item.repeat}</>}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {tab === 'duas' && (
        <>
          <div className="card-flat flex items-center gap-2 px-3 py-2.5">
            <Search size={15} className="muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في الأدعية…" className="flex-1 bg-transparent outline-none text-sm ink placeholder:text-[var(--muted)]" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scroll-slim">
            {['الكل', ...DUA_CATEGORIES].map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`chip px-3 py-1.5 text-[11px] whitespace-nowrap ${cat === c ? 'chip-on' : ''}`}>{c}</button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {duas.map((d, i) => (
              <div key={d.id} className="card p-4 fade-up" style={{ animationDelay: `${Math.min(i * 30, 240)}ms` }}>
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="text-[13px] font-extrabold ink">{d.title}</h3>
                  <span className="text-[9px] muted chip px-2 py-0.5">{d.cat}</span>
                </div>
                <p className={`quran text-[1rem] leading-[2.1] ink ${openDua === d.id ? '' : 'line-clamp-3'}`}>{d.text}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[9px] gold-deep">{d.source}</span>
                  <div className="flex gap-1.5">
                    <button onClick={() => setOpenDua(openDua === d.id ? null : d.id)} className="chip px-2.5 py-1 text-[10px]">
                      {openDua === d.id ? 'أقل' : 'الكل'}
                    </button>
                    <button onClick={() => copy(d)} className="chip px-2.5 py-1 text-[10px] inline-flex items-center gap-1">
                      <Copy size={10} /> {copied === d.id ? 'نُسخ' : 'نسخ'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {duas.length === 0 && <p className="text-center text-xs muted py-8">لا دعاء بهذا الوصف.</p>}
        </>
      )}
    </div>
  )
}
