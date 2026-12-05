import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sunrise, Crown, Flame, Check, Lock, LogIn, RotateCw, Trophy, Sparkles,
  ArrowRight, Clock, Users, ShieldCheck, X,
} from 'lucide-react'
import { fetchPrayerTimes, getPosition, to12h } from '../api'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import { useLiveShared } from '../lib/useLive'
import { useProfile, awardMission } from '../hooks/useProfile'
import { CoinPill } from '../components/Coin'

const todayKey = () => new Date().toISOString().slice(0, 10)
const BOARD_OPTS = { order: '-days', limit: 30 }

const RULES = [
  'صلِّ الفجر في وقتها بين أذان الفجر وطلوع الشمس، ثم سجّل حضورك هنا.',
  'التسجيل داخل الوقت يمنحك ١٥ نورًا، والتسجيل بعد الوقت يمنحك ٥ أنوار.',
  'كل يومٍ متتابع يزيد رصيدك ويُظهر اسمك أعلى لوحة رجال الفجر.',
  'من أتمّ سبعة أيامٍ متتابعة يُضاف اسمه إلى لوحة الشرف الذهبية.',
]

const REWARDS = [
  { days: 7, label: 'أسبوعٌ كامل', icon: '🌅' },
  { days: 30, label: 'شهرٌ من الفجر', icon: '🌙' },
  { days: 100, label: 'رجل الفجر الذهبي', icon: '🏅' },
]

