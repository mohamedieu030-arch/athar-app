import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Play, Square, Repeat, Gauge, Mic, ChevronLeft, ChevronRight, Eye, EyeOff,
  Loader2, Star, BookOpen, Sparkles, Volume2, RotateCw,
} from 'lucide-react'
import { SURAHS, surahById, JUZ_STARTS } from '../data/quran'
import { ayahAudioUrls, globalAyahNumber, reciterById, RECITERS } from '../data/reciters'
import { loadSurah } from '../data/quranCache'

// ── أقسام التحفيظ ──
const JUZ_AMMA = SURAHS.filter((s) => s.n >= 78)
const SELECTED = [
  { surah: 1, note: 'أمّ الكتاب' },
  { surah: 112, note: 'الإخلاص' },
  { surah: 113, note: 'الفلق' },
  { surah: 114, note: 'الناس' },
  { surah: 108, note: 'الكوثر' },
  { surah: 103, note: 'العصر' },
  { surah: 94, note: 'الشرح' },
  { surah: 95, note: 'التين' },
  { surah: 97, note: 'القدر' },
  { surah: 93, note: 'الضحى' },
  { surah: 87, note: 'الأعلى' },
  { surah: 111, note: 'المسد' },
]

const REPEATS = [1, 2, 3, 5]
const PAUSES = [2, 3, 5, 8]
const SPEEDS = [0.75, 1, 1.25]

