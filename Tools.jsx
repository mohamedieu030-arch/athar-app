import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
  Sparkles, Sunrise, Compass, Calculator, CalendarDays, ChevronLeft, X, Check, Moon, Bell,
} from 'lucide-react'
import { db } from '../lib/db'
import { hijriToday } from '../api'

const TOOLS = [
  { to: '/tools/tasbih', label: 'السبحة الإلكترونية', desc: 'خرزات جوهرية وعدّاد لمسي', icon: Sparkles, accent: true },
  { to: '/tools/adhkar', label: 'أذكار وحصن المسلم', desc: 'الصباح والمساء وأدعية المناسبات', icon: Sunrise },
  { to: '/tools/qibla', label: 'القبلة والتقويم', desc: 'اتجاه القبلة ومحوّل التاريخ', icon: Compass },
  { to: '/reminders', label: 'تذكير الصلوات', desc: 'إشعارات الأذان حسب موقعك', icon: Bell },
]

export function ZakatSheet({ onClose }) {
  const [cash, setCash] = useState('')
  const [gold, setGold] = useState('')
  const [silver, setSilver] = useState('')
  const [invest, setInvest] = useState('')
  const [debts, setDebts] = useState('')
  const [nisab, setNisab] = useState('')

  const total = (Number(cash) || 0) + (Number(gold) || 0) + (Number(silver) || 0) + (Number(invest) || 0) - (Number(debts) || 0)
  const reach = nisab ? total >= Number(nisab) : false
  const due = reach ? total * 0.025 : 0

  const field = (label, val, set, hint) => (
    <div>
      <label className="text-[11px] muted block mb-1">{label}</label>
      <input
        value={val}
        onChange={(e) => set(e.target.value)}
        inputMode="decimal"
        placeholder="0"
        className="w-full card-flat px-3 py-2.5 text-sm ink outline-none"
      />
      {hint && <p className="text-[9px] muted mt-1">{hint}</p>}
    </div>
  )

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={onClose}>
      <div
        className="w-full max-w-md p-5 pop-in"
        style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold ink">حاسبة الزكاة</h3>
          <button onClick={onClose} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <X size={15} className="muted" />
          </button>
        </div>
        <div className="space-y-3">
          {field('النقد والأرصدة', cash, setCash)}
          {field('قيمة الذهب المملوك', gold, setGold)}
          {field('قيمة الفضة المملوكة', silver, setSilver)}
          {field('أسهم واستثمارات', invest, setInvest)}
          {field('ديون عليك تُسقط', debts, setDebts)}
          {field('قيمة النصاب اليوم', nisab, setNisab, 'نصاب الذهب ٨٥ جرامًا، ونصاب الفضة ٥٩٥ جرامًا — اضرب وزن الجرامات في سعر الجرام اليوم.')}
        </div>
        <div className="card-tint p-4 mt-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] muted">المال الخاضع للزكاة</span>
            <span className="text-[13px] font-extrabold ink tabular-nums">{total.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-[11px] muted">الزكاة المستحقة (٢٫٥٪)</span>
            <span className="text-[15px] font-extrabold gold-deep tabular-nums">{due.toFixed(2)}</span>
          </div>
          <p className="text-[9px] muted mt-2 leading-relaxed">
            {nisab
              ? reach
                ? 'بلغ مالك النصاب وحال عليه الحول، فالزكاة واجبة بمقدار ٢٫٥٪.'
                : 'مالك لم يبلغ النصاب، فلا زكاة فيه. وفي المقارنة يُرجّح الفقهاء أدنى النصابين (الفضة) نفعًا للفقراء.'
              : 'أدخل قيمة النصاب لحساب دقيق.'}
          </p>
        </div>
        <p className="text-[9px] muted mt-3 leading-relaxed">هذه الحاسبة تقديرية ولا تُغني عن سؤال أهل العلم في الحالات الخاصة.</p>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )
}

