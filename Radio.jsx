import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Radio as RadioIcon, Play, Pause, Volume2, VolumeX, ArrowRight, Headphones,
  RotateCw, Timer, Music4, Sparkles,
} from 'lucide-react'
import { awardMission } from '../hooks/useProfile'

// بثّ إذاعة القرآن الكريم من القاهرة — سرعات بثٍّ بديلة في حال تعذّر أحدها
const STATIONS = [
  {
    id: 'cairo',
    name: 'إذاعة القرآن الكريم من القاهرة',
    sub: 'البثّ الرسمي — تلاواتٌ على مدار الساعة',
    tag: 'الأساسي',
    url: 'https://n0e.radiojar.com/8s5u5tpdtwzuv',
  },
  {
    id: 'cairo-b',
    name: 'نسخة بثٍّ بديلة',
    sub: 'نفس الإذاعة — استخدمها إن لم يعمل الأساسي',
    tag: 'بديل ١',
    url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
  },
  {
    id: 'cairo-c',
    name: 'نسخة بثٍّ ثانية',
    sub: 'خيارٌ ثالث للاتصالات الضعيفة',
    tag: 'بديل ٢',
    url: 'https://n02.radiojar.com/8s5u5tpdtwzuv',
  },
]

function WaveBars({ on }) {
  return (
    <span className="flex items-end gap-[3px] h-7">
      {[0.15, 0.4, 0.7, 1, 0.75, 0.45, 0.25].map((h, i) => (
        <span
          key={i}
          className={on ? 'wave-bar' : ''}
          style={{
            width: 3,
            height: `${h * 100}%`,
            borderRadius: 999,
            background: on ? '#e3be5e' : 'rgba(227,190,94,.35)',
            animationDelay: `${i * 90}ms`,
          }}
        />
      ))}
    </span>
  )
}