export default function Hifz() {
  const [section, setSection] = useState('amma')
  const [openJuz, setOpenJuz] = useState(null)
  const [surah, setSurah] = useState(78)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [repeats, setRepeats] = useState(3)
  const [pause, setPause] = useState(3)
  const [speed, setSpeed] = useState(1)
  const [reciterId, setReciterId] = useState('minshawi')

  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState('idle') // idle | teacher | you | done
  const [round, setRound] = useState(1)
  const [activeAyah, setActiveAyah] = useState(1)
  const [countdown, setCountdown] = useState(0)
  const [hidden, setHidden] = useState(false)
  const [audioError, setAudioError] = useState(null)

  const stopRef = useRef(false)
  const audioRef = useRef(null)
  const abortRef = useRef(null)
  const timerRef = useRef(0)
  const tickRef = useRef(0)
  const listRef = useRef([])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    loadSurah(surah).then((r) => {
      if (!alive) return
      if (r.ok) {
        setData(r)
        listRef.current = r.ayahs
        setActiveAyah(r.ayahs[0]?.num || 1)
      } else setError(r.error)
      setLoading(false)
    })
    return () => { alive = false }
  }, [surah])

  const stopAll = useCallback(() => {
    stopRef.current = true
    const a = audioRef.current
    if (a) {
      a.onended = null
      a.onerror = null
      try { a.pause() } catch { /* تجاهل */ }
    }
    window.clearTimeout(timerRef.current)
    window.clearInterval(tickRef.current)
    if (abortRef.current) {
      try { abortRef.current('stopped') } catch { /* تجاهل */ }
      abortRef.current = null
    }
    setRunning(false)
    setPhase('idle')
    setCountdown(0)
  }, [])

  useEffect(() => () => stopAll(), [stopAll])

  // صوت آية واحدة بسرعة محدّدة، مع تجربة المصادر البديلة
  const playOnce = (ayahNum) =>
    new Promise((resolve) => {
      const urls = ayahAudioUrls(reciterId, surah, ayahNum, globalAyahNumber(surah, ayahNum))
      if (!urls.length) return resolve('error')
      let i = 0
      const attempt = () => {
        if (stopRef.current) return resolve('stopped')
        if (i >= urls.length) return resolve('error')
        const url = urls[i++]
        let a
        try {
          a = new Audio(url)
        } catch {
          return attempt()
        }
        a.playbackRate = speed
        a.preload = 'auto'
        audioRef.current = a
        abortRef.current = resolve
        a.onended = () => resolve('end')
        a.onerror = () => attempt()
        const p = a.play()
        if (p && p.catch) p.catch(() => attempt())
      }
      attempt()
    })

  const waitTurn = (secs) =>
    new Promise((resolve) => {
      abortRef.current = resolve
      let left = secs
      setCountdown(left)
      tickRef.current = window.setInterval(() => {
        left -= 1
        setCountdown(Math.max(0, left))
        if (left <= 0) {
          window.clearInterval(tickRef.current)
          resolve('end')
        }
      }, 1000)
      timerRef.current = window.setTimeout(() => {
        window.clearInterval(tickRef.current)
        resolve('end')
      }, secs * 1000 + 250)
    })

  const start = async () => {
    if (running) return stopAll()
    setAudioError(null)
    stopRef.current = false
    setRunning(true)
    let ayah = activeAyah || 1
    let list = listRef.current
    if (!list.length) return stopAll()

    while (!stopRef.current) {
      const idx = list.findIndex((x) => x.num === ayah)
      if (idx < 0) break

      for (let r = 1; r <= repeats && !stopRef.current; r++) {
        setRound(r)
        setPhase('teacher')
        setCountdown(0)
        const res = await playOnce(ayah)
        if (res === 'stopped' || stopRef.current) return
        if (res === 'error') {
          setAudioError(`تعذّر تشغيل تلاوة ${reciterById(reciterId).name} الآن — جرّب شيخًا آخر أو أعد المحاولة.`)
          return stopAll()
        }
        if (r < repeats || idx + 1 < list.length) {
          setPhase('you')
          const w = await waitTurn(pause)
          if (w === 'stopped' || stopRef.current) return
        }
      }

      if (idx + 1 >= list.length) {
        setPhase('done')
        setRunning(false)
        return
      }
      ayah = list[idx + 1].num
      setActiveAyah(ayah)
    }
  }

  const sections = [
    { id: 'amma', label: 'جزء عمّ' },
    { id: 'selected', label: 'آيات مختارة' },
    { id: 'juz', label: 'كل الأجزاء' },
  ]

  const current = useMemo(() => (data?.ayahs || []).find((a) => a.num === activeAyah), [data, activeAyah])

  const juzSurahs = (i) => {
    const from = JUZ_STARTS[i][0]
    const to = i + 1 < JUZ_STARTS.length ? JUZ_STARTS[i + 1][0] : 114
    const out = []
    for (let n = from; n <= to; n++) out.push(n)
    return [...new Set(out)]
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Link to="/kids" className="h-9 px-3 inline-flex items-center gap-1 rounded-full text-[11px]" style={{ border: '1px solid var(--line)' }}>
          <ChevronRight size={13} className="muted" /> ركن الصغار
        </Link>
        <Link to="/tasmee" className="h-9 px-3 inline-flex items-center gap-1 rounded-full text-[11px] btn-gold">
          <Mic size={12} /> اختبر تسميعي
        </Link>
      </div>

      <header className="card p-4" style={{ background: 'linear-gradient(135deg, rgba(212,175,55,.14), var(--surface))' }}>
        <h1 className="display text-2xl ink">تحفيظ الصغار بالصوت</h1>
        <p className="text-[11px] muted mt-1 leading-relaxed">
          الشيخ يتلو الآية، ثم يتوقف ليتلوها الطفل بدوره — وتُعاد تلقائيًا بعددٍ تحدّده وبسرعةٍ تختارها.
        </p>
      </header>

      {/* الأقسام */}
      <div className="flex gap-1.5 overflow-x-auto scroll-slim pb-1">
        {sections.map((s) => (
          <button key={s.id} onClick={() => setSection(s.id)} className={`chip px-3 py-1.5 text-[11px] shrink-0 ${section === s.id ? 'chip-on' : ''}`}>
            {s.label}
          </button>
        ))}
      </div>

      {/* اختيار السورة */}
      {section === 'amma' && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {JUZ_AMMA.map((s) => (
            <button
              key={s.n}
              onClick={() => { stopAll(); setSurah(s.n) }}
              className={`kids-tile p-2 text-center ${surah === s.n ? 'ring-gold' : ''}`}
              style={{ borderColor: '#ffe08a' }}
            >
              <span className="block text-[11.5px] font-extrabold ink truncate">{s.name}</span>
              <span className="block text-[9px] muted">{s.ayahs} آية</span>
            </button>
          ))}
        </div>
      )}

      {section === 'selected' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {SELECTED.map((s) => (
            <button
              key={s.surah}
              onClick={() => { stopAll(); setSurah(s.surah) }}
              className={`kids-tile p-2.5 text-right ${surah === s.surah ? 'ring-gold' : ''}`}
              style={{ borderColor: '#b6f0c4' }}
            >
              <span className="block text-[11.5px] font-extrabold ink">سورة {surahById(s.surah)?.name}</span>
              <span className="block text-[9.5px] muted">{s.note}</span>
            </button>
          ))}
        </div>
      )}

      {section === 'juz' && (
        <div className="space-y-1.5">
          {JUZ_STARTS.map(([s, a], i) => (
            <div key={i} className="card-flat overflow-hidden">
              <button onClick={() => setOpenJuz(openJuz === i ? null : i)} className="w-full px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold ink">الجزء {i + 1}</span>
                <span className="text-[10px] muted">يبدأ من {surahById(s)?.name} — الآية {a}</span>
                <ChevronLeft size={13} className={`muted transition ${openJuz === i ? '-rotate-90' : ''}`} />
              </button>
              {openJuz === i && (
                <div className="px-2.5 pb-2.5 grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {juzSurahs(i).map((n) => (
                    <button
                      key={n}
                      onClick={() => { stopAll(); setSurah(n) }}
                      className={`card-flat px-2 py-1.5 text-[10.5px] truncate ${surah === n ? 'ring-gold' : ''}`}
                    >
                      {surahById(n)?.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* الإعدادات */}
      <section className="card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Star size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">إعدادات الدرس</h2>
        </div>

        <div>
          <p className="text-[10.5px] muted mb-1.5">عدد مرات التكرار لكل آية</p>
          <div className="flex gap-1.5">
            {REPEATS.map((r) => (
              <button key={r} onClick={() => setRepeats(r)} className={`chip px-3 py-1.5 text-[11px] ${repeats === r ? 'chip-on' : ''}`}>{r}×</button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10.5px] muted mb-1.5">مهلة «دورك» بعد كل تلاوة</p>
          <div className="flex gap-1.5">
            {PAUSES.map((p) => (
              <button key={p} onClick={() => setPause(p)} className={`chip px-3 py-1.5 text-[11px] ${pause === p ? 'chip-on' : ''}`}>{p} ثانية</button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10.5px] muted mb-1.5 inline-flex items-center gap-1"><Gauge size={11} /> سرعة تلاوة الشيخ</p>
          <div className="flex gap-1.5">
            {SPEEDS.map((s) => (
              <button key={s} onClick={() => setSpeed(s)} className={`chip px-3 py-1.5 text-[11px] ${speed === s ? 'chip-on' : ''}`}>
                {s === 1 ? 'عادي' : `${s}×`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10.5px] muted mb-1.5">الشيخ المعلّم</p>
          <div className="flex gap-1.5 overflow-x-auto scroll-slim pb-1">
            {RECITERS.slice(0, 6).map((r) => (
              <button key={r.id} onClick={() => setReciterId(r.id)} className={`chip px-2.5 py-1.5 text-[10.5px] shrink-0 ${reciterId === r.id ? 'chip-on' : ''}`}>
                {r.golden ? '✦ ' : ''}{r.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* لوحة الدرس */}
      <section className="card p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[13px] font-extrabold ink">سورة {surahById(surah)?.name}</h2>
          <button onClick={() => setHidden((v) => !v)} className="chip px-2.5 py-1 text-[10px] inline-flex items-center gap-1">
            {hidden ? <EyeOff size={11} /> : <Eye size={11} />} {hidden ? 'أظهر النص' : 'أخفِ النص'}
          </button>
        </div>

        {loading && (
          <div className="space-y-2 py-4">
            <Loader2 size={18} className="animate-spin gold mx-auto" />
          </div>
        )}
        {error && !loading && (
          <div className="text-center py-3">
            <p className="text-[11px] muted">{error}</p>
            <button onClick={() => { setLoading(true); setSurah(surah) }} className="btn-ghost mt-2 px-3 py-1.5 text-[11px] inline-flex items-center gap-1">
              <RotateCw size={11} /> إعادة المحاولة
            </button>
          </div>
        )}

        {!loading && data && (
          <>
            {/* مؤشّر الدور */}
            <div
              className="rounded-2xl p-3 mb-2 text-center transition-all"
              style={{
                background:
                  phase === 'teacher' ? 'linear-gradient(135deg, rgba(212,175,55,.18), var(--surface-2))'
                    : phase === 'you' ? 'linear-gradient(135deg, rgba(127,216,255,.22), var(--surface-2))'
                      : phase === 'done' ? 'linear-gradient(135deg, rgba(126,217,162,.25), var(--surface-2))'
                        : 'var(--surface-2)',
              }}
            >
              {phase === 'teacher' && (
                <p className="text-[11.5px] font-extrabold gold-deep inline-flex items-center gap-1.5">
                  <Volume2 size={13} /> الشيخ يتلو — الآية {activeAyah} • مرة {round} من {repeats}
                </p>
              )}
              {phase === 'you' && (
                <p className="text-[11.5px] font-extrabold inline-flex items-center gap-1.5" style={{ color: '#2f8fd0' }}>
                  <Mic size={13} /> دورك الآن — رُدَّ الآية {countdown > 0 ? `(${countdown})` : ''}
                </p>
              )}
              {phase === 'done' && (
                <p className="text-[11.5px] font-extrabold inline-flex items-center gap-1.5" style={{ color: '#1f9d58' }}>
                  <Sparkles size={13} /> أتممتَ السورة — ما شاء الله! أعدها لتثبيت الحفظ
                </p>
              )}
              {phase === 'idle' && !running && (
                <p className="text-[11px] muted">اضغط «ابدأ الدرس» ليبدأ الشيخ ثم يأتي دورك</p>
              )}
            </div>

            {/* نص الآية */}
            <div className="quran text-center px-2 py-4 rounded-2xl" style={{ background: 'var(--surface-2)', fontSize: '1.25rem', lineHeight: 2.2, minHeight: 96 }}>
              {hidden ? (
                <span className="text-[13px] muted" style={{ fontFamily: 'Tajawal' }}>النص مخفيّ للاختبار — استمع وردّ من حفظك</span>
              ) : (
                <>
                  {(current?.text || '')}
                  <span className="inline-grid place-items-center align-middle mx-1 text-[11px] rounded-full" style={{ width: 24, height: 24, border: '1px solid currentColor', opacity: 0.7, fontFamily: 'Tajawal' }}>
                    {activeAyah}
                  </span>
                </>
              )}
            </div>

            {/* أزرار التحكم */}
            <div className="flex gap-2 mt-3">
              <button onClick={start} className={`flex-1 py-3 rounded-2xl text-[12.5px] font-extrabold inline-flex items-center justify-center gap-2 ${running ? '' : 'btn-gold'}`}
                style={running ? { background: 'var(--surface-2)', color: 'var(--ink)', border: '1px solid var(--line)' } : undefined}>
                {running ? <><Square size={13} /> إيقاف الدرس</> : <><Play size={13} /> ابدأ الدرس</>}
              </button>
              <button
                onClick={() => { stopAll(); setActiveAyah(Math.max(1, activeAyah - 1)) }}
                className="px-3 rounded-2xl"
                style={{ border: '1px solid var(--line)' }}
                aria-label="الآية السابقة"
              >
                <ChevronRight size={15} className="muted" />
              </button>
              <button
                onClick={() => {
                  stopAll()
                  const list = data.ayahs
                  const i = list.findIndex((x) => x.num === activeAyah)
                  if (i + 1 < list.length) setActiveAyah(list[i + 1].num)
                }}
                className="px-3 rounded-2xl"
                style={{ border: '1px solid var(--line)' }}
                aria-label="الآية التالية"
              >
                <ChevronLeft size={15} className="gold" />
              </button>
            </div>

            {audioError && <p className="text-[11px] mt-2 text-center" style={{ color: '#c0562f' }}>{audioError}</p>}

            {/* قائمة الآيات */}
            <div className="mt-3 max-h-52 overflow-y-auto scroll-slim space-y-1">
              {data.ayahs.map((a) => (
                <button
                  key={a.num}
                  onClick={() => { stopAll(); setActiveAyah(a.num) }}
                  className={`w-full text-right px-2.5 py-2 rounded-xl text-[11.5px] flex items-center gap-2 ${a.num === activeAyah ? 'gold-bg ring-gold' : ''}`}
                  style={{ background: a.num === activeAyah ? undefined : 'var(--surface-2)' }}
                >
                  <span className="h-6 w-6 shrink-0 grid place-items-center rounded-full text-[9.5px] font-extrabold" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}>{a.num}</span>
                  <span className="quran truncate min-w-0" style={{ fontSize: '0.95rem' }}>{a.text}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Link to="/tasmee" className="card-flat p-3.5 flex items-center justify-between">
          <span className="text-[12px] ink inline-flex items-center gap-2"><Mic size={13} className="gold" /> قسم التسميع التفاعلي — سجّل وأعد السماع</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
        <Link to="/mushaf" className="card-flat p-3.5 flex items-center justify-between">
          <span className="text-[12px] ink inline-flex items-center gap-2"><BookOpen size={13} className="gold" /> المصحف للقراءة</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
      </div>
    </div>
  )
}
