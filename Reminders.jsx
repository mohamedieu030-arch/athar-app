import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell, BellOff, ArrowRight, MapPin, RotateCw, Check, Volume2, ShieldCheck,
  Smartphone, Send, X, Sparkles, Clock,
} from 'lucide-react'
import { fetchPrayerTimes, getPosition, to12h } from '../api'
import { push } from '../lib/push'
import { JOBS_KEY, REFRESH_KEY, readPrefs, writePrefs } from '../hooks/useAutoReminders'

const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
const NAMES = { Fajr: 'الفجر', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' }
const OFFSETS = [
  { v: 0, label: 'عند الأذان' },
  { v: 10, label: 'قبل ١٠ دقائق' },
  { v: 20, label: 'قبل ٢٠ دقيقة' },
]
const SOUNDS = [
  { id: 'adhan-alafasy', label: 'أذان — العفاسي' },
  { id: 'adhan-fakhry', label: 'أذان — الفاخري' },
  { id: 'adhan', label: 'أذان (افتراضي)' },
  { id: 'adhan-turkish', label: 'أذان — تركي' },
  { id: 'chime', label: 'نغمة هادئة' },
  { id: 'bell', label: 'جرس' },
]

const DAYS_AHEAD = 3

export default function Reminders() {
  const [loc, setLoc] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('athar.loc') || 'null') || { lat: 30.0444, lng: 31.2357, label: 'القاهرة — موقع افتراضي' }
    } catch {
      return { lat: 30.0444, lng: 31.2357, label: 'القاهرة' }
    }
  })
  const [today, setToday] = useState(null)
  const [selected, setSelected] = useState(() => (Array.isArray(readPrefs()?.prayers) && readPrefs().prayers.length ? readPrefs().prayers : PRAYERS))
  const [offset, setOffset] = useState(() => Number(readPrefs()?.offset) || 0)
  const [sound, setSound] = useState(() => readPrefs()?.sound || 'adhan-alafasy')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [jobs, setJobs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(JOBS_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [loadingTimes, setLoadingTimes] = useState(true)

  const diag = useMemo(() => {
    try {
      const d = push.diagnose()
      return d || { canSchedule: true, supported: true, installed: false, permission: 'default', hint: '' }
    } catch {
      return { canSchedule: true, supported: true, installed: false, permission: 'default', hint: '' }
    }
  }, [])

  useEffect(() => {
    let alive = true
    setLoadingTimes(true)
    fetchPrayerTimes(loc.lat, loc.lng).then((r) => {
      if (!alive) return
      if (r.ok) setToday(r)
      else setErr(r.error.message)
      setLoadingTimes(false)
    })
    return () => {
      alive = false
    }
  }, [loc.lat, loc.lng])

  const askLocation = async () => {
    setErr('')
    try {
      const p = await getPosition()
      const next = { ...p, label: 'موقعك الحالي' }
      localStorage.setItem('athar.loc', JSON.stringify(next))
      setLoc(next)
    } catch {
      setErr('لم نتمكن من قراءة موقعك. تأكد من السماح بالوصول إلى الموقع.')
    }
  }

  const togglePrayer = (key) => {
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]))
  }

  const buildJobs = async () => {
    const list = []
    for (let d = 0; d < DAYS_AHEAD; d++) {
      const date = new Date()
      date.setDate(date.getDate() + d)
      const r = await fetchPrayerTimes(loc.lat, loc.lng, date)
      if (!r.ok) continue
      for (const key of selected) {
        const t = r.times.find((x) => x.key === key)
        if (!t) continue
        const [h, m] = t.time.split(':').map(Number)
        const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0)
        if (offset > 0) at.setMinutes(at.getMinutes() - offset)
        if (at.getTime() <= Date.now() + 60000) continue
        list.push({
          at,
          title: offset > 0 ? `صلاة ${NAMES[key]} بعد ${offset} دقيقة` : `حان وقت صلاة ${NAMES[key]}`,
          body: offset > 0 ? `${to12h(t.time)} — استعد للصلاة 🤲` : `${to12h(t.time)} — الله أكبر، حيَّ على الصلاة`,
        })
      }
    }
    return list
  }

  const enable = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    setMsg('')
    try {
      if (!diag.canSchedule) {
        setErr(diag.hint || 'الإشعارات تحتاج تثبيت التطبيق على الشاشة الرئيسية أولًا.')
        setBusy(false)
        return
      }
      const perm = await push.requestPermission()
      if (perm !== 'granted') {
        setErr('لم يُسمح بالإشعارات. يمكنك تفعيلها من إعدادات المتصفح أو الهاتف.')
        setBusy(false)
        return
      }
      await push.subscribe()

      // إلغاء التذكيرات السابقة ثم بناء تذكيرات جديدة
      for (const id of jobs) await push.cancelSchedule(id).catch(() => {})
      const plan = await buildJobs()
      if (plan.length === 0) {
        setErr('لا مواقيت قادمة لإنشاء تذكير — تحقّق من الموقع أو اختر صلوات أخرى.')
        setJobs([])
        localStorage.setItem(JOBS_KEY, '[]')
        setBusy(false)
        return
      }
      const ids = []
      for (const j of plan) {
        const r = await push.schedule({ at: j.at, title: j.title, body: j.body, url: '#/', sound })
        if (r?.id) ids.push(r.id)
      }
      setJobs(ids)
      localStorage.setItem(JOBS_KEY, JSON.stringify(ids))
      localStorage.setItem(REFRESH_KEY, String(Date.now()))
      writePrefs({ enabled: true, prayers: selected, offset, sound })
      setMsg(`تم تفعيل ${ids.length} تذكيرًا للأيام القادمة بصوت ${SOUNDS.find((s) => s.id === sound)?.label || 'الأذان'}`)
    } catch {
      setErr('تعذّر تفعيل التذكيرات الآن. أعد المحاولة بعد قليل.')
    } finally {
      setBusy(false)
    }
  }

  const disable = async () => {
    setBusy(true)
    for (const id of jobs) await push.cancelSchedule(id).catch(() => {})
    setJobs([])
    localStorage.setItem(JOBS_KEY, '[]')
    writePrefs({ ...(readPrefs() || {}), enabled: false, prayers: selected, offset, sound })
    setMsg('تم إيقاف كل تذكيرات الصلوات.')
    setBusy(false)
  }

  const test = async () => {
    setErr('')
    try {
      const perm = await push.requestPermission()
      if (perm !== 'granted') return setErr('لم يُسمح بالإشعارات بعد.')
      await push.subscribe()
      const r = await push.send(null, { title: 'أثر — تجربة إشعار', body: 'هكذا سيصلك تذكير الصلاة.', url: '#/' })
      setMsg(r?.sent ? 'أُرسل الإشعار — تحقّق من شريط الإشعارات.' : 'لم يصل الإشعار. تأكد من تثبيت التطبيق على الشاشة الرئيسية.')
    } catch {
      setErr('تعذّر إرسال الإشعار التجريبي.')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/tools" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[12px]" style={{ border: '1px solid var(--line)' }}>
          <ArrowRight size={14} className="muted" /> الأدوات
        </Link>
        <span className="text-[10px] muted">{jobs.length > 0 ? `${jobs.length} تذكيرًا مفعّلًا` : 'لا تذكيرات'}</span>
      </div>

      <header className="fade-up">
        <h1 className="display text-3xl md:text-4xl ink">تذكير الصلوات</h1>
        <p className="text-[11px] muted mt-1">حسب موقعك — تذكيرًا يعمل والتطبيق مغلق</p>
      </header>

      {/* الموقع */}
      <section className="fade-up card p-4 flex items-center gap-3" style={{ animationDelay: '40ms' }}>
        <span className="h-10 w-10 shrink-0 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}>
          <MapPin size={17} className="gold" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold ink truncate">{loc.label || 'موقعي'}</p>
          <p className="text-[10px] muted">تُحسب المواقيت على إحداثيات هذا الموقع</p>
        </div>
        <button onClick={askLocation} className="btn-ghost px-3 py-2 text-[11px] inline-flex items-center gap-1">
          <RotateCw size={12} /> تحديث
        </button>
      </section>

      {/* مواقيت اليوم */}
      <section className="fade-up card p-4" style={{ animationDelay: '70ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <Clock size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">مواقيت اليوم</h2>
        </div>
        {loadingTimes && <div className="shimmer h-12 rounded-xl" />}
        {!loadingTimes && today && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {today.times.map((t) => (
              <div key={t.key} className="rounded-xl px-2 py-2 text-center" style={{ background: 'var(--surface-2)' }}>
                <p className="text-[9px] muted">{t.name}</p>
                <p className="text-[11px] font-bold ink tabular-nums" dir="ltr">{t.time}</p>
              </div>
            ))}
          </div>
        )}
        {!loadingTimes && !today && <p className="text-[11px] muted">تعذّر جلب المواقيت الآن.</p>}
      </section>

      {/* الإعداد */}
      <section className="fade-up card p-4 space-y-3" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center gap-2">
          <Bell size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">اختر الصلوات</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRAYERS.map((k) => {
            const on = selected.includes(k)
            return (
              <button key={k} onClick={() => togglePrayer(k)} className={`chip px-3 py-2 text-[11px] inline-flex items-center gap-1 ${on ? 'chip-on' : ''}`}>
                {on && <Check size={11} />} {NAMES[k]}
              </button>
            )
          })}
        </div>

        <div>
          <p className="text-[11px] muted mb-1.5">وقت التذكير</p>
          <div className="flex flex-wrap gap-2">
            {OFFSETS.map((o) => (
              <button key={o.v} onClick={() => setOffset(o.v)} className={`chip px-3 py-2 text-[11px] ${offset === o.v ? 'chip-on' : ''}`}>
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] muted mb-1.5 inline-flex items-center gap-1"><Volume2 size={11} /> صوت الأذان</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SOUNDS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSound(s.id)}
                className="px-2.5 py-2 rounded-xl text-[11px] text-right"
                style={{
                  background: sound === s.id ? 'var(--gold-soft)' : 'var(--surface-2)',
                  border: `1px solid ${sound === s.id ? 'var(--gold)' : 'var(--line)'}`,
                  color: sound === s.id ? 'var(--gold-deep)' : 'var(--muted)',
                  fontWeight: sound === s.id ? 700 : 400,
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="text-[9px] muted mt-1.5 leading-relaxed">
            الصوت المختار يُسمع في نسخة التطبيق على Google Play وApp Store. في النسخة العادية (المتصفح) يصلك الإشعار بنغمة الهاتف الافتراضية.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button onClick={enable} disabled={busy} className="btn-gold px-4 py-2.5 text-[12px] inline-flex items-center gap-1.5 disabled:opacity-60">
            <Bell size={13} /> {busy ? 'جارٍ التفعيل…' : jobs.length ? 'تحديث التذكيرات' : 'تفعيل التذكيرات'}
          </button>
          {jobs.length > 0 && (
            <button onClick={disable} disabled={busy} className="btn-ghost px-4 py-2.5 text-[12px] inline-flex items-center gap-1.5">
              <BellOff size={13} /> إيقاف
            </button>
          )}
          <button onClick={test} className="btn-ghost px-4 py-2.5 text-[12px] inline-flex items-center gap-1.5">
            <Send size={12} className="gold" /> إشعار تجريبي
          </button>
        </div>

        {msg && (
          <p className="text-[11px] font-bold inline-flex items-center gap-1.5" style={{ color: 'var(--gold-deep)' }}>
            <Check size={13} /> {msg}
          </p>
        )}
        {err && (
          <div className="flex items-start gap-2">
            <p className="text-[11px] flex-1 leading-relaxed" style={{ color: '#c0392b' }}>{err}</p>
            <button onClick={() => setErr('')}><X size={13} className="muted" /></button>
          </div>
        )}
      </section>

      {/* حالة الإشعارات */}
      <section className="fade-up card p-4" style={{ animationDelay: '140ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">حالة الإشعارات على جهازك</h2>
        </div>
        <div className="space-y-1.5">
          {[
            ['مدعومة في هذا المتصفح', diag.supported],
            ['التطبيق مثبّت على الشاشة الرئيسية', diag.installed],
            ['الإذن ممنوح', diag.permission === 'granted'],
          ].map(([label, ok]) => (
            <div key={label} className="flex items-center justify-between py-1">
              <span className="text-[11px] muted">{label}</span>
              <span className="text-[11px] font-bold" style={{ color: ok ? 'var(--gold-deep)' : 'var(--muted)' }}>{ok ? '✓ نعم' : '— لا'}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
          <button
            onClick={async () => {
              setErr('')
              try {
                const p = await push.requestPermission()
                setMsg(p === 'granted' ? 'تم السماح بالإشعارات. فعّل التذكيرات الآن.' : '')
                if (p !== 'granted') setErr('لم يُسمح بالإشعارات — افتحها من إعدادات المتصفح أو الهاتف.')
              } catch {
                setErr('تعذّر طلب إذن الإشعارات.')
              }
            }}
            className="btn-ghost px-3 py-2 text-[11px] inline-flex items-center justify-center gap-1.5"
          >
            <Bell size={12} className="gold" /> طلب إذن الإشعارات
          </button>
          <button onClick={askLocation} className="btn-ghost px-3 py-2 text-[11px] inline-flex items-center justify-center gap-1.5">
            <MapPin size={12} className="gold" /> طلب إذن الموقع
          </button>
        </div>
        {diag.hint && (
          <p className="text-[10px] muted mt-2 leading-relaxed inline-flex items-start gap-1.5">
            <Smartphone size={11} className="gold shrink-0 mt-0.5" /> {diag.hint}
          </p>
        )}
        <p className="text-[10px] muted mt-2 leading-relaxed">
          الإشعارات تعمل على النسخة المنشورة من التطبيق بعد تثبيتها على الشاشة الرئيسية (آيفون: مشاركة ← إضافة إلى الشاشة الرئيسية). لا تُختبَر داخل معاينة المحرّر.
        </p>
      </section>

      <p className="text-center text-[10px] muted inline-flex items-center justify-center gap-1 w-full">
        <Sparkles size={11} className="gold" /> تُحدَّث المواقيت بحسب موقعك، والتذكيرات تُجدَّد كلما فتحت التطبيق
      </p>
    </div>
  )
}
