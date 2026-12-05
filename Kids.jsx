import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import WuduScene from '../components/WuduScene'
import {
  Star, RotateCcw, Trophy, BookOpen, Shapes, Brain, Check, Sparkles,
  Droplets, Moon, Hand, Volume2, Play, Pause, ChevronLeft, ChevronRight,
  GraduationCap, Mic,
} from 'lucide-react'

const GIRL = 'https://api.whacka.app/storage/v1/object/public/app-images/9ab44eb9-d02c-4ff4-abff-6754854c6438/images/kids_girl.png?v=480e32fcdc'
const BOY = 'https://api.whacka.app/storage/v1/object/public/app-images/9ab44eb9-d02c-4ff4-abff-6754854c6438/images/kids_boy.png?v=01036698e3'
const KIDS_BG = 'https://api.whacka.app/storage/v1/object/public/app-images/projects/9ab44eb9-d02c-4ff4-abff-6754854c6438/gen-a8864634-1796400361345.webp'

// ── الوضوء ──
const WUDU = [
  { e: '🤲', t: 'النيّة والتسمية', d: 'أبدأ بقلبٍ حاضر: نويتُ الوضوء، وأقول: بسم الله.' },
  { e: '💧', t: 'غسل الكفّين', d: 'أغسل كفّيّ ثلاث مرات قبل أن أبدأ.' },
  { e: '👄', t: 'المضمضة', d: 'أُدخل الماء في فمي وأُحرّكه ثم أُمجّه ثلاثًا.' },
  { e: '👃', t: 'الاستنشاق', d: 'أشمّ الماء في أنفي بلطف ثم أستنثره ثلاثًا.' },
  { e: '😊', t: 'غسل الوجه', d: 'من الجبهة إلى الذقن، ومن الأذن إلى الأذن — ثلاثًا.' },
  { e: '💪', t: 'غسل اليدين إلى المرفقين', d: 'أبدأ باليمنى ثم اليسرى، مع المرفقين — ثلاثًا.' },
  { e: '🙆', t: 'مسح الرأس', d: 'أمسح رأسي بيدي المبلّلتين من المقدّم إلى الخلف ومرةً بالعكس.' },
  { e: '👂', t: 'مسح الأذنين', d: 'أمسح أذنيّ بسبابتي، وبالإبهامين ما وراءهما.' },
  { e: '🦶', t: 'غسل الرجلين إلى الكعبين', d: 'أبدأ باليمنى ثم اليسرى مع الكعبين — ثلاثًا.' },
  { e: '🌤️', t: 'الدعاء بعد الوضوء', d: 'أشهد أن لا إله إلا الله، وأشهد أن محمدًا عبده ورسوله.' },
]

// ── السنن الرواتب ──
const RAWATIB = [
  { name: 'الفجر', rakat: 2, sunnah: 'ركعتان قبل الفجر — خيرٌ من الدنيا وما فيها', emoji: '🌅', color: '#f6c76b' },
  { name: 'الظهر', rakat: 4, sunnah: 'أربعٌ قبلها وأربعٌ بعدها (أو ركعتان بعدها)', emoji: '☀️', color: '#ffd76e' },
  { name: 'العصر', rakat: 4, sunnah: 'أربعٌ، ولا سنةَ راتبة بعدها', emoji: '🌤️', color: '#9ed4ff' },
  { name: 'المغرب', rakat: 3, sunnah: 'ركعتان بعدها', emoji: '🌇', color: '#ffab8a' },
  { name: 'العشاء', rakat: 4, sunnah: 'ركعتان بعدها، ثم الوتر', emoji: '🌙', color: '#b6a8ff' },
]

