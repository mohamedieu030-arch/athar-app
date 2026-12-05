import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, MapPin, RotateCw, CalendarDays, ArrowLeftRight } from 'lucide-react'
import { getPosition, qiblaBearing, hijriToday } from '../api'

const AR_MONTHS = ['محرّم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة']

function hijriParts(date) {
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
  const p = fmt.formatToParts(date)
  const get = (k) => Number(p.find((x) => x.type === k)?.value || 0)
  return { y: get('year'), m: get('month'), d: get('day') }
}

function hijriToGregorian(y, m, d) {
  const epoch = Date.UTC(622, 6, 19)
  const approx = epoch + ((y - 1) * 354.367 + (m - 1) * 29.53 + (d - 1)) * 86400000
  for (let off = 0; off <= 90; off++) {
    for (const sign of [1, -1]) {
      if (off === 0 && sign === -1) continue
      const ts = approx + sign * off * 86400000
      const hp = hijriParts(new Date(ts))
      if (hp.y === y && hp.m === m && hp.d === d) return new Date(ts)
    }
  }
  return null
}

export default function Qibla() {
  const [loc, setLoc] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('athar.loc') || 'null')
    } catch {
      return null
    }
  })
  const [heading, setHeading] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const [gDate, setGDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [hY, setHY] = useState(() => hijriParts(new Date()).y)
  const [hM, setHM] = useState(() => hijriParts(new Date()).m)
  const [hD, setHD] = useState(() => hijriParts(new Date()).d)

  const coords = loc || { lat: 30.0444, lng: 31.2357, label: 'القاهرة — افتراضي' }
  const bearing = qiblaBearing(coords.lat, coords.lng)

  useEffect(() => {
    const handler = (e) => {
      if (e.webkitCompassHeading != null) setHeading(e.webkitCompassHeading)
      else if (e.alpha != null) setHeading(360 - e.alpha)
    }
    if (window.DeviceOrientationEvent) window.addEventListener('deviceorientation', handler, true)
    return () => window.removeEventListener('deviceorientation', handler, true)
  }, [])

  const ask = async () => {
    setBusy(true)
    setError('')
    try {
      const p = await getPosition()
      const next = { ...p, label: 'موقعك الحالي' }
      localStorage.setItem('athar.loc', JSON.stringify(next))
      setLoc(next)
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
        try {
          await DeviceOrientationEvent.requestPermission()
        } catch {
          /* denied */
        }
      }
    } catch {
      setError('لم نتمكن من قراءة موقعك. اسمح بالوصول إلى الموقع من إعدادات المتصفح ثم أعد المحاولة.')
    } finally {
      setBusy(false)
    }
  }

  const needle = heading == null ? bearing : (bearing - heading + 360) % 360
  const gToH = gDate ? hijriParts(new Date(`${gDate}T12:00:00Z`)) : null
  const reverse = hijriToGregorian(Number(hY) || 1, Number(hM) || 1, Number(hD) || 1)

  return (
    <div className="space-y-4">
      <Link to="/tools" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[12px] w-fit" style={{ border: '1px solid var(--line)' }}>
        <ArrowRight size={14} className="muted" /> الأدوات
      </Link>

      <header className="text-center">
        <h1 className="display text-3xl ink">القبلة والتقويم</h1>
        <p className="text-[11px] muted mt-1">{coords.label} • {hijriToday()}</p>
      </header>

      <section className="card p-5 flex flex-col items-center">
        <div className="relative" style={{ width: 'clamp(230px, 68vw, 290px)', aspectRatio: '1/1' }}>
          <div className="absolute inset-0 rounded-full" style={{ border: '2px solid var(--line)', background: 'radial-gradient(circle at 50% 50%, var(--surface), var(--surface-2))' }} />
          {[['ش', 0], ['ق', 90], ['ج', 180], ['غ', 270]].map(([l, deg]) => (
            <div
              key={l}
              className="absolute left-1/2 top-1/2 text-[11px] font-extrabold"
              style={{ transform: `rotate(${deg}deg) translateY(-46%) translateY(calc(-1 * clamp(92px, 27vw, 118px))) rotate(${-deg}deg)`, marginLeft: -6, marginTop: -8, color: l === 'ش' ? 'var(--gold-deep)' : 'var(--muted)' }}
            >
              {l}
            </div>
          ))}
          <div
            className="absolute left-1/2 top-1/2 transition-transform duration-500"
            style={{ transform: `translate(-50%,-50%) rotate(${needle}deg)`, width: 4, height: '62%', borderRadius: 4 }}
          >
            <div className="w-full h-1/2 rounded-t-full" style={{ background: 'linear-gradient(180deg, var(--gold-deep), var(--gold))' }} />
            <div className="w-full h-1/2 rounded-b-full" style={{ background: 'var(--line)' }} />
            <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-2 h-0 w-0" style={{ borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderBottom: '12px solid var(--gold-deep)' }} />
          </div>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-12 w-12 rounded-full grid place-items-center" style={{ background: 'var(--surface)', border: '2px solid var(--gold)' }}>
            <Compass size={20} className="gold" />
          </div>
        </div>

        <p className="text-center text-[12px] ink font-bold mt-4">اتجاه القبلة من موقعك: <span className="gold-deep">{Math.round(bearing)}°</span> عن الشمال</p>
        <p className="text-[10px] muted mt-1 text-center leading-relaxed max-w-xs">
          {heading == null
            ? 'وجّه جهازك نحو الشمال الحقيقي، ثم اتّبع السهم الذهبي. للدقة في الأماكن البعيدة استعن ببوصلة أو تطبيق تحديد الاتجاه.'
            : 'أمسك جهازك أفقيًا ودوّر حتى ينطبق السهم الذهبي على اتجاه القبلة.'}
        </p>
        <button onClick={ask} disabled={busy} className="btn-gold mt-3 px-4 py-2 text-[12px] inline-flex items-center gap-1.5">
          {busy ? <RotateCw size={13} className="animate-spin" /> : <MapPin size={13} />}
          {busy ? 'جارٍ التحديد…' : 'استخدم موقعي'}
        </button>
        {error && <p className="text-[10px] mt-2 text-center" style={{ color: '#c0392b' }}>{error}</p>}
      </section>

      <section className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays size={15} className="gold" />
          <h2 className="text-sm font-extrabold ink">محوّل التاريخ الهجري</h2>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[11px] muted block mb-1">ميلادي ← هجري</label>
            <input type="date" value={gDate} onChange={(e) => setGDate(e.target.value)} className="w-full card-flat px-3 py-2.5 text-sm ink outline-none" />
            {gToH && <p className="text-[12px] gold-deep font-bold mt-1">{gToH.d} {AR_MONTHS[gToH.m - 1]} {gToH.y} هـ</p>}
          </div>

          <div className="h-px" style={{ background: 'var(--line)' }} />

          <div>
            <label className="text-[11px] muted block mb-1">هجري ← ميلادي</label>
            <div className="flex gap-2">
              <input value={hD} onChange={(e) => setHD(e.target.value)} inputMode="numeric" className="w-16 card-flat px-2 py-2.5 text-sm ink outline-none text-center" />
              <select value={hM} onChange={(e) => setHM(e.target.value)} className="flex-1 card-flat px-2 py-2.5 text-sm ink outline-none">
                {AR_MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
              <input value={hY} onChange={(e) => setHY(e.target.value)} inputMode="numeric" className="w-20 card-flat px-2 py-2.5 text-sm ink outline-none text-center" />
            </div>
            <p className="text-[12px] gold-deep font-bold mt-1 flex items-center gap-1">
              <ArrowLeftRight size={12} />
              {reverse ? new Intl.DateTimeFormat('ar-EG-u-nu-latn', { dateStyle: 'full' }).format(reverse) : 'تاريخ غير صالح'}
            </p>
          </div>
        </div>
        <p className="text-[9px] muted mt-3 leading-relaxed">التقويم المعتمد: تقويم أم القرى. قد يختلف يوم الدخول بحسب الرؤية الشرعية في بلدك.</p>
      </section>
    </div>
  )
}
