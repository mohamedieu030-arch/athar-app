import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Volume2, VolumeX, Vibrate, RotateCcw, Sparkles, ShoppingBag, Lock, Check, Cpu, Gem,
} from 'lucide-react'
import { TASBIH_DHIKRS } from '../data/adhkar'
import { TASBIH_SKINS, skinById } from '../data/store'
import { db } from '../lib/db'
import { CoinPill } from '../components/Coin'
import { useProfile, awardMission, ownsItem } from '../hooks/useProfile'

const BEADS = 33

function beep(freq = 720, gain = 0.05, ctxRef) {
  try {
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    const ctx = ctxRef.current
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    g.gain.value = gain
    o.connect(g)
    g.connect(ctx.destination)
    o.start()
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.13)
    o.stop(ctx.currentTime + 0.15)
  } catch {
    /* silent */
  }
}

function GemBead({ cx, cy, r, a, b, bright, pulse }) {
  const id = `b${Math.round(cx)}-${Math.round(cy)}`
  return (
    <g>
      <defs>
        <radialGradient id={id} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={bright ? 0.95 : 0.5} />
          <stop offset="38%" stopColor={a} />
          <stop offset="100%" stopColor={b} />
        </radialGradient>
      </defs>
      {pulse && <circle cx={cx} cy={cy} r={r + 5} fill={a} opacity={0.28} />}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} opacity={bright ? 1 : 0.55} />
      <circle cx={cx - r * 0.3} cy={cy - r * 0.34} r={r * 0.26} fill="#fff" opacity={bright ? 0.7 : 0.3} />
    </g>
  )
}

