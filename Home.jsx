import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MapPin, RotateCw, ChevronLeft, BookOpen, Sparkles, Baby, Wrench, Users,
  Sunrise, Moon, PlayCircle, Flame, Target, ShoppingBag, Headphones, Lock, Bell,
} from 'lucide-react'
import { db } from '../lib/db'
import { fetchPrayerTimes, getPosition, hijriToday, to12h } from '../api'
import { useProfile, awardMission } from '../hooks/useProfile'
import { CoinPill } from '../components/Coin'
import { MISSIONS } from '../data/store'

const VERSES = [
  { text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', ref: 'الرعد ٢٨' },
  { text: 'وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا', ref: 'الطلاق ٢' },
  { text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', ref: 'الشرح ٥' },
  { text: 'وَقُلْ رَبِّ زِدْنِي عِلْمًا', ref: 'طه ١١٤' },
  { text: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ', ref: 'البقرة ١٥٢' },
  { text: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنْتُمْ', ref: 'الحديد ٤' },
]

const QUICK = [
  { to: '/quran', label: 'المصحف', icon: BookOpen, desc: 'تلاوة وتفسير' },
  { to: '/radio', label: 'إذاعة القرآن', icon: Headphones, desc: 'بثّ من القاهرة' },
  { to: '/fajr', label: 'رجال الفجر', icon: Sunrise, desc: 'مسابقة يومية' },
  { to: '/store', label: 'المتجر', icon: ShoppingBag, desc: 'أشكال بالأنوار' },
  { to: '/tools/tasbih', label: 'السبحة', icon: Sparkles, desc: 'عدّاد التسبيح' },
  { to: '/tools/adhkar', label: 'الأذكار', icon: Sunrise, desc: 'صباح ومساء' },
  { to: '/community', label: 'المجتمع', icon: Users, desc: 'أصدقاء ومدونة' },
  { to: '/kids', label: 'ركن الصغار', icon: Baby, desc: 'تعلّمٌ ممتع' },
  { to: '/tools/qibla', label: 'القبلة', icon: Wrench, desc: 'اتجاه ومواقيت' },
]

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'وطابَ سُحورُ قلبك'
  if (h < 12) return 'صباحُ النور'
  if (h < 16) return 'طِبتَ ظُهرًا'
  if (h < 19) return 'مساءُ الخير'
  return 'مساءُ الذكر'
}

function useCountdown(targetMinutes) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  if (targetMinutes == null) return ''
  const cur = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60
  let diff = targetMinutes - cur
  if (diff < 0) diff += 24 * 60
  const total = Math.round(diff * 60)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h > 0 ? h + ':' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function Home() {
  const { profile } = useProfile()
  const [resume, setResume] = useState(null)
  const [loc, setLoc] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('athar.loc') || 'null')
    } catch {
      return null
    }
  })
  const [prayer, setPrayer] = useState(null)
  const [pErr, setPErr] = useState(null)
  const [loadingP, setLoadingP] = useState(true)
  const [werd, setWerd] = useState(null)
  const [locBusy, setLocBusy] = useState(false)
  const [tick, setTick] = useState(0)

  const coords = loc || { lat: 30.0444, lng: 31.2357, label: 'القاهرة — موقع افتراضي' }

  const verse = useMemo(() => {
    const day = Math.floor(Date.now() / 86400000)
    return VERSES[day % VERSES.length]
  }, [])

  useEffect(() => {
    db.get('resume', 'me').then(setResume).catch(() => {})
    db.get('werd', 'me')
      .then((w) => {
        if (!w) return setWerd({ target: 4, unit: 'صفحات', done: 0, date: new Date().toISOString().slice(0, 10) })
        const today = new Date().toISOString().slice(0, 10)
        const fresh = w.date === today ? w : { ...w, done: 0, date: today }
        setWerd(fresh)
        if (w.date !== today) db.upsert('werd', { done: 0, date: today }, 'me')
      })
      .catch(() => setWerd({ target: 4, unit: 'صفحات', done: 0 }))
  }, [])

  useEffect(() => {
    let alive = true
    setLoadingP(true)
    fetchPrayerTimes(coords.lat, coords.lng).then((r) => {
      if (!alive) return
      if (r.ok) {
        setPrayer(r)
        setPErr(null)
      } else setPErr(r.error.message)
      setLoadingP(false)
    })
    return () => {
      alive = false
    }
  }, [coords.lat, coords.lng, tick])

  const askLocation = async () => {
    setLocBusy(true)
    try {
      const p = await getPosition()
      const next = { ...p, label: 'موقعك الحالي' }
      localStorage.setItem('athar.loc', JSON.stringify(next))
      setLoc(next)
    } catch {
      setLocBusy(false)
    } finally {
      setLocBusy(false)
    }
  }

  const nextPrayer = useMemo(() => {
    if (!prayer) return null
    const now = new Date()
    const cur = now.getHours() * 60 + now.getMinutes()
    const list = prayer.times.filter((t) => t.key !== 'Sunrise')
    for (const t of list) {
      const [h, m] = t.time.split(':').map(Number)
      if (h * 60 + m > cur) return { ...t, minutes: h * 60 + m }
    }
    const first = list[0]
    const [h, m] = first.time.split(':').map(Number)
    return { ...first, minutes: h * 60 + m }
  }, [prayer])

  const countdown = useCountdown(nextPrayer ? nextPrayer.minutes : null)
  const missionsDone = profile?.missions?.date === new Date().toISOString().slice(0, 10) ? profile.missions.done || {} : {}
  const pct = werd ? Math.min(100, Math.round(((werd.done || 0) / (werd.target || 1)) * 100)) : 0

  const bumpWerd = async () => {
    const next = { ...werd, done: (werd.done || 0) + 1, date: new Date().toISOString().slice(0, 10) }
    setWerd(next)
    await db.upsert('werd', { done: next.done, date: next.date }, 'me').catch(() => {})
    if (next.done >= (next.target || 1)) awardMission('werd').catch(() => {})
  }

  return (
    <div className="space-y-4 md:space-y-5">
      {/* Hero */}
      <section className="fade-up relative overflow-hidden rounded-[1.75rem] p-5 md:p-7" style={{ background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-2) 100%)', border: '1px solid var(--line)' }}>
        <div className="absolute -left-16 -top-20 h-52 w-52 rounded-full floaty" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.30), transparent 70%)' }} />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-xs muted">{greeting()}{profile?.name ? `، ${profile.name}` : ''}</p>
            <h1 className="display text-[2.1rem] md:text-4xl mt-0.5 gold-text leading-[1.25]">أثر</h1>
            <p className="text-[11px] muted mt-1">مساحةٌ أنيقة للقرآن والذكر والورد اليومي</p>
          </div>
          <div className="text-left shrink-0">
            <div className="flex items-center gap-1 text-[11px] gold-deep font-bold justify-end">
              <Flame size={13} /> {profile?.streak || 1} يوم
            </div>
            <p className="text-[10px] muted mt-1 max-w-[110px] leading-relaxed">{prayer?.hijri || hijriToday()}</p>
            <Link to="/store" className="mt-1.5 inline-flex"><CoinPill value={profile?.coins || 0} /></Link>
          </div>
        </div>
        <div className="relative mt-4 rounded-2xl px-4 py-3" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
          <p className="quran text-[1.15rem] md:text-xl leading-[2] ink text-center">{verse.text}</p>
          <p className="text-[10px] gold-deep text-center mt-1">﴿ {verse.ref} ﴾</p>
        </div>
      </section>
      {/* Resume */}
      {resume && (
        <Link to={resume.href || '/quran'} className="fade-up block card p-4 flex items-center gap-3" style={{ animationDelay: '60ms' }}>
          <span className="h-11 w-11 shrink-0 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}>
            <PlayCircle size={20} className="gold" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] muted">استئناف من حيث توقفت</p>
            <p className="text-sm font-bold ink truncate">{resume.label}</p>
          </div>
          <ChevronLeft size={18} className="gold" />
        </Link>
      )}

      {/* استمع للمنشاوي */}
      <Link
        to="/quran/1?ayah=1"
        className="fade-up relative overflow-hidden rounded-[1.5rem] p-4 flex items-center gap-3"
        style={{ background: 'linear-gradient(135deg, #1f1708 0%, #3a2a0c 55%, #1a1306 100%)', border: '1px solid rgba(212,175,55,.45)', animationDelay: '80ms' }}
      >
        <span className="absolute -right-10 -top-12 h-36 w-36 rounded-full floaty" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.35), transparent 70%)' }} />
        <span className="relative h-11 w-11 shrink-0 grid place-items-center rounded-full" style={{ background: 'linear-gradient(145deg,#f7e7a8,#d4af37 45%,#a97708)' }}>
          <Headphones size={18} color="#2a1c04" />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block text-[10px]" style={{ color: '#e3be5e' }}>الطبقة الذهبية</span>
          <span className="block text-[13px] font-extrabold truncate" style={{ color: '#fbf1d4' }}>استمع إلى المنشاوي</span>
          <span className="block text-[10px]" style={{ color: '#c9b485' }}>ترتيلٌ آية بآية وتقليب صفحاتٍ واقعي</span>
        </span>
        <PlayCircle size={18} style={{ color: '#e3be5e' }} />
      </Link>

      {/* مهام اليوم */}
      <section className="fade-up card p-4" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold ink inline-flex items-center gap-1.5"><Sparkles size={14} className="gold" /> مهام اليوم</h2>
          <Link to="/store" className="text-[11px] gold-deep">المتجر</Link>
        </div>
        <div className="flex gap-2 overflow-x-auto scroll-slim pb-1">
          {MISSIONS.map((m) => {
            const done = missionsDone[m.id]
            return (
              <Link
                key={m.id}
                to={m.to}
                className="shrink-0 w-[132px] p-3 rounded-2xl text-right"
                style={{ background: done ? 'var(--gold-soft)' : 'var(--surface-2)', border: `1px solid ${done ? 'var(--gold)' : 'var(--line)'}` }}
              >
                <span className="flex items-center justify-between">
                  <span className="text-[15px]">{done ? '✅' : '🔸'}</span>
                  <span className="text-[10px] font-extrabold" style={{ color: 'var(--gold-deep)' }}>+{m.reward}</span>
                </span>
                <span className="block text-[11px] font-bold ink mt-1 leading-tight">{m.label}</span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Prayer */}
      <section className="fade-up card p-5" style={{ animationDelay: '140ms' }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold ink">مواقيت الصلاة</h2>
          <div className="flex items-center gap-1.5">
            <Link to="/reminders" className="flex items-center gap-1 text-[11px] chip px-2.5 py-1">
              <Bell size={12} className="gold" /> تذكير
            </Link>
            <button onClick={askLocation} className="flex items-center gap-1 text-[11px] gold-deep chip px-2.5 py-1" style={{ borderColor: 'var(--line)' }}>
              <MapPin size={12} /> {coords.label.length > 18 ? 'موقعي' : coords.label}
            </button>
          </div>
        </div>

        {loadingP && !prayer && (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => <div key={i} className="shimmer h-10 rounded-xl" />)}
          </div>
        )}

        {pErr && !prayer && (
          <div className="card-tint p-4 text-center">
            <p className="text-xs muted leading-relaxed">{pErr}</p>
            <button onClick={() => setTick((t) => t + 1)} className="btn-ghost mt-2 px-3 py-1.5 text-[11px] inline-flex items-center gap-1">
              <RotateCw size={12} /> إعادة المحاولة
            </button>
          </div>
        )}

        {prayer && (
          <>
            <div className="rounded-2xl p-4 flex items-center justify-between" style={{ background: 'var(--surface-2)' }}>
              <div>
                <p className="text-[11px] muted">الصلاة القادمة</p>
                <p className="text-lg font-extrabold gold-deep">{nextPrayer?.name}</p>
                <p className="text-[11px] muted">{to12h(nextPrayer?.time)}</p>
              </div>
              <div className="text-left">
                <p className="text-[11px] muted">بعد</p>
                <p className="display text-2xl gold-text tabular-nums" dir="ltr">{countdown}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-3">
              {prayer.times.map((t) => (
                <div key={t.key} className="card-flat px-2 py-2.5 text-center">
                  <p className="text-[10px] muted">{t.name}</p>
                  <p className="text-[12px] font-bold ink tabular-nums" dir="ltr">{t.time}</p>
                </div>
              ))}
            </div>
            <button onClick={askLocation} disabled={locBusy} className="mt-3 w-full text-[11px] muted flex items-center justify-center gap-1 py-1">
              <RotateCw size={11} className={locBusy ? 'animate-spin' : ''} />
              {locBusy ? 'جارٍ تحديد الموقع…' : 'تحديث الموقع والمواقيت'}
            </button>
          </>
        )}
      </section>

      {/* Werd */}
      <section className="fade-up card p-5" style={{ animationDelay: '160ms' }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target size={15} className="gold" />
            <h2 className="text-sm font-bold ink">الورد اليومي</h2>
          </div>
          <Link to="/quran" className="text-[11px] gold-deep">تعديل الورد</Link>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 grid place-items-center rounded-full" style={{ background: `conic-gradient(var(--gold) ${pct * 3.6}deg, var(--surface-2) 0deg)` }}>
            <div className="h-[52px] w-[52px] rounded-full grid place-items-center" style={{ background: 'var(--surface)' }}>
              <span className="text-xs font-extrabold ink">{pct}%</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-sm ink font-bold">{werd?.done || 0} من {werd?.target || 4} {werd?.unit || 'صفحات'}</p>
            <p className="text-[11px] muted mt-0.5">﴿ أَحَبُّ الأعمالِ إلى اللهِ أَدْوَمُها وإن قَلَّ ﴾</p>
            <div className="flex gap-2 mt-2">
              <button onClick={bumpWerd} className="btn-gold px-4 py-1.5 text-[12px]">+ أتممتُ جزءًا</button>
              <Link to="/quran" className="btn-ghost px-3 py-1.5 text-[12px]">اقرأ الآن</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quick */}
      <section className="fade-up grid grid-cols-2 md:grid-cols-3 gap-3" style={{ animationDelay: '210ms' }}>
        {QUICK.map(({ to, label, icon: Icon, desc }) => (
          <Link key={to} to={to} className="card p-4 flex flex-col gap-2 hover:shadow-lg transition">
            <span className="h-10 w-10 grid place-items-center rounded-xl" style={{ background: 'var(--gold-soft)' }}>
              <Icon size={18} className="gold" />
            </span>
            <span className="text-sm font-bold ink">{label}</span>
            <span className="text-[10px] muted">{desc}</span>
          </Link>
        ))}
      </section>

      {/* Night tip */}
      <section className="fade-up card-tint p-4 flex items-center gap-3" style={{ animationDelay: '260ms' }}>
        <Moon size={18} className="gold shrink-0" />
        <p className="text-[11px] muted leading-relaxed">
          فعّل <span className="gold-deep font-bold">الوضع الليلي الدافئ</span> من أعلى الشاشة لقراءةٍ مريحة للعين ليلًا.
        </p>
      </section>

      <footer className="text-center pt-4 pb-2">
        <p className="text-[11px] muted">
          تمت بواسطه{' '}
          <a href="https://wa.me/201064477513" target="_blank" rel="noreferrer" className="glow-name font-extrabold">
            mohamed barka
          </a>
        </p>
      </footer>
    </div>
  )
}
