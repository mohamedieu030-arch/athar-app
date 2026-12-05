import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mic, Square, Eye, EyeOff, Play, Pause, RotateCw, Check, X, ChevronRight,
  Volume2, Sparkles, Loader2, ShieldCheck, BookOpen, Trash2,
} from 'lucide-react'
import { SURAHS, surahById } from '../data/quran'
import { loadSurah } from '../data/quranCache'
import { useProfile } from '../hooks/useProfile'

const COUNTS = [1, 3, 5]
const BARS = 26

export default function Tasmee() {
  const { profile, save } = useProfile()
  const [surah, setSurah] = useState(112)
  const [startAyah, setStartAyah] = useState(1)
  const [count, setCount] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [hidden, setHidden] = useState(true)
  const [recording, setRecording] = useState(false)
  const [levels, setLevels] = useState(() => new Array(BARS).fill(0.08))
  const [clipUrl, setClipUrl] = useState(null)
  const [clipPlaying, setClipPlaying] = useState(false)
  const [micError, setMicError] = useState(null)
  const [seconds, setSeconds] = useState(0)
  const [verdict, setVerdict] = useState(null)

  const streamRef = useRef(null)
  const recRef = useRef(null)
  const chunksRef = useRef([])
  const ctxRef = useRef(null)
  const analyserRef = useRef(null)
  const rafRef = useRef(0)
  const secTimerRef = useRef(0)
  const clipRef = useRef(null)

  const stats = profile?.tasmeeStats || { good: 0, tries: 0 }

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    loadSurah(surah).then((r) => {
      if (!alive) return
      if (r.ok) setData(r)
      else setError(r.error)
      setLoading(false)
    })
    return () => { alive = false }
  }, [surah])

  const targets = useMemo(() => {
    if (!data) return []
    const from = Math.max(1, startAyah)
    return data.ayahs.filter((a) => a.num >= from && a.num < from + count)
  }, [data, startAyah, count])

  const cleanupRecording = useCallback(() => {
    window.cancelAnimationFrame(rafRef.current)
    window.clearInterval(secTimerRef.current)
    if (recRef.current && recRef.current.state !== 'inactive') {
      try { recRef.current.stop() } catch { /* تجاهل */ }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => { try { t.stop() } catch { /* تجاهل */ } })
      streamRef.current = null
    }
    if (ctxRef.current) {
      try { ctxRef.current.close() } catch { /* تجاهل */ }
      ctxRef.current = null
    }
    analyserRef.current = null
  }, [])

  useEffect(() => () => {
    cleanupRecording()
    if (clipRef.current) { try { clipRef.current.pause() } catch { /* تجاهل */ } }
  }, [cleanupRecording])

  const start = async () => {
    setMicError(null)
    setVerdict(null)
    cleanupRecording()
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('هذا المتصفح لا يسمح بالتسجيل من الميكروفون. جرّب متصفحًا آخر أو نسخة التطبيق المثبّتة.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      // مؤشّر الصوت الحيّ
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (Ctx) {
        const ctx = new Ctx()
        ctxRef.current = ctx
        const src = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 512
        analyser.smoothingTimeConstant = 0.75
        src.connect(analyser)
        analyserRef.current = analyser
        const buf = new Uint8Array(analyser.frequencyBinCount)
        let frame = 0
        const loop = () => {
          if (!analyserRef.current) return
          analyserRef.current.getByteFrequencyData(buf)
          frame += 1
          // تحديث الرسم ~٣٠ مرة في الثانية: حيّ بما يكفي وخفيف على الجهاز
          if (frame % 2 === 0) {
            const step = Math.floor(buf.length / BARS)
            const next = []
            for (let i = 0; i < BARS; i++) {
              let sum = 0
              for (let j = 0; j < step; j++) sum += buf[i * step + j]
              next.push(Math.max(0.06, Math.min(1, sum / step / 170)))
            }
            setLevels(next)
          }
          rafRef.current = window.requestAnimationFrame(loop)
        }
        loop()
      }

      const mr = new MediaRecorder(stream)
      recRef.current = mr
      chunksRef.current = []
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunksRef.current.push(e.data) }
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' })
        if (blob.size > 0) {
          setClipUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev)
            return URL.createObjectURL(blob)
          })
        }
      }
      mr.start()
      setRecording(true)
      setSeconds(0)
      secTimerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch (e) {
      const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
      setMicError(
        denied
          ? 'لم يُسمح بالوصول إلى الميكروفون. اسمح به من إعدادات المتصفح ثم أعد المحاولة.'
          : 'تعذّر تشغيل الميكروفون على هذا الجهاز.'
      )
      cleanupRecording()
    }
  }

  const stop = () => {
    setRecording(false)
    if (recRef.current && recRef.current.state !== 'inactive') {
      try { recRef.current.stop() } catch { /* تجاهل */ }
    }
    cleanupRecording()
    setLevels(new Array(BARS).fill(0.08))
  }

  const playClip = () => {
    if (!clipUrl) return
    if (clipPlaying && clipRef.current) {
      clipRef.current.pause()
      setClipPlaying(false)
      return
    }
    if (!clipRef.current) {
      clipRef.current = new Audio(clipUrl)
      clipRef.current.onended = () => setClipPlaying(false)
    }
    if (clipRef.current.src !== clipUrl) {
      clipRef.current.src = clipUrl
    }
    const p = clipRef.current.play()
    if (p && p.then) p.then(() => setClipPlaying(true)).catch(() => setClipPlaying(false))
    else setClipPlaying(true)
  }

  const judge = async (good) => {
    setVerdict(good ? 'good' : 'again')
    const next = {
      good: (stats.good || 0) + (good ? 1 : 0),
      tries: (stats.tries || 0) + 1,
    }
    await save({ tasmeeStats: next })
  }

  const resetClip = () => {
    if (clipRef.current) { try { clipRef.current.pause() } catch { /* تجاهل */ } }
    clipRef.current = null
    setClipPlaying(false)
    setClipUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setVerdict(null)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Link to="/kids" className="h-9 px-3 inline-flex items-center gap-1 rounded-full text-[11px]" style={{ border: '1px solid var(--line)' }}>
          <ChevronRight size={13} className="muted" /> ركن الصغار
        </Link>
        <Link to="/hifz" className="h-9 px-3 inline-flex items-center gap-1 rounded-full text-[11px]" style={{ border: '1px solid var(--line)' }}>
          <BookOpen size={12} className="gold" /> التحفيظ بالصوت
        </Link>
      </div>

      <header className="card p-4" style={{ background: 'linear-gradient(135deg, rgba(212,175,55,.14), var(--surface))' }}>
        <h1 className="display text-2xl ink">التسميع التفاعلي</h1>
        <p className="text-[11px] muted mt-1 leading-relaxed">
          اقرأ من حفظك وأنت تُخفى النص، ثم أعد سماع تسجيلك وقارنه بالآية. تسجيلك يبقى على جهازك ولا يُرسَل لأي مكان.
        </p>
        {stats.tries > 0 && (
          <p className="text-[10.5px] gold-deep mt-1.5 inline-flex items-center gap-1">
            <Sparkles size={11} /> محاولاتك: {stats.tries} • أتممتَ بنجاح: {stats.good}
          </p>
        )}
      </header>

      {/* اختيار المقطع */}
      <section className="card p-3.5 space-y-3">
        <div>
          <p className="text-[10.5px] muted mb-1.5">السورة</p>
          <select
            value={surah}
            onChange={(e) => { setSurah(Number(e.target.value)); setStartAyah(1) }}
            className="w-full card-flat px-3 py-2.5 text-[12.5px] ink outline-none"
          >
            {SURAHS.map((s) => (
              <option key={s.n} value={s.n}>{s.n}. {s.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="text-[10.5px] muted mb-1.5">من الآية</p>
            <select
              value={startAyah}
              onChange={(e) => setStartAyah(Number(e.target.value))}
              className="w-full card-flat px-3 py-2.5 text-[12.5px] ink outline-none"
            >
              {(data?.ayahs || []).map((a) => (
                <option key={a.num} value={a.num}>{a.num}</option>
              ))}
            </select>
          </div>
          <div>
            <p className="text-[10.5px] muted mb-1.5">عدد الآيات</p>
            <div className="flex gap-1.5">
              {COUNTS.map((c) => (
                <button key={c} onClick={() => setCount(c)} className={`chip px-3 py-2 text-[11px] ${count === c ? 'chip-on' : ''}`}>{c}</button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* الآيات المطلوبة */}
      <section className="card p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[12.5px] font-extrabold ink">
            المطلوب تسميعه • سورة {surahById(surah)?.name}
          </h2>
          <button onClick={() => setHidden((v) => !v)} className={`chip px-2.5 py-1 text-[10px] inline-flex items-center gap-1 ${hidden ? 'chip-on' : ''}`}>
            {hidden ? <EyeOff size={11} /> : <Eye size={11} />} {hidden ? 'أظهر' : 'أخفِ'}
          </button>
        </div>

        {loading && <div className="py-6 text-center"><Loader2 size={18} className="animate-spin gold mx-auto" /></div>}
        {error && !loading && (
          <div className="text-center py-3">
            <p className="text-[11px] muted">{error}</p>
            <button onClick={() => setSurah(surah)} className="btn-ghost mt-2 px-3 py-1.5 text-[11px] inline-flex items-center gap-1"><RotateCw size={11} /> إعادة المحاولة</button>
          </div>
        )}

        {!loading && !error && (
          <div className="quran text-center leading-[2.2] px-1" style={{ fontSize: '1.22rem' }}>
            {targets.map((a) => (
              <p key={a.num} className="mb-1.5" style={{ transition: 'filter .2s', filter: hidden ? 'blur(7px)' : 'none', opacity: hidden ? 0.55 : 1 }}>
                {a.text}
                <span className="inline-grid place-items-center align-middle mx-1 text-[11px] rounded-full" style={{ width: 22, height: 22, border: '1px solid currentColor', opacity: 0.7, fontFamily: 'Tajawal' }}>
                  {a.num}
                </span>
              </p>
            ))}
            {hidden && <p className="text-[10px] muted" style={{ fontFamily: 'Tajawal' }}>النص مموّه للاختبار — اضغط «أظهر» عند المراجعة</p>}
          </div>
        )}
      </section>

      {/* التسجيل */}
      <section className="card p-4 text-center">
        {/* مؤشّر الصوت */}
        <div className="flex items-end justify-center gap-[3px] h-16 mb-3" aria-hidden>
          {levels.map((l, i) => (
            <span
              key={i}
              className="rounded-full transition-[height] duration-75"
              style={{
                width: 5,
                height: `${Math.max(6, l * 100)}%`,
                background: recording
                  ? 'linear-gradient(180deg, var(--gold), var(--gold-deep))'
                  : 'var(--surface-2)',
                opacity: recording ? 0.55 + l * 0.45 : 0.7,
              }}
            />
          ))}
        </div>

        <button
          onClick={recording ? stop : start}
          className={`h-20 w-20 rounded-full grid place-items-center mx-auto transition ${recording ? '' : 'btn-gold'}`}
          style={recording ? { background: 'linear-gradient(145deg,#ff8f7a,#d9482a)', boxShadow: '0 0 0 10px rgba(217,72,42,.14)' } : undefined}
          aria-label={recording ? 'إيقاف التسجيل' : 'بدء التسجيل'}
        >
          {recording ? <Square size={26} color="#fff" /> : <Mic size={28} />}
        </button>

        <p className="text-[11px] muted mt-2.5">
          {recording ? `يُسجّل الآن… ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'اضغط الميكروفون وابدأ التسميع من حفظك'}
        </p>

        {micError && <p className="text-[11px] mt-2 leading-relaxed" style={{ color: '#c0562f' }}>{micError}</p>}

        {clipUrl && (
          <div className="mt-3 flex items-center gap-2">
            <button onClick={playClip} className="btn-gold flex-1 py-2.5 text-[12px] inline-flex items-center justify-center gap-1.5">
              {clipPlaying ? <Pause size={13} /> : <Play size={13} />} {clipPlaying ? 'إيقاف' : 'أعد سماع تسجيلي'}
            </button>
            <button onClick={resetClip} className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }} aria-label="حذف التسجيل">
              <Trash2 size={14} className="muted" />
            </button>
          </div>
        )}

        {clipUrl && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={() => judge(true)}
              className="py-2.5 rounded-2xl text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5"
              style={{ background: verdict === 'good' ? '#7ed9a2' : 'var(--surface-2)', color: verdict === 'good' ? '#0b3d24' : 'var(--ink)', border: '1px solid var(--line)' }}
            >
              <Check size={13} /> قرأتُها صحيحة
            </button>
            <button
              onClick={() => judge(false)}
              className="py-2.5 rounded-2xl text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5"
              style={{ background: verdict === 'again' ? 'rgba(255,157,176,.35)' : 'var(--surface-2)', color: 'var(--ink)', border: '1px solid var(--line)' }}
            >
              <X size={13} /> أحتاج إعادة
            </button>
          </div>
        )}

        {verdict === 'good' && (
          <p className="text-[11.5px] font-extrabold mt-2 inline-flex items-center gap-1" style={{ color: '#1f9d58' }}>
            <Sparkles size={12} /> ما شاء الله — ثبّت الحفظ بمقطعٍ آخر
          </p>
        )}
        {verdict === 'again' && (
          <p className="text-[11.5px] font-extrabold mt-2 inline-flex items-center gap-1" style={{ color: '#b07d00' }}>
            <Volume2 size={12} /> استمع للشيخ مرة أخرى ثم أعد التسميع
          </p>
        )}

        <p className="text-[9.5px] muted mt-3 inline-flex items-center gap-1 leading-relaxed">
          <ShieldCheck size={10} className="gold" /> التسجيل يُحفظ في ذاكرة جهازك فقط، ولا يُرفع إلى أي خدمة.
        </p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Link to="/hifz" className="card-flat p-3.5 flex items-center justify-between">
          <span className="text-[12px] ink">تحفيظ الصغار — درس الشيخ والتلميذ</span>
          <ChevronRight size={14} className="muted" />
        </Link>
        <Link to="/tilawat" className="card-flat p-3.5 flex items-center justify-between">
          <span className="text-[12px] ink">تلاوات الشيوخ للمراجعة</span>
          <ChevronRight size={14} className="muted" />
        </Link>
      </div>
    </div>
  )
}
