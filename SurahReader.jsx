import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
  ArrowRight, Play, Pause, BookOpen, Bookmark, Share2, Copy, X, Type,
  RotateCw, Volume2, VolumeX, SkipForward, SkipBack, Check, Lock, ChevronLeft, ChevronRight,
  AlignJustify, Sparkles, Radio as RadioIcon, Headphones, BookMarked, Minus, Plus,
} from 'lucide-react'
import { fetchSurah, fetchTafsir, prefetchSurah } from '../api'
import { surahById } from '../data/quran'
import { ayahAudioUrls, reciterById, GOLDEN_RECITER, RECITERS } from '../data/reciters'
import { MUSHAF_THEMES } from '../data/store'
import { db } from '../lib/db'
import { useProfile, awardMission, ownsItem } from '../hooks/useProfile'
import { usePageSound } from '../hooks/usePageSound'
import { useZoom } from '../hooks/useReadingPrefs'
import { player } from '../hooks/usePlayer'
import { useReciter } from './Quran'

const FLIP_MS = 720

// ── صفحة المصحف: تُعاد رسمها فقط حين يتغيّر محتواها فعلاً ──
const MushafPage = memo(function MushafPage({
  ayahs, pageNo, pageCount, surahName, honor, theme, playing, onTapAyah, dense, zoom = 1,
}) {
  const juz = ayahs[0]?.juz
  return (
    <div className={`mushaf-page relative p-4 md:p-6 read-${theme} paper-edge`} style={{ minHeight: '58vh' }}>
      <span className="mushaf-frame" aria-hidden />
      <div className="relative z-10">
        <div className="flex items-center justify-between text-[10px] mb-2" style={{ opacity: 0.72 }}>
          <span className="truncate">سورة {surahName}</span>
          <span className="shrink-0 mx-2 px-2 py-0.5 rounded-full" style={{ border: '1px solid currentColor', opacity: 0.85 }}>
            صفحة {pageNo}
          </span>
          <span className="truncate">{juz ? `الجزء ${juz}` : ''}</span>
        </div>
        {honor && (
          <p
            className="quran text-center text-[1.05rem] mb-3 pb-2"
            style={{ borderBottom: '1px solid currentColor', borderColor: 'rgba(140,116,60,.35)' }}
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        )}

        <div className="space-y-0.5">
          {ayahs.map((a) => (
            <p
              key={a.num}
              onClick={() => onTapAyah(a)}
              className={`quran cursor-pointer rounded-lg px-1 transition ${playing === a.num ? 'gold-bg' : ''}`}
              style={{ fontSize: `${((dense ? 1.05 : 1.2) * zoom).toFixed(2)}rem`, lineHeight: 2.28 }}
            >
              {a.text}
              <span
                className="inline-grid place-items-center align-middle mx-1 rounded-full"
                style={{ width: '1.5em', height: '1.5em', fontSize: '0.55em', border: '1px solid currentColor', opacity: 0.7, fontFamily: 'Tajawal' }}
              >
                {a.num}
              </span>
            </p>
          ))}
        </div>

        <div className="flex items-center justify-center mt-4">
          <span className="text-[10px]" style={{ opacity: 0.55 }}>
            {pageCount ? `${pageNo}` : ''}
          </span>
        </div>
      </div>
    </div>
  )
})