const ARKAN_SALAT = [
  { t: 'القيام', d: 'أن أقف مستقبلًا القبلة، هادئًا خاشعًا.' },
  { t: 'تكبيرة الإحرام', d: 'أقول: الله أكبر — وأرفع يديّ.' },
  { t: 'قراءة الفاتحة', d: 'أقرأ الفاتحة في كل ركعة، ثم ما تيسّر من القرآن.' },
  { t: 'الركوع', d: 'أنحني حتى يطمئن ظهري، وأقول: سبحان ربي العظيم.' },
  { t: 'الاعتدال', d: 'أقوم من الركوع مطمئنًا.' },
  { t: 'السجود', d: 'أضع جبهتي على الأرض، وأقول: سبحان ربي الأعلى.' },
  { t: 'الجلوس بين السجدتين', d: 'أجلس مطمئنًا بين السجدتين.' },
  { t: 'التشهُّد الأخير', d: 'أجلس للتشهد وأصلي على النبي ﷺ.' },
  { t: 'التسليم', d: 'أُسلّم عن يميني ثم عن شمالي: السلام عليكم ورحمة الله.' },
]

const PILLARS = [
  { t: 'الشهادتان', d: 'أن تشهد أن لا إله إلا الله وأن محمدًا رسول الله', e: '🗣️', c: '#8fd3ff' },
  { t: 'الصلاة', d: 'خمس صلوات في اليوم والليلة', e: '🕌', c: '#b6f0c4' },
  { t: 'الزكاة', d: 'حقٌّ للمال يُعطى للفقراء', e: '🤲', c: '#ffd9a0' },
  { t: 'الصيام', d: 'صيام رمضان', e: '🌙', c: '#d9c8ff' },
  { t: 'الحج', d: 'حج بيت الله لمن استطاع', e: '🕋', c: '#ffc4cf' },
]

const NAMES = [
  { t: 'الرحمن', d: 'الرحيم بكل خلقه' },
  { t: 'الرحيم', d: 'الرحيم بالمؤمنين' },
  { t: 'الملك', d: 'مالك كل شيء' },
  { t: 'السلام', d: 'السالم من كل عيب' },
  { t: 'الخالق', d: 'الذي خلق كل شيء' },
  { t: 'الغفور', d: 'كثير المغفرة لعباده' },
]

const QUIZ = [
  { q: 'كم عدد أركان الإسلام؟', opts: ['٣', '٤', '٥', '٦'], a: 2 },
  { q: 'ما أول سورة في القرآن الكريم؟', opts: ['البقرة', 'الفاتحة', 'الناس', 'يس'], a: 1 },
  { q: 'كم عدد الصلوات المفروضة في اليوم؟', opts: ['٣', '٤', '٥', '٦'], a: 2 },
  { q: 'إلى أي جهة نتوجّه في الصلاة؟', opts: ['المسجد الأقصى', 'الكعبة', 'الشمال', 'المدينة'], a: 1 },
  { q: 'في أي شهر نصوم؟', opts: ['شعبان', 'رجب', 'رمضان', 'شوال'], a: 2 },
  { q: 'كم ركعة في صلاة المغرب؟', opts: ['٢', '٣', '٤', '٥'], a: 1 },
  { q: 'ما اسم الكتاب الذي أُنزل على النبي محمد ﷺ؟', opts: ['التوراة', 'الإنجيل', 'الزبور', 'القرآن'], a: 3 },
  { q: 'كم ركعة في صلاة الفجر؟', opts: ['٢', '٣', '٤', '٦'], a: 0 },
]

const EMOJIS = ['🕌', '📖', '🕋', '🌙', '⭐', '🤲', '📿', '🌿']

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function useSound() {
  const ref = useRef(null)
  return (freq = 780, gain = 0.05) => {
    try {
      if (!ref.current) ref.current = new (window.AudioContext || window.webkitAudioContext)()
      const ctx = ref.current
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'triangle'
      o.frequency.value = freq
      g.gain.value = gain
      o.connect(g)
      g.connect(ctx.destination)
      o.start()
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16)
      o.stop(ctx.currentTime + 0.18)
    } catch {
      /* silent */
    }
  }
}

function Stars({ n, total = 3 }) {
  return (
    <span className="inline-flex gap-0.5">
      {Array.from({ length: total }).map((_, i) => (
        <Star key={i} size={14} style={{ color: i < n ? '#f2b706' : 'var(--line)' }} fill={i < n ? '#f2b706' : 'transparent'} />
      ))}
    </span>
  )
}

