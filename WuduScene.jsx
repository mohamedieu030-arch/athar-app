import { useEffect, useRef, useState } from 'react'

// ── شخصية كرتونية متحركة تؤدّي خطوات الوضوء ──
// تعتمد على رسم SVG مع تحريك الأيدي بسلاسة بين الأوضاع

const SHOULDER_R = [72, 106] // يد الطفل اليمنى (يسار الشاشة)
const SHOULDER_L = [128, 106]
const ARM_LEN = 52

// أهداف الأيدي لكل خطوة
const POSES = [
  { r: [90, 118], l: [110, 118], water: null, eyes: 'open' }, // النية
  { r: [86, 152], l: [114, 152], water: [100, 164], eyes: 'open' }, // الكفان
  { r: [96, 82], l: [114, 152], water: [100, 74], eyes: 'open' }, // المضمضة
  { r: [99, 70], l: [114, 152], water: [100, 62], eyes: 'open' }, // الاستنشاق
  { r: [86, 66], l: [114, 66], water: [100, 58], eyes: 'shut' }, // الوجه
  { r: [122, 140], l: [74, 146], water: [98, 148], eyes: 'open' }, // الذراعان
  { r: [100, 34], l: [116, 152], water: [100, 36], eyes: 'open' }, // الرأس
  { r: [80, 58], l: [120, 58], water: [100, 52], eyes: 'open' }, // الأذنان
  { r: [96, 190], l: [118, 196], water: [106, 205], eyes: 'shut' }, // الرجلان
  { r: [80, 40], l: [120, 40], water: null, eyes: 'open', dua: true }, // الدعاء
]

const angle = (shoulder, hand) => {
  const dx = hand[0] - shoulder[0]
  const dy = hand[1] - shoulder[1]
  return (Math.atan2(-dx, dy) * 180) / Math.PI
}