export default function Fajr() {
  const { profile } = useProfile()
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [log, setLog] = useState({ days: [], streak: 0, total: 0, best: 0 })
  const [prayer, setPrayer] = useState(null)
  const [pErr, setPErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const { data: board } = useLiveShared('fajr_race', BOARD_OPTS)

  useEffect(() => auth.onAuthChange(setUser), [])

  useEffect(() => {
    db.get('fajr_log', 'me')
      .then((l) => l && setLog({ days: l.days || [], streak: l.streak || 0, total: l.total || 0, best: l.best || 0 }))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    let alive = true
    let coords = { lat: 30.0444, lng: 31.2357 }
    try {
      const saved = JSON.parse(localStorage.getItem('athar.loc') || 'null')
      if (saved?.lat) coords = saved
    } catch {
      /* ignore */
    }
    fetchPrayerTimes(coords.lat, coords.lng).then((r) => {
      if (!alive) return
      if (r.ok) setPrayer(r)
      else setPErr(r.error.message)
    })
    return () => {
      alive = false
    }
  }, [])

  const askLocation = async () => {
    try {
      const p = await getPosition()
      localStorage.setItem('athar.loc', JSON.stringify({ ...p, label: 'موقعك الحالي' }))
      const r = await fetchPrayerTimes(p.lat, p.lng)
      if (r.ok) {
        setPrayer(r)
        setPErr('')
      }
    } catch {
      /* keep default */
    }
  }

  const today = todayKey()
  const todayEntry = useMemo(() => (log.days || []).find((d) => d.date === today), [log, today])

  // نافذة "في الوقت": بين الفجر والشروق
  const window_ = useMemo(() => {
    if (!prayer) return null
    const f = prayer.times.find((t) => t.key === 'Fajr')
    const s = prayer.times.find((t) => t.key === 'Sunrise')
    if (!f || !s) return null
    const toMin = (t) => {
      const [h, m] = t.split(':').map(Number)
      return h * 60 + m
    }
    const now = new Date()
    const cur = now.getHours() * 60 + now.getMinutes()
    return {
      fajr: f.time,
      sunrise: s.time,
      beforeFajr: cur < toMin(f.time),
      inWindow: cur >= toMin(f.time) && cur <= toMin(s.time),
    }
  }, [prayer])

  const checkIn = async () => {
    if (busy) return
    if (todayEntry) return
    setBusy(true)
    setErr('')
    const onTime = !!window_?.inWindow
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const last = (log.days || [])[0]
    const continues = last && last.date === yesterday.toISOString().slice(0, 10)
    const streak = continues ? (log.streak || 0) + 1 : 1
    const next = {
      days: [{ date: today, status: onTime ? 'ontime' : 'late', at: new Date().toISOString() }, ...(log.days || [])].slice(0, 400),
      streak,
      total: (log.total || 0) + 1,
      best: Math.max(log.best || 0, streak),
    }
    setLog(next)
    try {
      await db.upsert('fajr_log', next, 'me')
      const reward = onTime ? 15 : 5
      const granted = await awardMission('fajr', reward).catch(() => null)
      const u = auth.getCurrentUser()
      if (u) {
        await db
          .upsertShared(
            'fajr_race',
            {
              name: profile?.name || u.displayName || 'عضو أثر',
              avatar: profile?.avatar || '🌅',
              days: next.total,
              streak: next.streak,
              onTime: (next.days || []).filter((d) => d.status === 'ontime').length,
              lastDate: today,
            },
            u.id,
            { visibleTo: 'public' }
          )
          .catch(() => {})
      }
      setMsg(
        granted?.ok
          ? onTime
            ? `تم التسجيل في وقت الفجر — +${granted.reward} نور`
            : `تم التسجيل — +${granted.reward} نور (بعد الوقت)`
          : 'تم تسجيل حضورك اليوم — ونور اليوم مُنح لك سابقًا.'
      )
      setTimeout(() => setMsg(''), 3200)
    } catch {
      setErr('تعذّر حفظ التسجيل. تحقّق من الاتصال وأعد المحاولة.')
    } finally {
      setBusy(false)
    }
  }

  const signIn = async () => {
    const u = await auth.signIn()
    if (u) setUser(u)
  }

  const sorted = useMemo(() => [...(board || [])].sort((a, b) => (b.days || 0) - (a.days || 0)), [board])
  const myRank = useMemo(() => {
    if (!user) return -1
    return sorted.findIndex((r) => r.id === user.id)
  }, [sorted, user])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[12px]" style={{ border: '1px solid var(--line)' }}>
          <ArrowRight size={14} className="muted" /> الرئيسية
        </Link>
        <Link to="/store"><CoinPill value={profile?.coins || 0} /></Link>
      </div>

      {/* العنوان */}
      <section
        className="fade-up relative overflow-hidden rounded-[1.9rem] p-5 md:p-7"
        style={{
          background: 'linear-gradient(160deg, #10162e 0%, #1d2450 42%, #2c2340 100%)',
          border: '1px solid rgba(212,175,55,.4)',
        }}
      >
        <div className="absolute -left-14 -bottom-16 h-52 w-52 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,210,120,.35), transparent 70%)' }} />
        <div className="absolute right-4 top-3 sparkle-spin">
          <Sparkles size={16} color="#e3be5e" />
        </div>
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] inline-flex items-center gap-1" style={{ color: '#c9b485' }}>
              <Sunrise size={12} /> مسابقة أسبوعية
            </p>
            <h1 className="display text-[1.9rem] md:text-4xl mt-1 leading-tight" style={{ color: '#fdf3d6' }}>رجال الفجر</h1>
            <p className="text-[11px] mt-1 leading-relaxed max-w-[260px]" style={{ color: '#b9ad95' }}>
              من صلّى الفجر في وقتها فهو في ذمّة الله — سجّل حضورك يومًا بيوم واصعد لوحة الشرف.
            </p>
          </div>
          <div className="text-center shrink-0 rounded-2xl px-3 py-2" style={{ background: 'rgba(0,0,0,.28)', border: '1px solid rgba(212,175,55,.3)' }}>
            <p className="text-[9px]" style={{ color: '#c9b485' }}>تتابعك</p>
            <p className="display text-2xl" style={{ color: '#fdf3d6' }}>{log.streak || 0}</p>
            <p className="text-[9px]" style={{ color: '#b9ad95' }}>يوم</p>
          </div>
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-2">
          {[
            ['إجمالي أيامك', log.total || 0],
            ['في الوقت', (log.days || []).filter((d) => d.status === 'ontime').length],
            ['أفضل تتابع', log.best || 0],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl px-2 py-2 text-center" style={{ background: 'rgba(255,255,255,.06)' }}>
              <p className="text-[13px] font-extrabold" style={{ color: '#fdf3d6' }}>{val}</p>
              <p className="text-[9px]" style={{ color: '#b9ad95' }}>{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* أذان اليوم والتسجيل */}
      <section className="fade-up card p-4 space-y-3" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock size={15} className="gold" />
            <h2 className="text-[12px] font-extrabold ink">أذان اليوم</h2>
          </div>
          <button onClick={askLocation} className="text-[10px] gold-deep inline-flex items-center gap-1">
            <RotateCw size={11} /> موقعي
          </button>
        </div>

        {!prayer && !pErr && <div className="shimmer h-14 rounded-xl" />}
        {pErr && <p className="text-[11px] muted leading-relaxed">{pErr}</p>}
        {window_ && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl p-2.5 text-center" style={{ background: 'var(--surface-2)' }}>
              <p className="text-[9px] muted">الفجر</p>
              <p className="text-[14px] font-extrabold gold-deep" dir="ltr">{to12h(window_.fajr)}</p>
            </div>
            <div className="rounded-xl p-2.5 text-center" style={{ background: 'var(--surface-2)' }}>
              <p className="text-[9px] muted">الشروق</p>
              <p className="text-[14px] font-extrabold ink" dir="ltr">{to12h(window_.sunrise)}</p>
            </div>
          </div>
        )}

        {todayEntry ? (
          <div className="rounded-2xl p-3 flex items-center gap-2" style={{ background: 'var(--gold-soft)', border: '1px solid var(--gold)' }}>
            <Check size={15} className="gold-deep" />
            <p className="text-[11px] ink leading-relaxed flex-1">
              سجّلت اليوم — {todayEntry.status === 'ontime' ? 'في وقت الفجر، تقبّل الله' : 'بعد الوقت'}.
            </p>
          </div>
        ) : (
          <button onClick={checkIn} disabled={busy} className="btn-gold w-full py-3 text-[13px] inline-flex items-center justify-center gap-2 disabled:opacity-60">
            <Sunrise size={15} /> {busy ? 'جارٍ التسجيل…' : 'سجّل حضور فجر اليوم'}
          </button>
        )}

        {!loading && !todayEntry && window_ && !window_.inWindow && (
          <p className="text-[10px] muted leading-relaxed">
            {window_.beforeFajr
              ? 'لم يدخل وقت الفجر بعد — يمكنك التسجيل بعد الأذان لتحصل على النور الكامل.'
              : 'انتهى وقت الفجر اليوم؛ التسجيل الآن يُحسب بعد الوقت.'}
          </p>
        )}
        {msg && <p className="text-[11px] gold-deep font-bold">{msg}</p>}
        {err && (
          <div className="flex items-start gap-2">
            <p className="text-[11px] flex-1" style={{ color: '#c0392b' }}>{err}</p>
            <button onClick={() => setErr('')}><X size={13} className="muted" /></button>
          </div>
        )}
      </section>

      {/* لوحة الشرف */}
      <section className="fade-up card p-4" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Trophy size={15} className="gold" />
            <h2 className="text-[12px] font-extrabold ink">لوحة رجال الفجر</h2>
          </div>
          <span className="text-[10px] muted">{sorted.length} مشارك</span>
        </div>

        {!user && (
          <button onClick={signIn} className="w-full rounded-2xl p-3 mb-2 flex items-center gap-2 text-right" style={{ background: 'var(--surface-2)', border: '1px dashed var(--gold)' }}>
            <LogIn size={14} className="gold" />
            <span className="text-[11px] ink flex-1">سجّل دخولك ليظهر اسمك في اللوحة مع بقية الإخوة</span>
          </button>
        )}

        {sorted.length === 0 && (
          <div className="text-center py-6">
            <Users size={22} className="gold mx-auto mb-2" />
            <p className="text-[11px] muted leading-relaxed">لا أحد على اللوحة بعد — كن أول رجال الفجر.</p>
          </div>
        )}

        <div className="space-y-1.5">
          {sorted.map((r, i) => {
            const mine = user && r.id === user.id
            return (
              <div
                key={r.id}
                className="flex items-center gap-3 p-2.5 rounded-2xl"
                style={{
                  background: mine ? 'var(--gold-soft)' : i < 3 ? 'var(--surface-2)' : 'transparent',
                  border: `1px solid ${mine ? 'var(--gold)' : 'var(--line)'}`,
                }}
              >
                <span
                  className="h-9 w-9 shrink-0 grid place-items-center rounded-full text-[12px] font-extrabold"
                  style={{
                    background: i === 0 ? 'linear-gradient(135deg, var(--gold), var(--gold-deep))' : 'var(--surface)',
                    color: i === 0 ? '#1e1408' : 'var(--gold-deep)',
                    border: '1px solid var(--line)',
                  }}
                >
                  {i === 0 ? <Crown size={15} /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-bold ink truncate">{r.avatar} {r.name || 'عضو'} {mine && <span className="text-[9px] gold-deep">(أنت)</span>}</p>
                  <p className="text-[9px] muted inline-flex items-center gap-1">
                    <Flame size={9} /> {r.streak || 0} متتابع • {r.onTime || 0} في الوقت
                  </p>
                </div>
                <span className="text-[13px] font-extrabold gold-deep tabular-nums">{r.days || 0}</span>
              </div>
            )
          })}
        </div>

        {myRank === -1 && user && todayEntry && (
          <p className="text-[10px] muted mt-2">سيظهر اسمك في اللوحة بعد أول تسجيلٍ متزامن مع الاتصال.</p>
        )}
      </section>

      {/* الجوائز */}
      <section className="fade-up grid grid-cols-1 sm:grid-cols-3 gap-3" style={{ animationDelay: '140ms' }}>
        {REWARDS.map((r) => {
          const done = (log.best || 0) >= r.days
          return (
            <div key={r.days} className="card p-4 text-center" style={done ? { borderColor: 'var(--gold)' } : undefined}>
              <div className="text-2xl">{r.icon}</div>
              <p className="text-[12px] font-extrabold ink mt-1">{r.label}</p>
              <p className="text-[10px] muted">{r.days} يومًا متتابعة</p>
              <p className="text-[10px] mt-1" style={{ color: done ? 'var(--gold-deep)' : 'var(--muted)' }}>
                {done ? '✓ أُنجز' : `${Math.max(0, r.days - (log.best || 0))} يومًا للوصول`}
              </p>
            </div>
          )
        })}
      </section>

      {/* القواعد */}
      <section className="fade-up card p-4" style={{ animationDelay: '180ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck size={15} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">قواعد المسابقة</h2>
        </div>
        <ul className="space-y-1.5">
          {RULES.map((r) => (
            <li key={r} className="text-[11px] muted leading-relaxed flex gap-2">
              <span className="gold mt-0.5">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
        <p className="text-[10px] muted mt-3 leading-relaxed inline-flex items-start gap-1.5">
          <Lock size={11} className="gold shrink-0 mt-0.5" />
          التسجيل أمانةٌ بينك وبين ربك؛ التطبيق يسجّل الوقت فقط ولا يتحقق من الصلاة نفسها.
        </p>
      </section>

      <p className="text-center text-[10px] muted">﴿ وَقُرْآنَ الْفَجْرِ إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا ﴾</p>
    </div>
  )
}