export default function Tasbih() {
  const { profile } = useProfile()
  const [skinId, setSkinId] = useState(() => localStorage.getItem('athar.tasbihSkin') || 'classic-gold')
  const [dhikrIdx, setDhikrIdx] = useState(0)
  const [count, setCount] = useState(0)
  const [rounds, setRounds] = useState(0)
  const [sound, setSound] = useState(true)
  const [vibe, setVibe] = useState(true)
  const [flash, setFlash] = useState(false)
  const [note, setNote] = useState('')
  const [pickKind, setPickKind] = useState(null)
  const ctxRef = useRef(null)
  const sessionRef = useRef(0)

  const skin = useMemo(() => {
    const fromProfile = profile?.tasbihSkin
    const id = skinId || fromProfile || 'classic-gold'
    return skinById(id)
  }, [skinId, profile?.tasbihSkin])

  const kind = skin.type
  const dhikr = TASBIH_DHIKRS[dhikrIdx]

  useEffect(() => {
    localStorage.setItem('athar.tasbihSkin', skin.id)
  }, [skin.id])

  useEffect(() => {
    return () => {
      if (sessionRef.current > 0) {
        db.increment('profile', 'me', 'totalTasbih', sessionRef.current).catch(() => {})
      }
    }
  }, [])

  const click = () => {
    if (sound) beep(kind === 'electronic' ? 880 + Math.random() * 60 : 660 + Math.random() * 90, 0.045, ctxRef)
    if (vibe && navigator.vibrate) navigator.vibrate(12)
    sessionRef.current += 1
    const next = count + 1
    if (next >= dhikr.target) {
      setCount(0)
      setRounds((r) => r + 1)
      setFlash(true)
      if (vibe && navigator.vibrate) navigator.vibrate([40, 60, 40])
      if (sound) beep(1180, 0.06, ctxRef)
      setTimeout(() => setFlash(false), 950)
      awardMission('tasbih')
        .then((r) => {
          if (r && r.ok) {
            setNote(`أكملتَ دورة كاملة — +${r.reward} نور`)
            setTimeout(() => setNote(''), 3000)
          }
        })
        .catch(() => {})
    } else {
      setCount(next)
    }
  }

  const reset = () => {
    if (sessionRef.current > 0) {
      db.increment('profile', 'me', 'totalTasbih', sessionRef.current).catch(() => {})
      sessionRef.current = 0
    }
    setCount(0)
    setRounds(0)
    setNote('تم حفظ الجلسة في سجلك')
    setTimeout(() => setNote(''), 2000)
  }

  const pick = (s) => {
    setSkinId(s.id)
    setPickKind(null)
  }

  const beads = useMemo(() => {
    return Array.from({ length: BEADS }).map((_, i) => {
      const angle = (-90 + (i * 360) / BEADS) * (Math.PI / 180)
      const R = 78
      return { i, cx: 100 + R * Math.cos(angle), cy: 100 + R * Math.sin(angle) }
    })
  }, [])

  const progressInRound = dhikr.target <= BEADS ? count % BEADS : Math.round((count / dhikr.target) * BEADS)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link to="/tools" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[12px]" style={{ border: '1px solid var(--line)' }}>
          <ArrowRight size={14} className="muted" /> الأدوات
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/store"><CoinPill value={profile?.coins || 0} /></Link>
          <button onClick={() => setSound((v) => !v)} className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            {sound ? <Volume2 size={15} className="gold" /> : <VolumeX size={15} className="muted" />}
          </button>
          <button onClick={() => setVibe((v) => !v)} className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <Vibrate size={15} className={vibe ? 'gold' : 'muted'} />
          </button>
          <button onClick={reset} className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <RotateCcw size={15} className="muted" />
          </button>
        </div>
      </div>

      <header className="text-center">
        <h1 className="display text-3xl ink">السبحة</h1>
        <p className="text-[11px] muted mt-1">
          {skin.name} • {rounds} دورة مكتملة
        </p>
      </header>

      {/* نوع السبحة + الأشكال */}
      <div className="flex gap-2">
        <button
          onClick={() => { setPickKind('classic'); const own = TASBIH_SKINS.filter((s) => s.type === 'classic').find((s) => s.price === 0 || ownsItem(profile, s.id)); if (own) setSkinId(own.id) }}
          className={`flex-1 chip py-2.5 text-[12px] inline-flex items-center justify-center gap-1.5 ${kind === 'classic' ? 'chip-on' : ''}`}
        >
          <Gem size={13} /> سبحة واقعية
        </button>
        <button
          onClick={() => { setPickKind('electronic'); const own = TASBIH_SKINS.filter((s) => s.type === 'electronic').find((s) => s.price === 0 || ownsItem(profile, s.id)); if (own) setSkinId(own.id) }}
          className={`flex-1 chip py-2.5 text-[12px] inline-flex items-center justify-center gap-1.5 ${kind === 'electronic' ? 'chip-on' : ''}`}
        >
          <Cpu size={13} /> سبحة إلكترونية
        </button>
      </div>

      {pickKind && (
        <div className="card p-3 pop-in">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-bold ink">{pickKind === 'classic' ? 'أشكال السبحة الواقعية' : 'أشكال السبحة الإلكترونية'}</p>
            <Link to="/store" className="text-[10px] gold-deep inline-flex items-center gap-1"><ShoppingBag size={11} /> المتجر</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TASBIH_SKINS.filter((s) => s.type === pickKind).map((s) => {
              const locked = s.price > 0 && !ownsItem(profile, s.id)
              const on = skin.id === s.id
              return (
                <button
                  key={s.id}
                  onClick={() => (locked ? null : pick(s))}
                  className="card-flat p-2.5 flex items-center gap-2 text-right"
                  style={on ? { borderColor: 'var(--gold)', boxShadow: '0 0 0 1px var(--gold)' } : undefined}
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-full grid place-items-center"
                    style={{
                      background: s.type === 'electronic'
                        ? `linear-gradient(145deg, ${s.body[0]}, ${s.body[1]})`
                        : `radial-gradient(circle at 32% 28%, ${s.a}, ${s.b})`,
                      boxShadow: `0 4px 10px -6px ${s.b || s.accent}`,
                    }}
                  >
                    {locked ? <Lock size={11} color={s.type === 'electronic' ? s.accent : '#2a1c04'} /> : on ? <Check size={11} color="#2a1c04" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold ink truncate">{s.name}</span>
                    <span className="block text-[9px] muted truncate">{s.price === 0 ? 'مجاني' : `${s.price} نور`}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ── السبحة الواقعية ── */}
      {kind === 'classic' && (
        <div className="relative mx-auto" style={{ width: 'clamp(268px, 82vw, 340px)', aspectRatio: '1 / 1' }}>
          <div
            className="absolute inset-0 rounded-full transition-all duration-300"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${skin.a}22, transparent 62%)`,
              filter: flash ? 'brightness(1.4)' : 'none',
            }}
          />
          <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full">
            <defs>
              <linearGradient id="imamGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f9ecb6" />
                <stop offset="45%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#a2720a" />
              </linearGradient>
            </defs>
            {/* الخيط */}
            <circle cx="100" cy="100" r="78" fill="none" stroke={skin.thread} strokeWidth="2.1" opacity="0.9" />
            <circle cx="100" cy="100" r="78" fill="none" stroke="#ffffff" strokeWidth="0.6" opacity="0.35" strokeDasharray="3 6" />
            {/* الخرز */}
            {beads.map(({ i, cx, cy }) => (
              <GemBead
                key={i}
                cx={cx}
                cy={cy}
                r={i === progressInRound % BEADS ? 8.2 : 6.4}
                a={skin.a}
                b={skin.b}
                bright={i < progressInRound}
                pulse={i === progressInRound % BEADS && count > 0}
              />
            ))}
            {/* الخرزة الأمامية (المرشد) + الشرابة */}
            <circle cx="100" cy="188" r="9" fill="url(#imamGold)" />
            <circle cx="97" cy="185" r="3" fill="#fff" opacity="0.65" />
            <path d="M100 197 q-4 6 0 10 q4 -4 0 -10" fill={skin.thread} opacity="0.85" />
          </svg>

          <button
            onClick={click}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full grid place-items-center transition active:scale-95"
            style={{
              width: 'clamp(112px, 37vw, 150px)',
              height: 'clamp(112px, 37vw, 150px)',
              background: 'linear-gradient(145deg, #f9ecb6, #d4af37 44%, #a97708)',
              boxShadow: flash
                ? '0 0 0 10px rgba(212,175,55,.22), 0 22px 50px -22px rgba(150,110,10,.95), inset 0 3px 10px rgba(255,255,255,.6), inset 0 -6px 14px rgba(0,0,0,.22)'
                : '0 22px 50px -22px rgba(150,110,10,.95), inset 0 3px 10px rgba(255,255,255,.55), inset 0 -6px 14px rgba(0,0,0,.22)',
            }}
            aria-label="زر التسبيح"
          >
            <span className="text-center">
              <span className="block text-[2rem] font-extrabold tabular-nums" style={{ color: '#2a1c04', lineHeight: 1 }}>{count}</span>
              <span className="block text-[10px] font-bold" style={{ color: '#4a3608' }}>من {dhikr.target}</span>
            </span>
          </button>
        </div>
      )}

      {/* ── السبحة الإلكترونية ── */}
      {kind === 'electronic' && (
        <div className="mx-auto w-full max-w-sm">
          <div
            className="rounded-[2rem] p-5 transition-all"
            style={{
              background: `linear-gradient(160deg, ${skin.body[0]}, ${skin.body[1]})`,
              border: '1px solid rgba(0,0,0,.18)',
              boxShadow: flash
                ? `0 0 0 6px ${skin.accent}33, 0 26px 48px -26px rgba(0,0,0,.8)`
                : '0 26px 48px -26px rgba(0,0,0,.8)',
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[9px] font-bold tracking-widest" style={{ color: skin.accent }}>ATHAR MISBAHA</span>
              <span className="flex items-center gap-1 text-[9px]" style={{ color: skin.accent, opacity: 0.8 }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: flash ? '#7cf2b0' : skin.accent }} /> {rounds} دورة
              </span>
            </div>
            <div
              className="rounded-2xl px-4 py-5 text-center"
              style={{ background: 'rgba(0,0,0,.55)', border: `1px solid ${skin.accent}44`, boxShadow: `inset 0 0 24px ${skin.accent}22` }}
            >
              <p className="text-[9px] mb-1" style={{ color: skin.accent, opacity: 0.85, letterSpacing: '0.2em' }}>
                {dhikr.text}
              </p>
              <p className="tabular-nums font-extrabold" style={{ fontSize: '3.4rem', lineHeight: 1, color: skin.accent, textShadow: `0 0 18px ${skin.accent}88` }}>
                {String(count).padStart(2, '0')}
              </p>
              <p className="text-[10px] mt-1" style={{ color: skin.accent, opacity: 0.7 }}>الهدف {dhikr.target}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                onClick={reset}
                className="rounded-2xl py-3 text-[11px] font-bold active:scale-95 transition"
                style={{ background: 'rgba(0,0,0,.35)', color: skin.accent, border: `1px solid ${skin.accent}33` }}
              >
                تصفير
              </button>
              <button
                onClick={click}
                className="rounded-2xl py-3 text-[13px] font-extrabold active:scale-95 transition"
                style={{ background: `linear-gradient(145deg, ${skin.accent}, #a97708)`, color: '#20180a' }}
              >
                تسبيح
              </button>
            </div>
            <div className="grid grid-cols-11 gap-1 mt-3">
              {Array.from({ length: 11 }).map((_, i) => {
                const on = i < Math.round(((count % dhikr.target) / dhikr.target) * 11) + (count > 0 ? 1 : 0)
                return (
                  <span
                    key={i}
                    className="h-1.5 rounded-full transition-all"
                    style={{ background: on ? skin.accent : 'rgba(0,0,0,.3)', boxShadow: on ? `0 0 8px ${skin.accent}` : 'none' }}
                  />
                )
              })}
            </div>
          </div>
          <p className="text-center text-[10px] muted mt-2">اضغط زر «تسبيح» في الجهاز</p>
        </div>
      )}

      <p className="text-center text-[12px] muted min-h-[18px]">{note || 'اضغط على الزر الذهبي للتسبيح'}</p>

      {/* اختيار الذكر */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">اختر الذكر</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {TASBIH_DHIKRS.map((d, i) => (
            <button
              key={d.id}
              onClick={() => { setDhikrIdx(i); setCount(0) }}
              className={`chip px-3 py-1.5 text-[11px] ${dhikrIdx === i ? 'chip-on' : ''}`}
            >
              {d.text}
            </button>
          ))}
        </div>
        <p className="text-[10px] muted mt-2">الهدف: {dhikr.target} تسبيحة في الدورة — إتمام الدورة يمنحك نورًا يوميًا.</p>
      </div>
    </div>
  )
}