export function FastingSheet({ onClose }) {
  const [monthKey, setMonthKey] = useState(() => new Date().toISOString().slice(0, 7))
  const [days, setDays] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    db.get('fasting', 'me')
      .then((r) => {
        if (r) {
          setDays(r.days || [])
          setMonthKey(r.monthKey || monthKey)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const toggle = async (d) => {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b)
    setDays(next)
    await db.upsert('fasting', { monthKey, days: next }, 'me').catch(() => {})
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={onClose}>
      <div
        className="w-full max-w-md p-5 pop-in"
        style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-extrabold ink">متتبع الصيام</h3>
          <button onClick={onClose} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <X size={15} className="muted" />
          </button>
        </div>
        <p className="text-[10px] muted mb-3">{hijriToday()} — علّم الأيام التي صمتها: رمضان، أو الاثنين والخميس، أو الأيام البيض.</p>
        <div className="grid grid-cols-6 gap-2">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => {
            const on = days.includes(d)
            return (
              <button
                key={d}
                onClick={() => toggle(d)}
                className="aspect-square rounded-xl grid place-items-center text-[12px] font-bold transition"
                style={{
                  background: on ? 'linear-gradient(135deg, var(--gold), var(--gold-deep))' : 'var(--surface-2)',
                  color: on ? '#1e1408' : 'var(--muted)',
                  border: '1px solid var(--line)',
                }}
              >
                {on ? <Check size={15} /> : d}
              </button>
            )
          })}
        </div>
        <div className="card-tint p-3 mt-3 flex items-center justify-between">
          <span className="text-[11px] muted">أيامٌ صمتها</span>
          <span className="text-sm font-extrabold gold-deep">{days.length}</span>
        </div>
        {loading && <p className="text-[10px] muted mt-2">جارٍ التحميل…</p>}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )
}

export default function Tools() {
  const [zakat, setZakat] = useState(false)
  const [fasting, setFasting] = useState(false)

  return (
    <div className="space-y-4">
      <header className="fade-up">
        <h1 className="display text-3xl md:text-4xl ink">عدّة المسلم</h1>
        <p className="text-xs muted mt-1">أدواتٌ تُعينك على الطاعة في يومك</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {TOOLS.map(({ to, label, desc, icon: Icon, accent }) => (
          <Link
            key={to}
            to={to}
            className={`p-5 text-right fade-up ${accent ? 'card' : 'card-flat'}`}
            style={accent ? { background: 'linear-gradient(140deg, var(--surface), var(--surface-2))' } : undefined}
          >
            <span className="h-11 w-11 grid place-items-center rounded-2xl mb-3" style={{ background: accent ? 'linear-gradient(135deg, var(--gold), var(--gold-deep))' : 'var(--gold-soft)' }}>
              <Icon size={19} color={accent ? '#1e1408' : 'var(--gold)'} />
            </span>
            <p className="text-sm font-extrabold ink flex items-center gap-1">{label} <ChevronLeft size={13} className="muted" /></p>
            <p className="text-[11px] muted mt-1 leading-relaxed">{desc}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button onClick={() => setZakat(true)} className="card p-5 text-right flex items-start gap-3 fade-up">
          <span className="h-11 w-11 shrink-0 grid place-items-center rounded-2xl" style={{ background: 'var(--gold-soft)' }}>
            <Calculator size={18} className="gold" />
          </span>
          <span>
            <span className="block text-sm font-extrabold ink">حاسبة الزكاة</span>
            <span className="block text-[11px] muted mt-1 leading-relaxed">احسب زكاة مالك على النصاب الشرعي بدقة</span>
          </span>
        </button>
        <button onClick={() => setFasting(true)} className="card p-5 text-right flex items-start gap-3 fade-up">
          <span className="h-11 w-11 shrink-0 grid place-items-center rounded-2xl" style={{ background: 'var(--gold-soft)' }}>
            <Moon size={18} className="gold" />
          </span>
          <span>
            <span className="block text-sm font-extrabold ink">متتبع الصيام</span>
            <span className="block text-[11px] muted mt-1 leading-relaxed">علّم أيام صيامك واحفظ سجلك الشهري</span>
          </span>
        </button>
      </div>

      <div className="card-tint p-4 flex items-center gap-3 fade-up">
        <CalendarDays size={17} className="gold shrink-0" />
        <p className="text-[11px] muted leading-relaxed">اليوم الهجري: <span className="ink font-bold">{hijriToday()}</span> — تجد محوّل التاريخ في صفحة القبلة والتقويم.</p>
      </div>

      {zakat && <ZakatSheet onClose={() => setZakat(false)} />}
      {fasting && <FastingSheet onClose={() => setFasting(false)} />}
    </div>
  )
}