export default function Radio() {
  const audioRef = useRef(null)
  const [station, setStation] = useState(STATIONS[0])
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [muted, setMuted] = useState(false)
  const [sleep, setSleep] = useState(0)
  const sleepRef = useRef(0)

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
      }
    }
  }, [])

  // مؤقّت النوم
  useEffect(() => {
    sleepRef.current = sleep
    if (sleep <= 0) return
    const started = Date.now()
    const t = setInterval(() => {
      if (Date.now() - started >= sleepRef.current * 60000) {
        stop()
        setSleep(0)
      }
    }, 5000)
    return () => clearInterval(t)
  }, [sleep])

  const start = (st = station) => {
    setErr('')
    setLoading(true)
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
    }
    const a = new Audio(st.url)
    a.preload = 'none'
    a.volume = muted ? 0 : 0.9
    audioRef.current = a
    a.onplaying = () => {
      setLoading(false)
      setPlaying(true)
      awardMission('radio').catch(() => {})
    }
    a.onerror = () => {
      setLoading(false)
      setPlaying(false)
      setErr('لم يستجب هذا البثّ الآن. جرّب نسخة بثٍّ بديلة من القائمة بالأسفل.')
    }
    a.onstalled = () => setLoading(true)
    a.play()
      .then(() => {
        setLoading(false)
        setPlaying(true)
      })
      .catch(() => {
        setLoading(false)
        setPlaying(false)
        setErr('تعذّر بدء البثّ. قد يحتاج المتصفح إلى لمسةٍ ثانية، أو جرّب نسخة بثٍّ بديلة.')
      })
  }

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
      audioRef.current = null
    }
    setPlaying(false)
    setLoading(false)
  }

  const toggle = () => {
    if (playing || loading) stop()
    else start(station)
  }

  const switchStation = (st) => {
    setStation(st)
    if (playing || loading) start(st)
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    if (audioRef.current) audioRef.current.volume = next ? 0 : 0.9
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[12px]" style={{ border: '1px solid var(--line)' }}>
          <ArrowRight size={14} className="muted" /> الرئيسية
        </Link>
        <Link to="/quran/1?ayah=1" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[11px]" style={{ border: '1px solid var(--line)' }}>
          <Headphones size={13} className="gold" /> تلاوة المنشاوي
        </Link>
      </div>

      <header className="fade-up text-center">
        <h1 className="display text-3xl md:text-4xl ink">إذاعة القرآن الكريم</h1>
        <p className="text-[11px] muted mt-1">من القاهرة — على مدار الساعة</p>
      </header>

      {/* الجهاز */}
      <section
        className="fade-up relative overflow-hidden rounded-[1.9rem] p-5 md:p-7 radio-glow"
        style={{
          background: 'linear-gradient(150deg, #1b1509 0%, #2c210d 48%, #14100a 100%)',
          border: '1px solid rgba(212,175,55,.42)',
        }}
      >
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full floaty" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.32), transparent 70%)' }} />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #f7e7a8 0 1px, transparent 1px 9px)' }} />

        <div className="relative flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[10px]" style={{ color: '#c9b485' }}>قناة مباشرة</p>
            <p className="text-[15px] md:text-lg font-extrabold truncate" style={{ color: '#fbf1d4' }}>{station.name}</p>
            <p className="text-[10px] mt-0.5" style={{ color: '#a99770' }}>{playing ? 'البثّ يعمل الآن' : loading ? 'جارٍ الاتصال بالبثّ…' : 'اضغط للاستماع'}</p>
          </div>
          <WaveBars on={playing} />
        </div>

        <div className="relative mt-5 flex items-center gap-3">
          <button
            onClick={toggle}
            className="h-16 w-16 shrink-0 grid place-items-center rounded-full transition active:scale-95"
            style={{ background: 'linear-gradient(145deg,#f9ecb6,#d4af37 46%,#a97708)', boxShadow: '0 18px 36px -18px rgba(212,175,55,.95)' }}
            aria-label={playing ? 'إيقاف' : 'تشغيل'}
          >
            {loading ? <RotateCw size={24} color="#2a1c04" className="animate-spin" /> : playing ? <Pause size={24} color="#2a1c04" /> : <Play size={24} color="#2a1c04" />}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 h-8">
              {Array.from({ length: 26 }).map((_, i) => (
                <span
                  key={i}
                  className={playing ? 'wave-bar' : ''}
                  style={{
                    flex: 1,
                    height: `${18 + Math.abs(Math.sin(i * 1.3)) * 82}%`,
                    borderRadius: 999,
                    background: playing ? 'rgba(227,190,94,.85)' : 'rgba(227,190,94,.22)',
                    animationDelay: `${(i % 7) * 80}ms`,
                  }}
                />
              ))}
            </div>
            <div className="flex items-center justify-between mt-2">
              <button onClick={toggleMute} className="text-[10px] inline-flex items-center gap-1" style={{ color: '#c9b485' }}>
                {muted ? <VolumeX size={13} /> : <Volume2 size={13} />} {muted ? 'صامت' : 'الصوت'}
              </button>
              <button
                onClick={() => setSleep(sleep ? 0 : 30)}
                className="text-[10px] inline-flex items-center gap-1"
                style={{ color: sleep ? '#7cf2b0' : '#c9b485' }}
              >
                <Timer size={13} /> {sleep ? `يتوقف بعد ${sleep} دقيقة` : 'مؤقّت النوم'}
              </button>
            </div>
          </div>
        </div>

        {err && (
          <div className="relative mt-4 rounded-xl p-2.5 flex items-start gap-2" style={{ background: 'rgba(0,0,0,.35)', border: '1px solid rgba(212,175,55,.3)' }}>
            <p className="text-[10px] leading-relaxed flex-1" style={{ color: '#e8d6a8' }}>{err}</p>
            <button onClick={() => start(station)} className="text-[10px] shrink-0" style={{ color: '#e3be5e' }}>إعادة</button>
          </div>
        )}
      </section>

      {/* البثوث */}
      <section className="fade-up card p-4" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <RadioIcon size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">البثوث المتاحة</h2>
        </div>
        <div className="space-y-2">
          {STATIONS.map((st) => {
            const on = station.id === st.id
            return (
              <button
                key={st.id}
                onClick={() => switchStation(st)}
                className="w-full text-right p-3 rounded-2xl flex items-center gap-3 transition"
                style={{
                  background: on ? 'var(--gold-soft)' : 'var(--surface-2)',
                  border: `1px solid ${on ? 'var(--gold)' : 'var(--line)'}`,
                }}
              >
                <span className="h-9 w-9 shrink-0 grid place-items-center rounded-full" style={{ background: on ? 'var(--gold)' : 'var(--surface)' }}>
                  <RadioIcon size={15} style={{ color: on ? '#1e1408' : 'var(--gold)' }} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-bold ink truncate">{st.name}</span>
                  <span className="block text-[10px] muted truncate">{st.sub}</span>
                </span>
                <span className="text-[9px] shrink-0 px-2 py-0.5 rounded-full" style={{ background: 'var(--surface)', color: 'var(--gold-deep)', border: '1px solid var(--line)' }}>
                  {st.tag}
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-[10px] muted mt-3 leading-relaxed">
          البثّ يأتي من مصدرٍ خارجي؛ إن تعذّر أحد الروابط فاختر نسخةً بديلة. جودة البثّ تتوقف على سرعة اتصالك.
        </p>
      </section>

      {/* بدائل داخلية */}
      <section className="fade-up grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ animationDelay: '100ms' }}>
        <Link to="/quran/1?ayah=1" className="card p-4 flex items-center gap-3">
          <span className="h-10 w-10 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}>
            <Headphones size={17} className="gold" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-bold ink">المصحف بصوت المنشاوي</span>
            <span className="block text-[10px] muted">تلاوة آية بآية كاملة</span>
          </span>
        </Link>
        <Link to="/quran" className="card p-4 flex items-center gap-3">
          <span className="h-10 w-10 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}>
            <Music4 size={17} className="gold" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-bold ink">كل الشيوخ</span>
            <span className="block text-[10px] muted">٢٨ قارئًا وبحثٌ بالاسم</span>
          </span>
        </Link>
      </section>

      <p className="text-center text-[10px] muted inline-flex items-center justify-center gap-1 w-full">
        <Sparkles size={11} className="gold" /> الاستماع يمنحك مهمة يومية في المتجر
      </p>
    </div>
  )
}