export default function SurahReader() {
  const { surah: surahParam } = useParams()
  const n = Number(surahParam)
  const meta = surahById(n)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const jumpAyah = Number(params.get('ayah') || 0)

  const [reciter, pickReciter] = useReciter()
  const { profile, save } = useProfile()
  const pageSound = usePageSound()
  const { zoom, inc, dec, setZoom } = useZoom()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sel, setSel] = useState(null)
  const [tafsir, setTafsir] = useState(null)
  const [playing, setPlaying] = useState(0)
  const [audioErr, setAudioErr] = useState(null)
  const [showThemes, setShowThemes] = useState(false)
  const [showSound, setShowSound] = useState(false)
  const [mode, setMode] = useState(() => localStorage.getItem('athar.readMode') || 'pages')
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  // ── حالة التقليب ──
  const [idx, setIdx] = useState(0)
  const [leaf, setLeaf] = useState(null) // { dir: 'next' | 'prev', to }
  const [progress, setProgress] = useState(0)
  const [settling, setSettling] = useState(false)

  const busyRef = useRef(false)
  const dragRef = useRef(null)
  const progressRef = useRef(0)
  const timerRef = useRef(0)
  const idxRef = useRef(0)
  const movedRef = useRef(false)
  const upRef = useRef(null)
  const audioRef = useRef(null)
  const preloaderRef = useRef(null)
  const playingRef = useRef(0)
  const dataRef = useRef(null)
  const reciterRef = useRef(reciter)
  const rememberRef = useRef(() => {})
  const scrollAyahRefs = useRef({})

  const reciterName = useMemo(() => reciterById(reciter).name, [reciter])
  const theme = profile?.mushafTheme || 'madinah'

  useEffect(() => { reciterRef.current = reciter }, [reciter])
  useEffect(() => { idxRef.current = idx }, [idx])
  useEffect(() => { dataRef.current = data }, [data])

  // ── تحميل النص (مرة واحدة في حياة الجهاز، ثم من الذاكرة المحلية) ──
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    setData(null)
    fetchSurah(n).then((r) => {
      if (!alive) return
      if (r.ok) {
        setData(r)
        // تجهيز السورة التالية مسبقًا
        prefetchSurah(n + 1 <= 114 ? n + 1 : 1)
      } else setError(r.error)
      setLoading(false)
    })
    return () => { alive = false }
  }, [n])

  useEffect(() => { localStorage.setItem('athar.readMode', mode) }, [mode])
  useEffect(() => { awardMission('quran').catch(() => {}) }, [n])

  // ── الصفحات على أرقام صفحات المصحف الحقيقية ──
  const pages = useMemo(() => {
    if (!data) return []
    const map = new Map()
    data.ayahs.forEach((a) => {
      const key = a.page || Math.ceil(a.num / 5)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(a)
    })
    return [...map.entries()].map(([page, ayahs]) => ({ page, ayahs }))
  }, [data])

  useEffect(() => {
    if (!pages.length) return
    const target = jumpAyah || 1
    const i = pages.findIndex((p) => p.ayahs.some((a) => a.num === target))
    setIdx(i >= 0 ? i : 0)
  }, [pages, jumpAyah])

  useEffect(() => {
    if (mode !== 'scroll' || !data || !jumpAyah) return
    const el = scrollAyahRefs.current[jumpAyah]
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260)
  }, [mode, data, jumpAyah])

  // ── تنظيف الصوت والمؤقّت ──
  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current)
      const a = audioRef.current
      if (a) {
        a.onended = null
        a.onerror = null
        a.pause()
        audioRef.current = null
      }
      if (preloaderRef.current) preloaderRef.current = null
    }
  }, [])

  useEffect(() => { progressRef.current = progress }, [progress])

  const rememberAyah = (num) => {
    db.upsert(
      'resume',
      {
        kind: 'quran',
        surah: n,
        ayah: num,
        surahName: meta?.name || '',
        label: `سورة ${meta?.name || ''} — الآية ${num}`,
        href: `/quran/${n}?ayah=${num}`,
        at: new Date().toISOString(),
      },
      'me'
    ).catch(() => {})
  }
  rememberRef.current = rememberAyah

  const onTapAyah = useCallback((a) => {
    if (movedRef.current) { movedRef.current = false; return }
    setSel(a)
    rememberRef.current(a.num)
  }, [])

  // ── التقليب ──
  const commit = (to) => {
    setIdx(to)
    setLeaf(null)
    setProgress(0)
    setSettling(false)
    busyRef.current = false
    const p = pages[to]
    if (p && p.ayahs[0]) rememberAyah(p.ayahs[0].num)
  }

  const startFlip = (dir, to) => {
    if (busyRef.current || to < 0 || to >= pages.length || to === idxRef.current) return
    busyRef.current = true
    pageSound.play(1)
    setLeaf({ dir, to })
    setSettling(true)
    setProgress(0)
    if (navigator.vibrate) navigator.vibrate(8)
    requestAnimationFrame(() => requestAnimationFrame(() => setProgress(1)))
    timerRef.current = window.setTimeout(() => commit(to), FLIP_MS + 80)
  }

  const goTo = (to) => {
    if (to === idxRef.current) return
    if (Math.abs(to - idxRef.current) === 1) startFlip(to > idxRef.current ? 'next' : 'prev', to)
    else {
      setIdx(to)
      setLeaf(null)
      setProgress(0)
      setSettling(false)
      busyRef.current = false
    }
  }

  // ── السحب: تمسك الورقة فتتبع يدك ──
  const onPointerDown = (e) => {
    if (mode !== 'pages' || !pages.length || busyRef.current) return
    movedRef.current = false
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      w: (e.currentTarget && e.currentTarget.clientWidth) || 340,
      dir: null,
      to: 0,
      dx: 0,
      t: performance.now(),
    }
  }

  const onPointerMove = (e) => {
    const d = dragRef.current
    if (!d || busyRef.current) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    d.dx = dx

    if (!d.dir) {
      if (Math.abs(dx) < 10) return
      // سحبٌ رأسي أكثر منه أفقي: نترك الصفحة تمرّ للتمرير
      if (Math.abs(dx) < Math.abs(dy) * 1.15) return
      // اتجاه القراءة العربية: الصفحة التالية تُسحب إلى اليمين
      const dir = dx > 0 ? 'next' : 'prev'
      const to = dir === 'next' ? idxRef.current + 1 : idxRef.current - 1
      if (to < 0 || to >= pages.length) { d.dir = 'blocked'; return }
      d.dir = dir
      d.to = to
      movedRef.current = true
      setSettling(false)
      setLeaf({ dir, to })
      pageSound.play(0.3)
    }
    if (d.dir === 'blocked') return

    const p = Math.min(1, Math.abs(dx) / (d.w * 0.55))
    progressRef.current = p
    setProgress(p)
  }

  const onPointerUp = () => {
    const d = dragRef.current
    dragRef.current = null
    if (!d || !d.dir || d.dir === 'blocked') return
    const dt = Math.max(1, performance.now() - d.t)
    const speed = Math.abs(d.dx) / dt // بكسل/مللي ثانية
    const p = progressRef.current
    const finish = p > 0.3 || speed > 0.5
    busyRef.current = true
    setSettling(true)
    if (finish) {
      pageSound.play(1)
      setProgress(1)
      timerRef.current = window.setTimeout(() => commit(d.to), FLIP_MS)
    } else {
      pageSound.play(0.25)
      setProgress(0)
      timerRef.current = window.setTimeout(() => {
        setLeaf(null)
        setSettling(false)
        busyRef.current = false
      }, FLIP_MS * 0.85)
    }
  }
  upRef.current = onPointerUp

  // رفع الإصبع خارج الصفحة لا يترك الورقة معلّقة في منتصف الهواء
  useEffect(() => {
    const release = () => { if (upRef.current) upRef.current() }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [])

  // ── الصوت: مصدر أساسي ثم بدائل ثم نسخة أخفض جودة ──
  const killAudio = () => {
    const a = audioRef.current
    if (a) {
      a.onended = null
      a.onerror = null
      try { a.pause() } catch { /* تجاهل */ }
      audioRef.current = null
    }
    preloaderRef.current = null
  }

  const stopAudio = () => {
    killAudio()
    playingRef.current = 0
    setPlaying(0)
  }

  const followPage = (num) => {
    if (mode !== 'pages') return
    const target = pages.findIndex((pg) => pg.ayahs.some((a) => a.num === num))
    if (target >= 0 && target !== idxRef.current && !busyRef.current) goTo(target)
  }

  const prefetchAyah = (num) => {
    const list = (dataRef.current && dataRef.current.ayahs) || []
    const next = list.find((a) => a.num === num + 1)
    if (!next) return
    const urls = ayahAudioUrls(reciterRef.current, n, next.num, next.global)
    if (!urls.length || typeof Audio !== 'function') return
    try {
      const p = new Audio(urls[0])
      p.preload = 'auto'
      preloaderRef.current = p
    } catch { /* تجاهل */ }
  }

  const playAyah = (num, chain = true) => {
    const list = (dataRef.current && dataRef.current.ayahs) || []
    const ayah = list.find((a) => a.num === num)
    if (!ayah) return

    const wasPlayingThis = playingRef.current === num
    // لا يبقى المشغّل العام يعمل في وقت واحد مع تلاوة الصفحة
    try { player.pause() } catch { /* تجاهل */ }
    killAudio()
    if (wasPlayingThis && !chain) {
      playingRef.current = 0
      setPlaying(0)
      return
    }

    setAudioErr(null)
    const urls = ayahAudioUrls(reciterRef.current, n, num, ayah.global)
    let i = 0

    const attempt = () => {
      if (i >= urls.length) {
        setAudioErr(`تعذّر تشغيل تلاوة ${reciterById(reciterRef.current).name} الآن — جرّب «صوت المنشاوي» أو اختر قارئًا آخر من المكتبة.`)
        playingRef.current = 0
        setPlaying(0)
        return
      }
      const url = urls[i++]
      let audio
      try {
        audio = new Audio(url)
      } catch {
        attempt()
        return
      }
      audio.preload = 'auto'
      audioRef.current = audio

      audio.onended = () => {
        if (audioRef.current !== audio) return
        const nextNum = num + 1
        if (chain && list.some((a) => a.num === nextNum)) playAyah(nextNum, true)
        else {
          playingRef.current = 0
          setPlaying(0)
        }
      }
      audio.onerror = () => {
        if (audioRef.current === audio) attempt()
      }
      const started = audio.play()
      if (started && started.then) {
        started
          .then(() => {
            if (audioRef.current !== audio) return
            playingRef.current = num
            setPlaying(num)
            rememberAyah(num)
            prefetchAyah(num)
            followPage(num)
          })
          .catch(() => {
            if (audioRef.current === audio) attempt()
          })
      }
    }
    attempt()
  }

  const switchReciter = (id) => {
    pickReciter(id)
    reciterRef.current = id
    const cur = playingRef.current
    if (cur) setTimeout(() => playAyah(cur, true), 60)
  }

  const playWholeSurah = () => playAyah(1, true)

  const playPage = () => {
    const p = pages[idx]
    if (!p) return
    const first = p.ayahs.find((a) => a.num === playing)
    playAyah(first ? first.num : p.ayahs[0].num, true)
  }

  const openTafsir = async (ayah) => {
    setTafsir({ loading: true, ayah })
    const r = await fetchTafsir(n, ayah.num)
    if (r.ok) setTafsir({ loading: false, text: r.text, edition: r.edition })
    else setTafsir({ loading: false, error: r.error })
  }

  const doBookmark = async (ayah) => {
    await db.insert('bookmarks', { surah: n, surahName: meta?.name || '', ayah: ayah.num, text: ayah.text }).catch(() => {})
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)
  }

  const doCopy = async (ayah) => {
    try {
      await navigator.clipboard.writeText(`${ayah.text}\n﴿ سورة ${meta?.name} — الآية ${ayah.num} ﴾`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const doShare = async (ayah) => {
    const text = `${ayah.text}\n﴿ سورة ${meta?.name} — الآية ${ayah.num} ﴾\n— من تطبيق أثر`
    if (navigator.share) {
      try { await navigator.share({ text }); return } catch { /* dismissed */ }
    }
    doCopy(ayah)
  }

  const pickTheme = async (t) => {
    if (t.price > 0 && !ownsItem(profile, t.id)) {
      navigate('/store')
      return
    }
    await save({ mushafTheme: t.id })
    setShowThemes(false)
  }

  // ── هندسة الورقة ──
  const basePage = pages[leaf ? leaf.to : idx] || null
  const leafPage = leaf ? pages[idx] : null
  const angle = leaf ? (leaf.dir === 'next' ? -180 * progress : 180 * progress) : 0
  const lift = Math.sin(progress * Math.PI) * 12
  const bend = (leaf ? (leaf.dir === 'next' ? -1 : 1) : 1) * Math.sin(progress * Math.PI) * 3.2
  const honorBase = (leaf ? leaf.to : idx) === 0 && n !== 1 && n !== 9

  const sheet = sel && createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={() => setSel(null)}
    >
      <div
        className="w-full max-w-md p-5 pop-in"
        style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <p className="text-[11px] muted">سورة {meta?.name} — الآية</p>
            <p className="display text-xl gold-text">{sel.num}</p>
          </div>
          <button onClick={() => setSel(null)} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <X size={15} className="muted" />
          </button>
        </div>
        <p className="quran text-[1.05rem] leading-[2.1] ink text-right mb-4 line-clamp-4">{sel.text}</p>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => openTafsir(sel)} className="card-tint p-3 flex items-center gap-2 text-right">
            <BookOpen size={16} className="gold" /> <span className="text-[12px] ink font-bold">التفسير</span>
          </button>
          <button onClick={() => playAyah(sel.num, true)} className="card-tint p-3 flex items-center gap-2 text-right">
            {playing === sel.num ? <Pause size={16} className="gold" /> : <Play size={16} className="gold" />}
            <span className="text-[12px] ink font-bold">{playing === sel.num ? 'إيقاف' : 'تلاوة'}</span>
          </button>
          <button onClick={() => doBookmark(sel)} className="card-tint p-3 flex items-center gap-2 text-right">
            <Bookmark size={16} className="gold" /> <span className="text-[12px] ink font-bold">{saved ? 'تم الحفظ' : 'علامة عند القراءة'}</span>
          </button>
          <button onClick={() => doCopy(sel)} className="card-tint p-3 flex items-center gap-2 text-right">
            <Copy size={16} className="gold" /> <span className="text-[12px] ink font-bold">{copied ? 'تم النسخ' : 'نسخ'}</span>
          </button>
          <button onClick={() => doShare(sel)} className="card-tint p-3 flex items-center gap-2 text-right col-span-2">
            <Share2 size={16} className="gold" /> <span className="text-[12px] ink font-bold">مشاركة الآية</span>
          </button>
        </div>
        <p className="text-[10px] muted mt-3">القارئ الحالي: {reciterName}</p>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )

  const tafsirSheet = tafsir && createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={() => setTafsir(null)}
    >
      <div
        className="w-full max-w-lg p-5 pop-in"
        style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="gold" />
            <h3 className="text-sm font-extrabold ink">التفسير الميسّر</h3>
          </div>
          <button onClick={() => setTafsir(null)} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <X size={15} className="muted" />
          </button>
        </div>
        {tafsir.loading && (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => <div key={i} className="shimmer h-4 rounded-lg" />)}
          </div>
        )}
        {tafsir.error && (
          <div className="card-tint p-4 text-center">
            <p className="text-xs muted leading-relaxed">{tafsir.error}</p>
            <button onClick={() => tafsir.ayah && openTafsir(tafsir.ayah)} className="btn-ghost mt-2 px-3 py-1.5 text-[11px] inline-flex items-center gap-1">
              <RotateCw size={12} /> إعادة المحاولة
            </button>
          </div>
        )}
        {tafsir.text && (
          <>
            <p className="text-[13px] leading-[2] ink" style={{ textAlign: 'justify' }}>{tafsir.text}</p>
            <p className="text-[10px] muted mt-3">المصدر: {tafsir.edition} — مجمع الملك فهد لطباعة المصحف الشريف</p>
          </>
        )}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )

  return (
    <div className="space-y-3">
      {/* الشريط العلوي */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Link to="/quran" className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[12px]" style={{ border: '1px solid var(--line)' }}>
          <ArrowRight size={14} className="muted" /> السور
        </Link>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowThemes((v) => !v)} className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[11px]" style={{ border: '1px solid var(--line)' }}>
            <Type size={14} className="gold" /> الشكل
          </button>
          <button
            onClick={() => setShowSound((v) => !v)}
            className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[11px]"
            style={{ border: '1px solid var(--line)' }}
            aria-label="صوت تقليب الورق"
          >
            {pageSound.muted ? <VolumeX size={14} className="muted" /> : <Volume2 size={14} className="gold" />}
            حفيف الورق
          </button>
          <div className="h-10 inline-flex items-center gap-1 rounded-full px-1.5" style={{ border: '1px solid var(--line)' }}>
            <button onClick={dec} className="h-7 w-7 grid place-items-center rounded-full" aria-label="تصغير خط المصحف">
              <Minus size={13} className="muted" />
            </button>
            <button onClick={() => setZoom(1)} className="text-[10px] muted tabular-nums w-9 text-center" aria-label="حجم الخط الافتراضي">
              {Math.round(zoom * 100)}%
            </button>
            <button onClick={inc} className="h-7 w-7 grid place-items-center rounded-full" aria-label="تكبير خط المصحف">
              <Plus size={13} className="gold" />
            </button>
          </div>
          <button
            onClick={() => setMode(mode === 'pages' ? 'scroll' : 'pages')}
            className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[11px]"
            style={{ border: '1px solid var(--line)' }}
          >
            {mode === 'pages' ? <AlignJustify size={14} className="gold" /> : <BookOpen size={14} className="gold" />}
            {mode === 'pages' ? 'تمرير' : 'صفحات'}
          </button>
          <button onClick={() => (playing ? stopAudio() : playPage())} className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full text-[11px] btn-gold">
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? 'إيقاف' : 'تشغيل'}
          </button>
        </div>
      </div>

      {/* ضبط صوت الورق */}
      {showSound && (
        <div className="pop-in card p-3 flex items-center gap-3">
          <button
            onClick={() => pageSound.setMuted(!pageSound.muted)}
            className="h-9 px-3 rounded-full text-[11px] inline-flex items-center gap-1.5 shrink-0"
            style={{ border: '1px solid var(--line)' }}
          >
            {pageSound.muted ? <VolumeX size={13} className="muted" /> : <Volume2 size={13} className="gold" />}
            {pageSound.muted ? 'مكتوم' : 'مسموع'}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(pageSound.volume * 100)}
            onChange={(e) => pageSound.setVolume(Number(e.target.value) / 100)}
            className="flex-1 accent-[var(--gold)]"
            aria-label="مستوى صوت حفيف الورق"
          />
          <span className="text-[10px] muted tabular-nums w-8 text-center">{Math.round(pageSound.volume * 100)}%</span>
          <button onClick={() => pageSound.play(1)} className="chip px-2.5 py-1 text-[10px] shrink-0">جرّب</button>
        </div>
      )}

      {/* أشكال المصحف */}
      {showThemes && (
        <div className="pop-in card p-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-bold ink">أشكال المصحف</p>
            <Link to="/store" className="text-[10px] gold-deep inline-flex items-center gap-1">
              <Sparkles size={11} /> المزيد في المتجر
            </Link>
          </div>
          <div className="flex gap-2 overflow-x-auto scroll-slim pb-1">
            {MUSHAF_THEMES.map((t) => {
              const locked = t.price > 0 && !ownsItem(profile, t.id)
              return (
                <button key={t.id} onClick={() => pickTheme(t)} className="shrink-0 w-[104px] text-right">
                  <span className={`block h-16 rounded-lg read-${t.id} grid place-items-center relative`} style={{ borderWidth: 1 }}>
                    <span className="text-[10px] font-bold">﷽</span>
                    {locked && (
                      <span className="absolute top-1 left-1 h-4 w-4 grid place-items-center rounded-full" style={{ background: 'rgba(0,0,0,.5)' }}>
                        <Lock size={9} color="#f5d980" />
                      </span>
                    )}
                    {theme === t.id && (
                      <span className="absolute bottom-1 right-1 h-4 w-4 grid place-items-center rounded-full" style={{ background: 'var(--gold)' }}>
                        <Check size={10} color="#1e1408" />
                      </span>
                    )}
                  </span>
                  <span className="block text-[10px] mt-1 truncate" style={{ color: theme === t.id ? 'var(--gold-deep)' : 'var(--muted)', fontWeight: theme === t.id ? 700 : 400 }}>
                    {t.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <header className="text-center py-1">
        <h1 className="display text-2xl md:text-3xl ink">سورة {meta?.name}</h1>
        <p className="text-[11px] muted mt-0.5">
          {meta?.type} • {meta?.ayahs} آية • القارئ: <span className="gold-deep font-bold">{reciterName}</span>
        </p>
      </header>

      {/* بطاقة الصوت */}
      <div className="card p-3 md:p-4 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              pickReciter(GOLDEN_RECITER)
              reciterRef.current = GOLDEN_RECITER
              setTimeout(() => playWholeSurah(), 40)
            }}
            className="btn-gold px-3.5 py-2.5 text-[12px] inline-flex items-center gap-1.5"
          >
            <Headphones size={14} /> استمع للسورة كاملة — المنشاوي
          </button>
          <button onClick={playWholeSurah} className="btn-ghost px-3 py-2.5 text-[11px] inline-flex items-center gap-1.5">
            <Play size={12} className="gold" /> تشغيل كامل بصوت {reciterName}
          </button>
          <button
            onClick={() => {
              stopAudio()
              player.play({ surah: n, ayah: 1, reciterId: reciter })
            }}
            className="btn-ghost px-3 py-2.5 text-[11px] inline-flex items-center gap-1.5"
          >
            <Headphones size={12} className="gold" /> تشغيل في الخلفية
          </button>
          <Link to="/radio" className="btn-ghost px-3 py-2.5 text-[11px] inline-flex items-center gap-1.5">
            <RadioIcon size={12} className="gold" /> إذاعة القرآن
          </Link>
        </div>
        <p className="text-[10px] muted leading-relaxed">
          التلاوة متتابعة من أول السورة إلى آخرها آيةً آية، وتُحمَّل الآية التالية قبل انتهاء الحالية. لكل قارئ أكثر من مصدر صوتي بديل، فإن تعذّر مصدرٌ انتقل التطبيق إلى غيره تلقائيًا.
        </p>
        <div className="flex gap-1.5 overflow-x-auto scroll-slim pt-1 pb-0.5">
          {RECITERS.slice(0, 3).map((r) => (
            <button
              key={r.id}
              onClick={() => switchReciter(r.id)}
              className={`shrink-0 chip px-2.5 py-1.5 text-[10px] ${reciter === r.id ? 'chip-on' : ''}`}
            >
              {r.golden ? '✦ ' : ''}{r.name}
            </button>
          ))}
          <Link to="/quran" className="shrink-0 chip px-2.5 py-1.5 text-[10px]">كل الشيوخ والبحث</Link>
        </div>
      </div>

      {audioErr && (
        <div className="card-tint p-3 flex items-center gap-2">
          <Volume2 size={14} className="gold shrink-0" />
          <p className="text-[11px] muted flex-1">{audioErr}</p>
          <button
            onClick={() => {
              pickReciter(GOLDEN_RECITER)
              reciterRef.current = GOLDEN_RECITER
              setTimeout(() => playWholeSurah(), 40)
            }}
            className="chip px-2.5 py-1 text-[10px] shrink-0"
          >
            صوت المنشاوي
          </button>
          <button onClick={() => setAudioErr(null)}><X size={14} className="muted" /></button>
        </div>
      )}

      {loading && (
        <div className="card p-5 space-y-3">
          <div className="shimmer h-6 rounded-lg w-1/2 mx-auto" />
          {[...Array(6)].map((_, i) => <div key={i} className="shimmer h-10 rounded-xl" />)}
        </div>
      )}

      {error && !loading && (
        <div className="card p-6 text-center">
          <p className="text-xs muted leading-relaxed">{error}</p>
          <button
            onClick={() => { setLoading(true); setError(null); fetchSurah(n).then((r) => { if (r.ok) setData(r); else setError(r.error); setLoading(false) }) }}
            className="btn-gold mt-3 px-4 py-2 text-[12px] inline-flex items-center gap-1.5"
          >
            <RotateCw size={13} /> إعادة المحاولة
          </button>
        </div>
      )}

      {/* وضع الصفحات: ورقٌ يُقلَّب */}
      {data && mode === 'pages' && pages.length > 0 && (
        <div className="select-text">
          <div
            className="mushaf-stage relative rounded-[1.5rem]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {/* الصفحة التي تحتها */}
            <div className="relative z-0 rounded-[1.5rem] overflow-hidden">
              {basePage && (
                <MushafPage
                  ayahs={basePage.ayahs}
                  pageNo={basePage.page}
                  pageCount={pages.length}
                  surahName={meta?.name}
                  honor={honorBase}
                  theme={theme}
                  playing={playing}
                  onTapAyah={onTapAyah}
                  dense={basePage.ayahs.length > 6}
                  zoom={zoom}
                />
              )}
            </div>

            {/* ظلّ الورقة المرفوعة */}
            {leaf && (
              <div
                className={`mushaf-under-shadow ${leaf.dir === 'prev' ? 'flip-left' : ''}`}
                style={{ opacity: Math.min(1, progress * 1.35) }}
              />
            )}

            {/* الورقة المقلوبة */}
            {leaf && leafPage && (
              <div
                className={`mushaf-leaf absolute inset-0 z-20 ${leaf.dir === 'next' ? 'from-right' : 'from-left'}`}
                style={{
                  transform: `rotateY(${angle}deg) translateZ(${lift}px)`,
                  transition: settling ? `transform ${FLIP_MS}ms cubic-bezier(.26,.06,.24,1)` : 'none',
                  pointerEvents: 'none',
                }}
              >
                <div style={{ transform: `skewY(${bend}deg)`, transformOrigin: leaf.dir === 'next' ? 'right center' : 'left center' }}>
                  <MushafPage
                    ayahs={leafPage.ayahs}
                    pageNo={leafPage.page}
                    pageCount={pages.length}
                    surahName={meta?.name}
                    honor={idx === 0 && n !== 1 && n !== 9}
                    theme={theme}
                    playing={playing}
                    onTapAyah={onTapAyah}
                    dense={leafPage.ayahs.length > 6}
                    zoom={zoom}
                  />
                </div>
                <div
                  className="mushaf-bend"
                  style={{
                    opacity: Math.min(0.9, progress * 1.05),
                    background:
                      leaf.dir === 'next'
                        ? 'linear-gradient(90deg, rgba(0,0,0,0) 34%, rgba(60,40,10,.22) 74%, rgba(40,26,6,.52) 100%)'
                        : 'linear-gradient(270deg, rgba(0,0,0,0) 34%, rgba(60,40,10,.22) 74%, rgba(40,26,6,.52) 100%)',
                  }}
                />
                <div
                  className="mushaf-sheen"
                  style={{
                    left: leaf.dir === 'next' ? 'auto' : 0,
                    right: leaf.dir === 'next' ? 0 : 'auto',
                    opacity: Math.min(0.7, progress * 0.9),
                  }}
                />
              </div>
            )}

            <span className="mushaf-edge left" aria-hidden />
            <span className="mushaf-edge right" aria-hidden />
          </div>

          {/* أدوات التقليب */}
          <div className="flex items-center justify-between gap-2 mt-3">
            <button
              onClick={() => goTo(idx - 1)}
              disabled={idx === 0}
              className="btn-ghost px-4 py-2.5 text-[11px] inline-flex items-center gap-1 disabled:opacity-40"
            >
              <ChevronRight size={14} /> السابقة
            </button>
            <span className="text-[11px] muted tabular-nums">صفحة {basePage?.page || 1} • {idx + 1} / {pages.length}</span>
            <button
              onClick={() => goTo(idx + 1)}
              disabled={idx >= pages.length - 1}
              className="btn-gold px-4 py-2.5 text-[11px] inline-flex items-center gap-1 disabled:opacity-40"
            >
              التالية <ChevronLeft size={14} />
            </button>
          </div>
          <p className="text-center text-[10px] muted mt-1.5">
            اسحب الورقة إلى اليمين للصفحة التالية، وإلى اليسار للسابقة — تتبع إصبعك ثم تكمل أو ترتدّ كما في المصحف الحقيقي
          </p>

          {idx >= pages.length - 1 && (
            <div className="flex justify-center mt-2">
              <Link to={`/quran/${n < 114 ? n + 1 : 1}`} className="btn-ghost px-4 py-2 text-[11px] inline-flex items-center gap-1.5">
                <BookMarked size={13} className="gold" />
                {n < 114 ? `السورة التالية: ${surahById(n + 1)?.name}` : 'العودة إلى الفاتحة'}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* وضع التمرير */}
      {data && mode === 'scroll' && (
        <div className={`p-4 md:p-6 read-${theme} paper-edge select-text`}>
          {n !== 1 && n !== 9 && (
            <p className="quran text-center text-lg mb-4 pb-3" style={{ borderBottom: '1px solid currentColor', borderColor: 'rgba(140,116,60,.35)' }}>
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
          )}
          <div className="space-y-1">
            {data.ayahs.map((a) => (
              <p
                key={a.num}
                ref={(el) => { scrollAyahRefs.current[a.num] = el }}
                onClick={() => onTapAyah(a)}
                className={`quran cursor-pointer rounded-xl px-1 py-0.5 transition ${jumpAyah === a.num ? 'gold-bg' : playing === a.num ? 'gold-bg' : ''}`}
                style={{ color: 'inherit', fontSize: `${(1.35 * zoom).toFixed(2)}rem`, lineHeight: 2.3 }}
              >
                {a.text}
                <span className="inline-grid place-items-center align-middle mx-1 text-[11px] rounded-full" style={{ width: 24, height: 24, border: '1px solid currentColor', opacity: 0.75, fontFamily: 'Tajawal' }}>
                  {a.num}
                </span>
              </p>
            ))}
          </div>
          <p className="text-center text-[10px] mt-5 opacity-70">﴿ صدق الله العظيم ﴾</p>
        </div>
      )}

      {/* شريط الصوت */}
      {playing > 0 && (
        <div className="sticky bottom-2 z-30 rounded-2xl px-3 py-2.5 flex items-center gap-2" style={{ background: 'var(--surface)', border: '1px solid var(--gold)', boxShadow: '0 16px 34px -22px rgba(0,0,0,.6)' }}>
          <span className="h-9 w-9 shrink-0 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}>
            <Volume2 size={15} className="gold" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold ink truncate">{reciterName}</p>
            <p className="text-[10px] muted">الآية {playing} • {meta?.name}</p>
          </div>
          <button onClick={() => playAyah(Math.max(1, playing - 1), true)} className="h-8 w-8 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <SkipBack size={13} className="muted" />
          </button>
          <button onClick={stopAudio} className="h-8 w-8 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <Pause size={13} className="gold" />
          </button>
          <button onClick={() => playAyah(Math.min(data?.ayahs.length || 1, playing + 1), true)} className="h-8 w-8 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <SkipForward size={13} className="gold" />
          </button>
        </div>
      )}

      {saved && <p className="text-center text-[11px] gold-deep">✓ تم وضع العلامة عند هذه الآية</p>}

      {sheet}
      {tafsirSheet}
    </div>
  )
}
