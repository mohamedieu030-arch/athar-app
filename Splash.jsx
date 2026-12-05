import { useEffect, useState } from 'react'

// شاشة افتتاح أنيقة تظهر عند فتح التطبيق ثم تنصرف بهدوء
export default function Splash() {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setLeaving(true), 1900)
    return () => clearTimeout(t)
  }, [])

  return (
    <div
      className={`fixed inset-0 z-[80] grid place-items-center overflow-hidden ${leaving ? 'splash-out' : ''}`}
      style={{
        background:
          'radial-gradient(circle at 50% 30%, #fffdf6 0%, #f8f1de 42%, #efe2c2 78%, #e8d8b2 100%)',
      }}
      aria-label="أثر"
    >
      {/* زخرفة خلفية */}
      <div className="absolute inset-0 splash-weave opacity-[0.16]" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-72 rounded-full splash-halo" />

      <div className="relative flex flex-col items-center px-8">
        {/* قوس ذهبي مرسوم */}
        <svg viewBox="0 0 200 200" className="w-[210px] h-[210px] absolute -top-6" aria-hidden="true">
          <defs>
            <linearGradient id="splashGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f7e7a8" />
              <stop offset="45%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#a97708" />
            </linearGradient>
          </defs>
          <path
            d="M100 24 C60 24 34 56 34 98 L34 176 L166 176 L166 98 C166 56 140 24 100 24 Z"
            fill="none"
            stroke="url(#splashGold)"
            strokeWidth="1.6"
            className="splash-arch"
          />
          <path
            d="M100 40 C70 40 50 64 50 96 L50 162 L150 162 L150 96 C150 64 130 40 100 40 Z"
            fill="none"
            stroke="#b8860b"
            strokeWidth="0.8"
            opacity="0.55"
            className="splash-arch splash-arch-2"
          />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <circle
              key={i}
              cx={100 + Math.cos((i / 7) * Math.PI * 2 - Math.PI / 2) * 44}
              cy={100 + Math.sin((i / 7) * Math.PI * 2 - Math.PI / 2) * 44}
              r="2"
              fill="#d4af37"
              opacity="0.5"
              className="splash-star"
              style={{ animationDelay: `${300 + i * 110}ms` }}
            />
          ))}
        </svg>

        <div className="relative text-center pt-10">
          <h1 className="display splash-title text-[4.6rem] leading-none gold-text">أثر</h1>
          <p className="splash-sub text-[12px] mt-3 tracking-wide" style={{ color: '#8a6d20' }}>
            مساحةٌ للقرآن والذكر والورد اليومي
          </p>
          <div className="splash-line mx-auto mt-4 h-[1.5px] w-24 rounded-full" style={{ background: 'linear-gradient(90deg, transparent, #b8860b, transparent)' }} />
          <p className="quran splash-sub mt-4 text-[13px]" style={{ color: '#7d6a3a' }}>
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        </div>
      </div>

      <p className="absolute bottom-8 text-[10px] splash-sub" style={{ color: '#9c8452' }}>
        تمت بواسطه <span className="font-bold" style={{ color: '#b8860b' }}>mohamed barka</span>
      </p>
    </div>
  )
}