// ── لوحة الوضوء مع الشخصية المتحركة ──
function WuduBoard({ play }) {
  const [done, setDone] = useState({})
  const [step, setStep] = useState(0)
  const [auto, setAuto] = useState(false)
  const count = Object.keys(done).filter((k) => done[k]).length
  const complete = count === WUDU.length
  const current = WUDU[step]

  // تشغيل تلقائي: الشخصية تؤدّي الخطوات واحدةً بعد أخرى
  useEffect(() => {
    if (!auto) return
    const t = setInterval(() => {
      setStep((s) => {
        const next = (s + 1) % WUDU.length
        setDone((d) => ({ ...d, [next]: true }))
        return next
      })
      play(760, 0.045)
    }, 3400)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto])

  const tap = (i) => {
    play(720)
    setStep(i)
    setDone((v) => ({ ...v, [i]: true }))
  }

  return (
    <section className="kids-tile p-4" style={{ borderColor: '#8fd3ff' }}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 grid place-items-center rounded-full" style={{ background: '#e3f4ff' }}>
            <Droplets size={16} style={{ color: '#2f8fd0' }} />
          </span>
          <h2 className="text-[13px] font-extrabold ink">أتعلّم الوضوء</h2>
        </div>
        <Stars n={complete ? 3 : count > 5 ? 2 : count > 0 ? 1 : 0} />
      </div>

      {/* الشخصية الكرتونية المتحركة */}
      <div
        className="relative mt-2 rounded-[1.4rem] overflow-hidden flex items-center gap-2 p-2"
        style={{ background: 'linear-gradient(160deg,#eaf7ff 0%,#fdf3ff 100%)', border: '2px solid #cfe9ff' }}
      >
        <div className="relative shrink-0">
          <WuduScene step={step} size={150} />
        </div>
        <div className="min-w-0 flex-1 pr-1">
          <p className="text-[10px] font-bold" style={{ color: '#2f8fd0' }}>زيد يتوضّأ — الخطوة {step + 1} من {WUDU.length}</p>
          <p className="text-[13px] font-extrabold ink mt-0.5 leading-snug">{current.e} {current.t}</p>
          <p className="text-[10px] muted leading-relaxed mt-1">{current.d}</p>
          <div className="flex items-center gap-1.5 mt-2">
            <button
              onClick={() => { setAuto((v) => !v); play(640) }}
              className="px-2.5 py-1.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1"
              style={{ background: auto ? '#7ed9a2' : '#ffffff', color: auto ? '#0b3d24' : '#2f8fd0', border: '1px solid #bfe6ff' }}
            >
              {auto ? <><Pause size={10} /> إيقاف</> : <><Play size={10} /> شاهد الحركة</>}
            </button>
            <button onClick={() => tap((step - 1 + WUDU.length) % WUDU.length)} className="h-7 w-7 grid place-items-center rounded-full" style={{ background: '#fff', border: '1px solid #bfe6ff' }} aria-label="السابق">
              <ChevronRight size={12} style={{ color: '#2f8fd0' }} />
            </button>
            <button onClick={() => tap((step + 1) % WUDU.length)} className="h-7 w-7 grid place-items-center rounded-full" style={{ background: '#fff', border: '1px solid #bfe6ff' }} aria-label="التالي">
              <ChevronLeft size={12} style={{ color: '#2f8fd0' }} />
            </button>
          </div>
        </div>
      </div>

      <p className="text-[10px] muted mb-2 mt-3">المس أي خطوة لتراها على الشخصية — وتعلّم بالترتيب.</p>
      <div className="h-2 rounded-full overflow-hidden mb-3" style={{ background: '#eaf6ef' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${(count / WUDU.length) * 100}%`, background: 'linear-gradient(90deg,#7fd8ff,#3fb6f0)' }} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {WUDU.map((s, i) => {
          const on = !!done[i]
          return (
            <button
              key={s.t}
              onClick={() => tap(i)}
              className="text-right p-2.5 rounded-2xl flex items-start gap-2 transition active:scale-[.97]"
              style={{
                background: on ? '#e9f8ee' : '#f7fbfe',
                border: `2px solid ${step === i ? '#3fb6f0' : on ? '#7ed9a2' : '#e3f0f8'}`,
                boxShadow: step === i ? '0 0 0 3px rgba(63,182,240,.18)' : 'none',
              }}
            >
              <span className="text-xl leading-none">{s.e}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-extrabold ink">
                  {i + 1}. {s.t}
                </span>
                <span className="block text-[10px] muted leading-relaxed">{s.d}</span>
              </span>
              {on && (
                <span className="star-pop h-5 w-5 shrink-0 grid place-items-center rounded-full" style={{ background: '#7ed9a2' }}>
                  <Check size={12} color="#0b3d24" />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {complete && (
        <p className="mt-3 text-center text-[12px] font-extrabold" style={{ color: '#1f9d58' }}>
          🎉 أحسنت! أتممتَ الوضوء — الآن صلِّ بخشوع
        </p>
      )}
    </section>
  )
}

// ── عدّ الركعات ──
function RakatGame({ play }) {
  const [idx, setIdx] = useState(0)
  const [count, setCount] = useState(0)
  const [ok, setOk] = useState(false)
  const p = RAWATIB[idx]

  const add = () => {
    if (ok) return
    play(660)
    const next = count + 1
    setCount(next)
    if (next === p.rakat) {
      setOk(true)
      play(1040, 0.07)
    }
  }

  const next = () => {
    setIdx((i) => (i + 1) % RAWATIB.length)
    setCount(0)
    setOk(false)
  }

  return (
    <section className="kids-tile p-4" style={{ borderColor: '#ffc44d' }}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 grid place-items-center rounded-full" style={{ background: '#fff4dc' }}>
            <Moon size={16} style={{ color: '#e0a300' }} />
          </span>
          <h2 className="text-[13px] font-extrabold ink">أعُدّ ركعات الصلاة</h2>
        </div>
        <button onClick={next} className="text-[10px] font-bold" style={{ color: '#c98a00' }}>صلاة أخرى ›</button>
      </div>

      <div className="rounded-2xl p-3 flex items-center justify-between" style={{ background: `linear-gradient(135deg, ${p.color}33, #ffffff)` }}>
        <div>
          <p className="text-[11px] muted">صلاة</p>
          <p className="text-lg font-extrabold ink">{p.emoji} {p.name}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] muted">ركعاتها</p>
          <p className="text-2xl font-extrabold tabular-nums" style={{ color: '#b07d00' }}>{p.rakat}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mt-3 min-h-[34px]">
        {Array.from({ length: p.rakat }).map((_, i) => (
          <span
            key={i}
            className="h-7 w-7 grid place-items-center rounded-full text-[13px] transition-all"
            style={{
              background: i < count ? 'linear-gradient(145deg,#ffe08a,#e8b21c)' : '#f4f1e8',
              border: '2px solid ' + (i < count ? '#e8b21c' : '#e8e2d3'),
              transform: i < count ? 'scale(1.08)' : 'none',
            }}
          >
            {i < count ? '🕌' : ''}
          </span>
        ))}
      </div>

      <div className="flex gap-2 mt-3">
        <button onClick={add} disabled={ok} className="flex-1 py-3 rounded-2xl text-[13px] font-extrabold transition active:scale-95 disabled:opacity-50" style={{ background: 'linear-gradient(145deg,#ffe08a,#e8b21c)', color: '#4a3200' }}>
          + ركعة
        </button>
        <button onClick={() => { setCount(0); setOk(false) }} className="px-4 rounded-2xl text-[12px] font-bold" style={{ background: '#f4f1e8', color: '#7a6a44' }}>
          من جديد
        </button>
      </div>

      {ok && <p className="mt-2 text-center text-[12px] font-extrabold" style={{ color: '#1f9d58' }}>🌟 ما شاء الله! {p.name} {p.rakat} ركعات</p>}
      <p className="text-[10px] mt-2 leading-relaxed" style={{ color: '#8a7a55' }}>
        <span className="font-bold">السنة:</span> {p.sunnah}
      </p>
    </section>
  )
}

// ── الاختبار ──
function Quiz({ play }) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const q = QUIZ[i]

  const choose = (idx) => {
    if (picked != null) return
    setPicked(idx)
    const right = idx === q.a
    play(right ? 980 : 320, 0.06)
    if (right) setScore((s) => s + 1)
    setTimeout(() => {
      if (i + 1 >= QUIZ.length) setFinished(true)
      else {
        setI(i + 1)
        setPicked(null)
      }
    }, 900)
  }

  const restart = () => {
    setI(0)
    setPicked(null)
    setScore(0)
    setFinished(false)
  }

  if (finished) {
    const stars = score >= 7 ? 3 : score >= 5 ? 2 : 1
    return (
      <div className="kids-tile p-8 text-center" style={{ borderColor: '#b6a8ff' }}>
        <Trophy size={28} style={{ color: '#7b5cff' }} className="mx-auto mb-2" />
        <p className="text-sm font-extrabold ink">نتيجتك: {score} من {QUIZ.length}</p>
        <div className="flex justify-center mt-1"><Stars n={stars} total={3} /></div>
        <p className="text-[11px] muted mt-1">{score === QUIZ.length ? 'ما شاء الله! أنت نجم صغير ⭐' : 'أحسنت! أعد المحاولة لتجمع كل النجوم.'}</p>
        <button onClick={restart} className="mt-3 px-4 py-2 rounded-full text-[12px] font-extrabold inline-flex items-center gap-1.5" style={{ background: 'linear-gradient(145deg,#c9bcff,#8b73ff)', color: '#fff' }}>
          <RotateCcw size={12} /> من جديد
        </button>
      </div>
    )
  }

  return (
    <div className="kids-tile p-5" style={{ borderColor: '#b6a8ff' }}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-[11px] muted">سؤال {i + 1} من {QUIZ.length}</p>
        <span className="text-[11px] inline-flex items-center gap-1" style={{ color: '#7b5cff' }}><Star size={12} fill="#7b5cff" /> {score}</span>
      </div>
      <p className="text-sm font-extrabold ink mb-3">{q.q}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {q.opts.map((o, idx) => {
          const isRight = idx === q.a
          const show = picked != null
          return (
            <button
              key={o}
              onClick={() => choose(idx)}
              className="px-3 py-3 rounded-2xl text-[12px] font-bold transition flex items-center justify-between active:scale-[.98]"
              style={{
                background: show && isRight ? '#e9f8ee' : show && picked === idx ? '#ffe6ea' : '#f6f4ff',
                border: `2px solid ${show && isRight ? '#7ed9a2' : show && picked === idx ? '#ff9db0' : '#e8e3ff'}`,
                color: 'var(--ink)',
              }}
            >
              {o} {show && isRight && <Check size={13} style={{ color: '#1f9d58' }} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── لعبة الذاكرة ──
function Memory({ play }) {
  const [deck, setDeck] = useState(() => shuffle([...EMOJIS, ...EMOJIS]).map((e, i) => ({ id: i, e, open: false, done: false })))
  const [pick, setPick] = useState([])
  const [moves, setMoves] = useState(0)
  const done = deck.every((c) => c.done)

  const flip = (card) => {
    if (card.done || card.open || pick.length === 2) return
    play(700)
    const next = deck.map((c) => (c.id === card.id ? { ...c, open: true } : c))
    const nowPick = [...pick, card.id]
    setDeck(next)
    setPick(nowPick)
    if (nowPick.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = nowPick.map((id) => next.find((c) => c.id === id))
      setTimeout(() => {
        if (a.e === b.e) play(1000, 0.06)
        setDeck((d) =>
          d.map((c) =>
            a.e === b.e
              ? c.e === a.e
                ? { ...c, done: true, open: true }
                : c
              : c.id === a.id || c.id === b.id
              ? { ...c, open: false }
              : c
          )
        )
        setPick([])
      }, 620)
    }
  }

  const restart = () => {
    setDeck(shuffle([...EMOJIS, ...EMOJIS]).map((e, i) => ({ id: i, e, open: false, done: false })))
    setPick([])
    setMoves(0)
  }

  return (
    <div className="kids-tile p-4" style={{ borderColor: '#ff9db0' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[13px] font-extrabold ink inline-flex items-center gap-1.5"><Brain size={15} style={{ color: '#e0518a' }} /> لعبة الذاكرة</p>
        <button onClick={restart} className="text-[11px] font-bold inline-flex items-center gap-1" style={{ color: '#e0518a' }}><RotateCcw size={11} /> جديد</button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {deck.map((c) => (
          <button
            key={c.id}
            onClick={() => flip(c)}
            className="aspect-square rounded-2xl grid place-items-center text-2xl transition-all duration-300"
            style={{
              background: c.open || c.done ? '#fff3f6' : 'linear-gradient(140deg,#ffc2d1,#ff7fa4)',
              border: `2px solid ${c.done ? '#7ed9a2' : '#ffd6e0'}`,
              transform: c.open || c.done ? 'none' : 'scale(.96)',
            }}
          >
            {c.open || c.done ? c.e : <span className="text-[13px] font-extrabold" style={{ color: '#fff' }}>؟</span>}
          </button>
        ))}
      </div>
      <p className="text-[10px] muted mt-2">المحاولات: {moves} {done && '— أحسنت! أكملت اللعبة 🎉'}</p>
    </div>
  )
}

export default function Kids() {
  const [tab, setTab] = useState('learn')
  const play = useSound()
  const [stars] = useState(3)

  const tabs = useMemo(
    () => [
      ['learn', 'تعلّم', Shapes],
      ['prayer', 'الصلاة', Hand],
      ['quiz', 'اختبار', BookOpen],
      ['memory', 'لعبة', Brain],
    ],
    []
  )

  return (
    <div className="kids-bg -mx-4 md:-mx-8 px-4 md:px-8 py-4 rounded-[2rem]">
      <header className="fade-up relative overflow-hidden rounded-[1.75rem] p-4 mb-4" style={{ border: '3px solid #ffe08a', backgroundImage: `url(${KIDS_BG})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(255,255,255,.92), rgba(255,255,255,.55))' }} />
        <div className="relative flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="display text-[1.7rem] leading-tight" style={{ color: '#e0930b' }}>ركن الصغار</h1>
            <p className="text-[11px] mt-0.5" style={{ color: '#7a6a44' }}>تعلّم الوضوء والصلاة بألوانٍ ومرح</p>
            <div className="flex items-center gap-1 mt-1.5">
              {[0, 1, 2].map((i) => (
                <Star key={i} size={15} style={{ color: '#f2b706' }} fill={i < stars ? '#f2b706' : 'transparent'} />
              ))}
              <span className="text-[10px] font-bold ms-1" style={{ color: '#b07d00' }}>نجومك</span>
            </div>
          </div>
          <div className="flex items-end gap-1 shrink-0">
            <img src={GIRL} alt="نور" className="kid-bounce w-[64px] h-[64px] object-contain" />
            <img src={BOY} alt="زيد" className="kid-bounce w-[70px] h-[70px] object-contain" style={{ animationDelay: '.6s' }} />
          </div>
        </div>
      </header>

      <div className="flex gap-2 mb-3 overflow-x-auto scroll-slim pb-1">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => { setTab(id); play(600) }}
            className="shrink-0 px-3.5 py-2.5 rounded-full text-[12px] font-extrabold inline-flex items-center gap-1.5 transition active:scale-95"
            style={{
              background: tab === id ? 'linear-gradient(145deg,#ffe08a,#e8b21c)' : '#ffffff',
              color: tab === id ? '#4a3200' : '#8a7a55',
              border: '2px solid ' + (tab === id ? '#e8b21c' : '#efe9db'),
              boxShadow: tab === id ? '0 10px 20px -14px rgba(200,150,0,.9)' : 'none',
            }}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <Link
          to="/hifz"
          className="kids-tile p-3 flex items-center gap-2"
          style={{ borderColor: '#8fd3ff', textDecoration: 'none' }}
        >
          <span className="h-9 w-9 shrink-0 grid place-items-center rounded-full" style={{ background: '#e3f4ff' }}>
            <GraduationCap size={16} style={{ color: '#2f8fd0' }} />
          </span>
          <span className="min-w-0">
            <span className="block text-[11.5px] font-extrabold ink">تحفيظ بالصوت</span>
            <span className="block text-[9px] muted">الشيخ يقرأ ثم دورك</span>
          </span>
        </Link>
        <Link
          to="/tasmee"
          className="kids-tile p-3 flex items-center gap-2"
          style={{ borderColor: '#ffc44d', textDecoration: 'none' }}
        >
          <span className="h-9 w-9 shrink-0 grid place-items-center rounded-full" style={{ background: '#fff4dc' }}>
            <Mic size={16} style={{ color: '#e0a300' }} />
          </span>
          <span className="min-w-0">
            <span className="block text-[11.5px] font-extrabold ink">اختبر تسميعي</span>
            <span className="block text-[9px] muted">سجّل وأعد السماع</span>
          </span>
        </Link>
      </div>

      {tab === 'learn' && (
        <div className="space-y-3">
          <WuduBoard play={play} />

          <section className="kids-tile p-4" style={{ borderColor: '#b6a8ff' }}>
            <h2 className="text-[13px] font-extrabold ink mb-2 inline-flex items-center gap-1.5">
              <Sparkles size={14} style={{ color: '#7b5cff' }} /> أركان الإسلام الخمسة
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PILLARS.map((p, i) => (
                <div key={p.t} className="p-3 rounded-2xl text-center star-pop" style={{ background: `${p.c}44`, border: `2px solid ${p.c}`, animationDelay: `${i * 60}ms` }}>
                  <div className="text-2xl">{p.e}</div>
                  <p className="text-[12px] font-extrabold ink mt-1">{p.t}</p>
                  <p className="text-[9px] muted leading-relaxed mt-0.5">{p.d}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="kids-tile p-4" style={{ borderColor: '#8fd3ff' }}>
            <h2 className="text-[13px] font-extrabold ink mb-2">من أسماء الله الحسنى</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {NAMES.map((n) => (
                <div key={n.t} className="p-3 rounded-2xl text-center" style={{ background: '#eef8ff', border: '2px solid #cbe9fb' }}>
                  <p className="display text-lg" style={{ color: '#2f8fd0' }}>{n.t}</p>
                  <p className="text-[10px] muted mt-0.5">{n.d}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'prayer' && (
        <div className="space-y-3">
          <RakatGame play={play} />

          <section className="kids-tile p-4" style={{ borderColor: '#b6f0c4' }}>
            <h2 className="text-[13px] font-extrabold ink mb-2 inline-flex items-center gap-1.5">
              <Volume2 size={14} style={{ color: '#1f9d58' }} /> أركان الصلاة بالترتيب
            </h2>
            <div className="space-y-1.5">
              {ARKAN_SALAT.map((a, i) => (
                <div key={a.t} className="flex items-start gap-2 p-2.5 rounded-xl" style={{ background: i % 2 ? '#f2fdf6' : '#eafaf0' }}>
                  <span className="h-6 w-6 shrink-0 grid place-items-center rounded-full text-[10px] font-extrabold" style={{ background: '#7ed9a2', color: '#0b3d24' }}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-extrabold ink">{a.t}</span>
                    <span className="block text-[10px] muted leading-relaxed">{a.d}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="kids-tile p-4" style={{ borderColor: '#ffc44d' }}>
            <h2 className="text-[13px] font-extrabold ink mb-2">السنن الرواتب لكل صلاة</h2>
            <div className="space-y-1.5">
              {RAWATIB.map((r) => (
                <div key={r.name} className="flex items-center gap-2 p-2.5 rounded-xl" style={{ background: `${r.color}33`, border: `1px solid ${r.color}66` }}>
                  <span className="text-lg">{r.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-extrabold ink">{r.name} — {r.rakat} ركعات</span>
                    <span className="block text-[10px] muted leading-relaxed">{r.sunnah}</span>
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[9px] muted mt-2 leading-relaxed">مجموع السنن الرواتب اثنتا عشرة ركعة في اليوم والليلة، والوتر ختامُ الليل.</p>
          </section>
        </div>
      )}

      {tab === 'quiz' && <Quiz play={play} />}
      {tab === 'memory' && <Memory play={play} />}

      <p className="text-center text-[10px] muted mt-3">محتوى مبسّط للناشئة، يُنصح بمراجعة الأهل للتفاصيل.</p>
    </div>
  )
}
