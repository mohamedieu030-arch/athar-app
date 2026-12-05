import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Bookmark, Crown, ChevronLeft, Target, Check, Play, Lock, Sparkles,
  ShoppingBag, Volume2, Download, RotateCw,
} from 'lucide-react'
import { SURAHS } from '../data/quran'
import { RECITERS, searchReciters, reciterById } from '../data/reciters'
import { MUSHAF_THEMES } from '../data/store'
import { db } from '../lib/db'
import { CoinPill } from '../components/Coin'
import { useProfile, awardMission, ownsItem } from '../hooks/useProfile'
import { downloadWholeQuran } from '../data/quranCache'

export function useReciter() {
  const [reciter, setReciter] = useState(() => localStorage.getItem('athar.reciter') || 'minshawi')
  const pick = (id) => {
    localStorage.setItem('athar.reciter', id)
    setReciter(id)
  }
  return [reciter, pick]
}

const todayKey = () => new Date().toISOString().slice(0, 10)

export default function Quran() {
  const [q, setQ] = useState('')
  const [reciter, pickReciter] = useReciter()
  const [marks, setMarks] = useState([])
  const [werd, setWerd] = useState({ target: 4, unit: 'صفحات', done: 0 })
  const [editWerd, setEditWerd] = useState(false)
  const [rq, setRq] = useState('')
  const [showAllReciters, setShowAllReciters] = useState(false)
  const { profile, save } = useProfile()
  const [dl, setDl] = useState(null) // { running, stored }
  const [offlineReady, setOfflineReady] = useState(() => localStorage.getItem('athar.quran.full') === '1')

  useEffect(() => {
    db.select('bookmarks', {}, { order: '-createdAt', limit: 20 }).then(setMarks).catch(() => {})
    db.get('werd', 'me')
      .then((w) => w && setWerd((v) => ({ ...v, ...w })))
      .catch(() => {})
  }, [])

  const list = useMemo(() => {
    const needle = q.trim()
    if (!needle) return SURAHS
    return SURAHS.filter((s) => s.name.includes(needle) || String(s.n) === needle)
  }, [q])

  const reciterList = useMemo(() => searchReciters(rq), [rq])

  const saveWerd = async (patch) => {
    const next = { ...werd, ...patch }
    setWerd(next)
    await db.upsert('werd', patch, 'me').catch(() => {})
    if ((next.done || 0) >= (next.target || 1)) awardMission('werd').catch(() => {})
  }

  const startFullDownload = async () => {
    if (dl && dl.running) return
    setDl({ running: true, stored: 0 })
    const r = await downloadWholeQuran((stored) => setDl({ running: true, stored }))
    setDl({ running: false, stored: r.stored, failed: r.failed })
    if (r.ok) {
      localStorage.setItem('athar.quran.full', '1')
      setOfflineReady(true)
    }
  }

  const theme = profile?.mushafTheme || 'madinah'
  const activeTheme = MUSHAF_THEMES.find((t) => t.id === theme) || MUSHAF_THEMES[0]
  const featured = RECITERS.slice(0, 3)
  const others = reciterList.filter((r) => !r.golden && r.id !== 'abdulbasit' && r.id !== 'sudais')
  const pct = Math.min(100, Math.round(((werd.done || 0) / (werd.target || 1)) * 100))

  return (
    <div className="space-y-4 md:space-y-5">
      <header className="fade-up flex items-start justify-between gap-3">
        <div>
          <h1 className="display text-3xl md:text-4xl ink">المصحف الشريف</h1>
          <p className="text-xs muted mt-1">نصٌّ عثماني موثّق • تلاوات • تفسير</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Link to="/store"><CoinPill value={profile?.coins || 0} /></Link>
          <span className="text-[9px] muted">عملك من {activeTheme.name}</span>
        </div>
      </header>

      {/* بطاقة صوت المنشاوي */}
      <Link
        to="/quran/1?ayah=1"
        className="fade-up relative overflow-hidden rounded-[1.5rem] p-4 md:p-5 flex items-center gap-3"
        style={{ background: 'linear-gradient(135deg, #1f1708 0%, #3a2a0c 55%, #1a1306 100%)', border: '1px solid rgba(212,175,55,.45)' }}
      >
        <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full floaty" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.35), transparent 70%)' }} />
        <span className="relative h-12 w-12 shrink-0 grid place-items-center rounded-full" style={{ background: 'linear-gradient(145deg,#f7e7a8,#d4af37 45%,#a97708)' }}>
          <Play size={20} color="#2a1c04" />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block text-[10px] tracking-wide" style={{ color: '#e3be5e' }}>استمع الآن</span>
          <span className="block text-[15px] font-extrabold" style={{ color: '#fbf1d4' }}>صوت المنشاوي — الطبقة الذهبية</span>
          <span className="block text-[10px]" style={{ color: '#c9b485' }}>ترتيلٌ آية بآية، يبدأ من الفاتحة</span>
        </span>
        <Volume2 size={18} style={{ color: '#e3be5e' }} />
      </Link>

      {/* أقسام القراءة والتلاوة والتحفيظ */}
      <div className="fade-up grid grid-cols-2 md:grid-cols-4 gap-2" style={{ animationDelay: '20ms' }}>
        {[
          { to: '/mushaf', t: 'المصحف للقراءة', d: '٦٠٤ صفحة • تقليب بالسحب' },
          { to: '/tilawat', t: 'تلاوات الشيوخ', d: 'مشغّل يعمل في الخلفية' },
          { to: '/hifz', t: 'تحفيظ الصغار', d: 'الشيخ يتلو ثم دورك' },
          { to: '/tasmee', t: 'التسميع التفاعلي', d: 'سجّل وأعد السماع' },
        ].map((x) => (
          <Link key={x.to} to={x.to} className="card-flat p-3 press">
            <span className="block text-[11.5px] font-bold ink truncate">{x.t}</span>
            <span className="block text-[9.5px] muted mt-0.5 truncate">{x.d}</span>
          </Link>
        ))}
      </div>

      {/* المصحف كاملًا على الجهاز */}
      <div className="fade-up card p-3.5 md:p-4" style={{ animationDelay: '30ms' }}>
        <div className="flex items-center gap-3">
          <span className="h-10 w-10 shrink-0 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}>
            {offlineReady ? <Check size={18} className="gold" /> : <Download size={18} className="gold" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold ink">
              {offlineReady ? 'المصحف كاملٌ على جهازك — ١١٤ سورة' : 'حمّل المصحف كاملًا على جهازك'}
            </p>
            <p className="text-[10px] muted leading-relaxed">
              {offlineReady
                ? 'تفتح أي سورة فورًا ولو بلا اتصال، ويُقرأ النص من ذاكرة الجهاز فلا يتوقف بحدٍّ للطلبات.'
                : 'يُحفظ النص العثماني لجميع السور في ذاكرة الجهاز مرة واحدة، فتقرأ بلا انتظار وبلا اتصال.'}
            </p>
          </div>
          {!offlineReady && (
            <button
              onClick={startFullDownload}
              disabled={dl && dl.running}
              className="btn-gold px-3 py-2 text-[11px] shrink-0 inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {dl && dl.running ? <RotateCw size={12} className="animate-spin" /> : <Download size={12} />}
              {dl && dl.running ? 'جارٍ…' : 'تحميل'}
            </button>
          )}
        </div>
        {dl && (
          <div className="mt-2.5">
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.round(((dl.stored || 0) / 114) * 100)}%`, background: 'linear-gradient(90deg, var(--gold), var(--gold-deep))' }}
              />
            </div>
            <p className="text-[10px] muted mt-1">
              {dl.running ? `يُنزّل الآن… ${dl.stored || 0} / 114 سورة` : dl.failed ? `تم حفظ ${dl.stored} سورة — أكمل التحميل لاحقًا` : `تم حفظ ${dl.stored} سورة`}
            </p>
          </div>
        )}
      </div>

      {/* بحث السور */}
      <div className="fade-up card-flat flex items-center gap-2 px-3 py-2.5" style={{ animationDelay: '40ms' }}>
        <Search size={16} className="muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث باسم السورة أو رقمها…"
          className="flex-1 bg-transparent outline-none text-sm ink placeholder:text-[var(--muted)]"
        />
      </div>

      {/* أشكال المصحف */}
      <section className="fade-up" style={{ animationDelay: '70ms' }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold ink">أشكال المصحف</h2>
          <Link to="/store" className="text-[11px] gold-deep inline-flex items-center gap-1">
            <ShoppingBag size={12} /> المتجر
          </Link>
        </div>
        <div className="flex gap-2 overflow-x-auto scroll-slim pb-1">
          {MUSHAF_THEMES.map((t) => {
            const locked = t.price > 0 && !ownsItem(profile, t.id)
            return (
              <button
                key={t.id}
                onClick={() => (locked ? null : save({ mushafTheme: t.id }))}
                className="shrink-0 w-[92px] text-right"
              >
                <span className={`relative block h-16 rounded-lg read-${t.id} grid place-items-center`} style={{ borderWidth: 1 }}>
                  <span className="text-[10px] font-bold">﷽</span>
                  {locked && (
                    <span className="absolute top-1 left-1 h-4 w-4 grid place-items-center rounded-full" style={{ background: 'rgba(0,0,0,.5)' }}>
                      <Lock size={9} color="#f5d980" />
                    </span>
                  )}
                  {theme === t.id && (
                    <span className="absolute bottom-1 right-1 h-4 w-4 grid place-items-center rounded-full" style={{ background: 'var(--gold)' }}>
                      <Check size={10} color="#1e1408" />
                    </span>
                  )}
                </span>
                <span className="block text-[10px] mt-1 truncate" style={{ color: theme === t.id ? 'var(--gold-deep)' : 'var(--muted)', fontWeight: theme === t.id ? 700 : 400 }}>
                  {t.name}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* الورد اليومي */}
      <section className="fade-up card p-4 md:p-5" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target size={15} className="gold" />
            <h2 className="text-sm font-bold ink">الورد اليومي المخصص</h2>
          </div>
          <button onClick={() => setEditWerd((v) => !v)} className="text-[11px] gold-deep chip px-2.5 py-1">
            {editWerd ? 'إغلاق' : 'تخصيص'}
          </button>
        </div>
        <div className="flex items-center gap-3 mt-2">
          <div className="relative h-12 w-12 shrink-0 grid place-items-center rounded-full" style={{ background: `conic-gradient(var(--gold) ${pct * 3.6}deg, var(--surface-2) 0deg)` }}>
            <div className="h-9 w-9 rounded-full grid place-items-center" style={{ background: 'var(--surface)' }}>
              <span className="text-[10px] font-extrabold ink">{pct}%</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-[12px] muted">
              هدفك اليوم: <span className="ink font-bold">{werd.target} {werd.unit}</span> — أنجزتَ {(werd.done || 0)}
            </p>
            <div className="h-2 rounded-full mt-1.5 overflow-hidden" style={{ background: 'var(--surface-2)' }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--gold), var(--gold-deep))' }} />
            </div>
          </div>
        </div>
        {editWerd && (
          <div className="mt-3 space-y-3 pop-in">
            <div className="flex gap-2">
              {['صفحات', 'أجزاء', 'دقائق'].map((u) => (
                <button key={u} onClick={() => saveWerd({ unit: u })} className={`chip px-3 py-1.5 text-[12px] ${werd.unit === u ? 'chip-on' : ''}`}>{u}</button>
              ))}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-[12px] muted">الهدف</span>
              <div className="flex items-center gap-2">
                {[1, 2, 4, 5, 10].map((nn) => (
                  <button key={nn} onClick={() => saveWerd({ target: nn })} className={`chip h-8 w-8 text-[12px] ${werd.target === nn ? 'chip-on' : ''}`}>{nn}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => saveWerd({ done: (werd.done || 0) + 1, date: todayKey() })}
                className="btn-gold px-4 py-2 text-[12px]"
              >
                + أتممتُ جزءًا
              </button>
              <Link to="/quran/1" className="btn-ghost px-4 py-2 text-[12px]">اقرأ الآن</Link>
            </div>
            <p className="text-[10px] muted leading-relaxed">إتمام الورد يمنحك 12 نورًا في المتجر — كل يوم.</p>
          </div>
        )}
      </section>

      {/* القرّاء المميزون */}
      <section className="fade-up" style={{ animationDelay: '140ms' }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold ink">القُرّاء المميّزون</h2>
          <button onClick={() => setShowAllReciters((v) => !v)} className="text-[11px] gold-deep">
            {showAllReciters ? 'إغلاق البحث' : 'كل الشيوخ والبحث'}
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {featured.map((r) => (
            <button
              key={r.id}
              onClick={() => pickReciter(r.id)}
              className="card p-4 text-right flex items-start gap-3 transition press"
              style={reciter === r.id ? { borderColor: 'var(--gold)', boxShadow: '0 0 0 1px var(--gold), var(--shadow)' } : undefined}
            >
              <span className="h-10 w-10 shrink-0 grid place-items-center rounded-full" style={{ background: r.golden ? 'linear-gradient(135deg, var(--gold), var(--gold-deep))' : 'var(--gold-soft)' }}>
                {r.golden ? <Crown size={17} color="#1e1408" /> : <span className="text-[13px] gold font-extrabold">{r.name.slice(0, 1)}</span>}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold ink truncate">{r.name}</span>
                {r.golden && (
                  <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded-full font-extrabold" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}>
                    ✦ الطبقة الذهبية
                  </span>
                )}
                <span className="block text-[10px] muted mt-1 leading-relaxed">{r.note}</span>
              </span>
              {reciter === r.id && <Check size={15} className="gold shrink-0 mt-auto" />}
            </button>
          ))}
        </div>

        {/* بقية الشيوخ + البحث */}
        <div className="mt-3 card p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold ink">مكتبة الشيوخ</span>
            <Link to="/quran/1" className="text-[10px] gold-deep inline-flex items-center gap-1">
              <Play size={10} /> جرّب التلاوة
            </Link>
          </div>
          <div className="card-flat flex items-center gap-2 px-3 py-2 mb-2">
            <Search size={14} className="muted" />
            <input
              value={rq}
              onChange={(e) => setRq(e.target.value)}
              placeholder="ابحث عن شيخ بالاسم…"
              className="flex-1 bg-transparent outline-none text-[12px] ink placeholder:text-[var(--muted)]"
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-[240px] overflow-y-auto scroll-slim">
            {(showAllReciters || rq ? reciterList : others).map((r) => (
              <button
                key={r.id}
                onClick={() => pickReciter(r.id)}
                className={`card-flat px-3 py-2 text-right transition ${reciter === r.id ? 'ring-gold' : ''}`}
              >
                <span className="block text-[11px] font-bold ink truncate">{r.name}</span>
                <span className="block text-[9px] muted truncate">{r.note}</span>
              </button>
            ))}
          </div>
          {reciterList.length === 0 && <p className="text-center text-[11px] muted py-3">لا شيخ بهذا الاسم.</p>}
          <p className="text-[10px] muted mt-2">القارئ المختار: <span className="gold-deep font-bold">{reciterById(reciter).name}</span></p>
        </div>
      </section>

      {/* العلامات */}
      {marks.length > 0 && (
        <section className="fade-up card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Bookmark size={14} className="gold" />
            <h2 className="text-sm font-bold ink">علامات عند القراءة</h2>
          </div>
          <div className="space-y-1.5">
            {marks.slice(0, 6).map((m) => (
              <Link key={m.id} to={`/quran/${m.surah}?ayah=${m.ayah}`} className="flex items-center justify-between px-3 py-2 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                <span className="text-[12px] ink">{m.surahName} — الآية {m.ayah}</span>
                <ChevronLeft size={14} className="muted" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* السور */}
      <section className="fade-up" style={{ animationDelay: '180ms' }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold ink">سور القرآن الكريم</h2>
          <span className="text-[11px] muted">{list.length} سورة</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {list.map((s) => (
            <Link key={s.n} to={`/quran/${s.n}`} className="card-flat px-3 py-2.5 flex items-center gap-3 hover:border-[var(--gold)] transition">
              <span className="h-8 w-8 shrink-0 grid place-items-center rounded-lg text-[11px] font-extrabold" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}>
                {s.n}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold ink truncate">{s.name}</span>
                <span className="block text-[10px] muted">{s.type} • {s.ayahs} آية</span>
              </span>
              <ChevronLeft size={14} className="muted shrink-0" />
            </Link>
          ))}
        </div>
        {list.length === 0 && <p className="text-center text-xs muted py-8">لا توجد سورة بهذا الاسم.</p>}
      </section>

      <p className="text-center text-[10px] muted flex items-center justify-center gap-1">
        <Sparkles size={11} className="gold" /> النصّ العثماني والتفسير من مصدرٍ موثّق
      </p>
    </div>
  )
}