export default function WuduScene({ step = 0, size = 190 }) {
  const pose = POSES[Math.max(0, Math.min(POSES.length - 1, step))]
  const [cur, setCur] = useState({ r: pose.r, l: pose.l, w: pose.water || pose.r })
  const rafRef = useRef(0)

  useEffect(() => {
    const from = { r: cur.r, l: cur.l, w: pose.water || cur.w }
    const to = { r: pose.r, l: pose.l, w: pose.water || cur.w }
    const start = performance.now()
    const dur = 480
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur)
      const e = 1 - Math.pow(1 - t, 3)
      setCur({ r: lerp(from.r, to.r, e), l: lerp(from.l, to.l, e), w: lerp(from.w, to.w, e) })
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  const armR = angle(SHOULDER_R, cur.r)
  const armL = angle(SHOULDER_L, cur.l)

  return (
    <svg viewBox="0 0 200 240" width={size} height={size * 1.2} className="wudu-bob select-none" role="img" aria-label="شخصية تتوضأ">
      <defs>
        <linearGradient id="thobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e9eef7" />
        </linearGradient>
        <linearGradient id="cap" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f7e7a8" />
          <stop offset="55%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#a97708" />
        </linearGradient>
        <radialGradient id="skin" cx="40%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ffe6cf" />
          <stop offset="100%" stopColor="#f3c9a8" />
        </radialGradient>
        <radialGradient id="drop" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#5fc4ef" />
        </radialGradient>
      </defs>

      {/* ظل */}
      <ellipse cx="100" cy="228" rx="44" ry="8" fill="#000" opacity="0.12" />

      {/* الرجلان */}
      <rect x="86" y="186" width="12" height="34" rx="6" fill="#cdd7e6" />
      <rect x="102" y="186" width="12" height="34" rx="6" fill="#cdd7e6" />
      <ellipse cx="92" cy="222" rx="10" ry="5" fill="#8a6a1f" />
      <ellipse cx="108" cy="222" rx="10" ry="5" fill="#8a6a1f" />

      {/* الثوب */}
      <path d="M74 104 q26 -12 52 0 l10 82 q-36 12 -72 0 z" fill="url(#thobe)" stroke="#d9e2ef" strokeWidth="1.5" />
      <path d="M100 104 v78" stroke="#e3eaf4" strokeWidth="1.2" />

      {/* الرقبة */} 
      <rect x="94" y="92" width="12" height="14" rx="6" fill="#f3c9a8" />

      {/* الرأس */}
      <circle cx="100" cy="66" r="27" fill="url(#skin)" stroke="#e7bb9a" strokeWidth="1.2" />
      {/* الطاقية الذهبية */}
      <path d="M73 62 a27 27 0 0 1 54 0 q-27 -12 -54 0" fill="url(#cap)" />
      <path d="M73 62 q27 -14 54 0" stroke="#f9ecb6" strokeWidth="1.4" fill="none" opacity="0.8" />

      {/* الوجه */}
      {pose.eyes === 'shut' ? (
        <>
          <path d="M86 68 q6 4 12 0" stroke="#3a2a12" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M104 68 q6 4 12 0" stroke="#3a2a12" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="91" cy="68" r="3.1" fill="#3a2a12" className="blink" />
          <circle cx="109" cy="68" r="3.1" fill="#3a2a12" className="blink" />
          <circle cx="92" cy="67" r="1" fill="#fff" />
          <circle cx="110" cy="67" r="1" fill="#fff" />
        </>
      )}
      <circle cx="82" cy="78" r="4" fill="#ff9db0" opacity="0.5" />
      <circle cx="118" cy="78" r="4" fill="#ff9db0" opacity="0.5" />
      <path d="M91 82 q9 7 18 0" stroke="#b3654a" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* الماء قطيرات متحركة */}
      {pose.water && (
        <g>
          <circle cx={cur.w[0] - 13} cy={cur.w[1] - 12} r="4.6" fill="url(#drop)" className="wudu-drop" style={{ animationDelay: '0ms' }} />
          <circle cx={cur.w[0]} cy={cur.w[1] - 16} r="5.6" fill="url(#drop)" className="wudu-drop" style={{ animationDelay: '320ms' }} />
          <circle cx={cur.w[0] + 13} cy={cur.w[1] - 12} r="4.2" fill="url(#drop)" className="wudu-drop" style={{ animationDelay: '640ms' }} />
          <ellipse cx={cur.w[0]} cy={cur.w[1] + 6} rx="16" ry="5" fill="#7fd8ff" opacity="0.45" className="wudu-splash" />
        </g>
      )}

      {/* دعاء: هالات نور */}
      {pose.dua && (
        <g className="wudu-splash">
          <circle cx="100" cy="34" r="22" fill="#f2b706" opacity="0.16" />
          <circle cx="100" cy="34" r="13" fill="#f2b706" opacity="0.24" />
        </g>
      )}

      {/* اليد اليمنى */}
      <g transform={`translate(${SHOULDER_R[0]} ${SHOULDER_R[1]})`}>
        <g transform={`rotate(${armR})`}>
          <rect x="-5.5" y="-4" width="11" height={ARM_LEN} rx="5.5" fill="url(#skin)" stroke="#e7bb9a" strokeWidth="1" />
          <circle cx="0" cy={ARM_LEN} r="8" fill="#ffe6cf" stroke="#e7bb9a" strokeWidth="1" />
        </g>
      </g>

      {/* اليد اليسرى */}
      <g transform={`translate(${SHOULDER_L[0]} ${SHOULDER_L[1]})`}>
        <g transform={`rotate(${armL})`}>
          <rect x="-5.5" y="-4" width="11" height={ARM_LEN} rx="5.5" fill="url(#skin)" stroke="#e7bb9a" strokeWidth="1" />
          <circle cx="0" cy={ARM_LEN} r="8" fill="#ffe6cf" stroke="#e7bb9a" strokeWidth="1" />
        </g>
      </g>
    </svg>
  )
}
