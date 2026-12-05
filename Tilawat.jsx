import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Play, Pause, Search, SkipBack, SkipForward, Repeat, Repeat1, Crown, Check,
  Headphones, Moon, Sparkles, ChevronLeft, Volume2,
} from 'lucide-react'
import { RECITERS, searchReciters, reciterById, ayahCountOf } from '../data/reciters'
import { SURAHS, surahById } from '../data/quran'
import { player, usePlayer } from '../hooks/usePlayer'

const fmt = (s) => {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

const FEATURED_SURAHS = [1, 18, 36, 55, 67, 56, 2, 12]
const LOOPS = [
  { id: 'off', label: 'بلا تكرار', icon: null },
  { id: 'surah', label: 'تكرار السورة', icon: Repeat },
  { id: 'ayah', label: 'تكرار الآية', icon: Repeat1 },
]

export default function Tilawat() {
  const p = usePlayer()
  const [recQ, setRecQ] = useState('')
  const [surQ, setSurQ] = useState('')
  const [tab, setTab] = useState('reciters')

  const reciters = useMemo(() => searchReciters(recQ), [recQ])
  const surahs = useMemo(() => {
    const n = surQ.trim()
    if (!n) return SURAHS
    return SURAHS.filter((s) => s.name.includes(n) || String(s.n) === n)
  }, [surQ])

  const golden = RECITERS.filter((r) => r.golden || r.id === 'abdulbasit' || r.id === 'sudais')
  const play = (surah, ayah = 1) => player.play({ surah, ayah, reciterId: p.reciterId })

  return (
    <div className="space-y-4 md:space-y-5">
      <header className="fade-up">
        <h1 className="display text-3xl md:text-4xl ink">تلاوات الشيوخ</h1>
        <p className="text-xs muted mt-1">مشغّلٌ كامل • يعمل في الخلفية • تكرار الآية أو السورة</p>
      </header>

      {/* المشغّل */}
      <section className="fade-up card p-4 md:p-5" style={{ animationDelay: '30ms' }}>
        <div className="flex items-start gap-3">
          <span className="h-14 w-14 shrink-0 rounded-2xl grid place-items-center" style={{ background: 'linear-gradient(135deg, var(--gold), var(--gold-deep))' }}>
            <Headphones size={22} color="#1e1408" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] muted">{p.surah ? 'يُتلى الآن' : 'لم تبدأ تلاوة بعد'}</p>
            <p className="text-[15px] font-extrabold ink truncate">
              {p.surah ? `سورة ${surahById(p.surah)?.name}` : 'اختر سورةً وشيخًا'}
            </p>
            <p className="text-[11px] muted truncate">
              {reciterById(p.reciterId).name}
              {p.mode === 'ayah' && p.surah ? ` • الآية ${p.ayah} من ${ayahCountOf(p.surah)}` : ''}
            </p>
          </div>
        </div>

        {/* شريط التقديم */}
        <div className="mt-3">
          {p.mode === 'file' && p.duration > 0 ? (
            <>
              <input
                type="range"
                min="0"
                max={Math.max(1, Math.floor(p.duration))}
                value={Math.floor(p.time)}
                onChange={(e) => player.seek(Number(e.target.value))}
                className="w-full accent-[var(--gold)]"
                aria-label="موضع التلاوة"
              />
              <div className="flex justify-between text-[10px] muted tabular-nums">
                <span>{fmt(p.time)}</span>
                <span>{fmt(p.duration)}</span>
              </div>
            </>
          ) : (
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${p.surah ? Math.min(100, ((p.ayah - 1) / Math.max(1, ayahCountOf(p.surah))) * 100) : 0}%`,
                  background: 'linear-gradient(90deg, var(--gold), var(--gold-deep))',
                }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-3 mt-3">
          <button onClick={() => player.prev()} className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }} aria-label="السابق">
            <SkipBack size={16} className="muted" />
          </button>
          <button
            onClick={() => (p.surah ? player.toggle() : play(1))}
            className="h-14 w-14 grid place-items-center rounded-full btn-gold"
            aria-label={p.playing ? 'إيقاف' : 'تشغيل'}
          >
            {p.playing ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <button onClick={() => player.next()} className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }} aria-label="التالي">
            <SkipForward size={16} className="gold" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 mt-3 flex-wrap">
          {LOOPS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => player.setLoop(id)}
              className={`chip px-2.5 py-1.5 text-[10.5px] inline-flex items-center gap-1 ${p.loop === id ? 'chip-on' : ''}`}
            >
              {Icon ? <Icon size={11} /> : null} {label}
            </button>
          ))}
        </div>

        {p.loop === 'ayah' && (
          <p className="text-[10px] muted text-center mt-2 leading-relaxed">
            في «تكرار الآية» يُتلى المقطع آيةً آية ليُعاد كل مقطع وحده بدقة.
          </p>
        )}
        {p.error && <p className="text-[11px] mt-2 text-center" style={{ color: '#c0562f' }}>{p.error}</p>}
      </section>

      {/* الشيوخ المميّزون */}
      <section className="fade-up grid grid-cols-1 md:grid-cols-3 gap-2.5" style={{ animationDelay: '70ms' }}>
        {golden.map((r) => {
          const active = p.reciterId === r.id
          return (
            <button
              key={r.id}
              onClick={() => { player.setReciter(r.id); if (p.surah) player.play({ surah: p.surah, ayah: p.ayah, reciterId: r.id }) }}
              className="card p-3.5 text-right flex items-start gap-3 press"
              style={active ? { borderColor: 'var(--gold)', boxShadow: '0 0 0 1px var(--gold), var(--shadow)' } : undefined}
            >
              <span className="h-10 w-10 shrink-0 grid place-items-center rounded-full" style={{ background: r.golden ? 'linear-gradient(135deg, var(--gold), var(--gold-deep))' : 'var(--gold-soft)' }}>
                {r.golden ? <Crown size={16} color="#1e1408" /> : <span className="text-[13px] gold font-extrabold">{r.name.slice(0, 1)}</span>}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] font-bold ink truncate">{r.name}</span>
                {r.golden && (
                  <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded-full font-extrabold" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}>
                    ✦ الطبقة الذهبية
                  </span>
                )}
                <span className="block text-[10px] muted mt-1 leading-relaxed">{r.note}</span>
              </span>
              {active && <Check size={14} className="gold shrink-0 mt-auto" />}
            </button>
          )
        })}
      </section>

      {/* منتقي السورة والشيخ */}
      <section className="fade-up card p-3.5 md:p-4" style={{ animationDelay: '110ms' }}>
        <div className="flex gap-2 mb-3">
          {[['reciters', 'الشيوخ'], ['surahs', 'السور']].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`chip px-3 py-1.5 text-[11px] ${tab === id ? 'chip-on' : ''}`}>{label}</button>
          ))}
          <Link to="/quran" className="ms-auto text-[10.5px] gold-deep inline-flex items-center gap-0.5">
            المصحف <ChevronLeft size={11} />
          </Link>
        </div>

        {tab === 'reciters' && (
          <>
            <div className="card-flat flex items-center gap-2 px-3 py-2 mb-2">
              <Search size={14} className="muted" />
              <input value={recQ} onChange={(e) => setRecQ(e.target.value)} placeholder="ابحث عن شيخ…" className="flex-1 bg-transparent outline-none text-[12px] ink placeholder:text-[var(--muted)]" />
            </div>
            {reciters.length === 0 && <p className="text-center text-[11px] muted py-4">لا شيخ بهذا الاسم.</p>}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-[300px] overflow-y-auto scroll-slim">
              {reciters.map((r) => (
                <button
                  key={r.id}
                  onClick={() => { player.setReciter(r.id); if (p.surah) player.play({ surah: p.surah, ayah: p.ayah, reciterId: r.id }) }}
                  className={`card-flat px-3 py-2 text-right ${p.reciterId === r.id ? 'ring-gold' : ''}`}
                >
                  <span className="block text-[11.5px] font-bold ink truncate">{r.name}</span>
                  <span className="block text-[9px] muted truncate">{r.note}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {tab === 'surahs' && (
          <>
            <div className="card-flat flex items-center gap-2 px-3 py-2 mb-2">
              <Search size={14} className="muted" />
              <input value={surQ} onChange={(e) => setSurQ(e.target.value)} placeholder="ابحث باسم السورة…" className="flex-1 bg-transparent outline-none text-[12px] ink placeholder:text-[var(--muted)]" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-[300px] overflow-y-auto scroll-slim">
              {surahs.map((s) => (
                <button
                  key={s.n}
                  onClick={() => play(s.n)}
                  className={`card-flat px-2.5 py-2 text-right flex items-center gap-2 ${p.surah === s.n ? 'ring-gold' : ''}`}
                >
                  <span className="h-6 w-6 shrink-0 grid place-items-center rounded-md text-[10px] font-extrabold" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}>{s.n}</span>
                  <span className="min-w-0 text-[11.5px] ink truncate">{s.name}</span>
                  {p.surah === s.n && p.playing ? <Volume2 size={11} className="gold shrink-0" /> : null}
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {/* تلاوات مختارة */}
      <section className="fade-up" style={{ animationDelay: '150ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={14} className="gold" />
          <h2 className="text-[12.5px] font-bold ink">تلاواتٌ مختارة</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {FEATURED_SURAHS.map((n) => (
            <button key={n} onClick={() => play(n)} className="card-flat p-3 text-right press">
              <span className="block text-[12px] font-bold ink">سورة {surahById(n)?.name}</span>
              <span className="block text-[9.5px] muted mt-0.5">{surahById(n)?.type} • {surahById(n)?.ayahs} آية</span>
            </button>
          ))}
        </div>
      </section>

      <div className="fade-up grid grid-cols-1 sm:grid-cols-2 gap-2" style={{ animationDelay: '180ms' }}>
        <Link to="/radio" className="card-flat p-3.5 flex items-center justify-between">
          <span className="text-[12px] ink inline-flex items-center gap-2"><Moon size={13} className="gold" /> إذاعة القرآن الكريم من القاهرة</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
        <Link to="/mushaf" className="card-flat p-3.5 flex items-center justify-between">
          <span className="text-[12px] ink inline-flex items-center gap-2"><Headphones size={13} className="gold" /> المصحف للقراءة والتقليب</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
      </div>
    </div>
  )
}
