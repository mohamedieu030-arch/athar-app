import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
  ArrowRight, Search, Bookmark, X, BookOpen, Type, Minus, Plus, List, Layers,
  ChevronLeft, ChevronRight, RotateCw, Play, Copy, Share2, Loader2, Sun, Moon, Check,
} from 'lucide-react'
import { loadPage, loadSurah, prefetchPage, searchQuran, PAGE_COUNT } from '../data/quranCache'
import { SURAHS, surahById, JUZ_STARTS } from '../data/quran'
import { useZoom } from '../hooks/useReadingPrefs'
import { usePageSound } from '../hooks/usePageSound'
import { useProfile } from '../hooks/useProfile'
import { useTheme } from '../components/ThemeProvider'
import { player } from '../hooks/usePlayer'
import { db } from '../lib/db'

const FLIP_MS = 680
const LAST_PAGE_KEY = 'athar.mushaf.page'

// ── ورقةٌ واحدة من المصحف، بمجموعات السور ورأس كل سورة ──
function Sheet({ data, zoom, theme, onTap, playingRef }) {
  const blocks = useMemo(() => {
    if (!data) return []
    const out = []
    for (const a of data.ayahs) {
      let last = out[out.length - 1]
      if (!last || last.surah !== a.surah) {
        last = { surah: a.surah, surahName: a.surahName, surahType: a.surahType, ayahs: [] }
        out.push(last)
      }
      last.ayahs.push(a)
    }
    return out
  }, [data])

  const startsMidSurah = data && data.ayahs.length && data.ayahs[0].num !== 1

  return (
    <div className={`mushaf-page relative read-${theme} paper-edge`} style={{ padding: '0.9rem', minHeight: '58vh' }}>
      <span className="mushaf-frame" aria-hidden />
      <div className="relative z-10 text-right" dir="rtl" style={{ fontSize: `${(0.94 * zoom).toFixed(2)}rem` }}>
        <div className="flex items-center justify-between text-[0.62em] mb-1.5" style={{ opacity: 0.7 }}>
          <span>{data ? `الجزء ${data.ayahs[0]?.juz || 1}` : ''}</span>
          <span className="px-2 py-0.5 rounded-full" style={{ border: '1px solid currentColor' }}>
            {data ? `صفحة ${data.page}` : ''}
          </span>
          <span>{startsMidSurah && data ? `سورة ${data.ayahs[0].surahName}` : ''}</span>
        </div>

        {!data && (
          <div className="space-y-2 py-6">
            {[...Array(8)].map((_, i) => <div key={i} className="shimmer h-5 rounded-md" />)}
          </div>
        )}

        {blocks.map((b, bi) => (
          <div key={`${b.surah}-${bi}`}>
            {/* رأس السورة يظهر عند بدايتها، أو كعنوانٍ علويّ إن بدأت الصفحة في وسطها */}
            {b.ayahs[0].num === 1 || bi === 0 ? (
              <div className="my-2 text-center">
                <div
                  className="inline-block px-4 py-1 rounded-lg"
                  style={{
                    border: '1px solid rgba(184,134,11,.5)',
                    background: 'rgba(212,175,55,.10)',
                    fontSize: '0.9em',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                  }}
                >
                  سُورَةُ {b.surahName}
                  {b.ayahs[0].num === 1 && (
                    <span style={{ fontSize: '0.72em', opacity: 0.7 }}> • {b.surahType} • {surahById(b.surah)?.ayahs} آية</span>
                  )}
                </div>
              </div>
            ) : null}

            {/* البسملة تُعرض فقط عند بداية السورة (وهي مزيّلة من نص الآية الأولى) */}
            {b.ayahs[0].num === 1 && b.surah !== 1 && b.surah !== 9 && (
              <p className="quran text-center my-1" style={{ fontSize: '0.95em', opacity: 0.92 }}>
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
            )}

            <p className="quran" style={{ lineHeight: 2.25, wordSpacing: '0.04em' }}>
              {b.ayahs.map((a) => (
                <span key={`${a.surah}-${a.num}`}>
                  <span
                    onClick={() => onTap(a)}
                    className="cursor-pointer rounded-md px-0.5 transition"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                  >
                    {a.text}
                  </span>
                  <span
                    className="inline-grid place-items-center align-middle mx-0.5 rounded-full"
                    style={{
                      width: '1.55em',
                      height: '1.55em',
                      fontSize: '0.62em',
                      border: '1px solid currentColor',
                      opacity: 0.72,
                      fontFamily: 'Tajawal',
                      verticalAlign: 'middle',
                    }}
                  >
                    {a.num}
                  </span>{' '}
                </span>
              ))}
            </p>
          </div>
        ))}

        <div className="text-center mt-3" style={{ fontSize: '0.62em', opacity: 0.5 }}>
          {data ? data.page : ''}
        </div>
      </div>
    </div>
  )
}

export default function Mushaf() {
  const [params, setParams] = useSearchParams()
  const { zoom, inc, dec, setZoom } = useZoom()
  const { profile, save } = useProfile()
  const { night, setNight } = useTheme()
  const pageSound = usePageSound()

  const [page, setPage] = useState(() => {
    const fromUrl = Number(params.get('page'))
    if (fromUrl >= 1 && fromUrl <= PAGE_COUNT) return fromUrl
    const saved = Number(localStorage.getItem(LAST_PAGE_KEY))
    return saved >= 1 && saved <= PAGE_COUNT ? saved : 1
  })

  const cache = useRef(new Map())
  const [, bump] = useReducer((x) => x + 1, 0)
  const [leaf, setLeaf] = useState(null)
  const [progress, setProgress] = useState(0)
  const [settling, setSettling] = useState(false)
  const [panel, setPanel] = useState(null)
  const [sel, setSel] = useState(null)
  const [copied, setCopied] = useState(false)
  const [marks, setMarks] = useState([])
  const [savedMark, setSavedMark] = useState(false)

  const busyRef = useRef(false)
  const dragRef = useRef(null)
  const progressRef = useRef(0)
  const timerRef = useRef(0)
  const pageRef = useRef(page)

  const theme = profile?.mushafTheme || 'madinah'

  useEffect(() => { pageRef.current = page }, [page])
  useEffect(() => { progressRef.current = progress }, [progress])

  const ensure = useCallback(async (n) => {
    if (n < 1 || n > PAGE_COUNT) return null
    if (cache.current.has(n)) return cache.current.get(n)
    const r = await loadPage(n)
    if (r.ok) {
      cache.current.set(n, r)
      bump()
      return r
    }
    return null
  }, [])

  // تحميل الصفحة الحالية والمجاورتين
  useEffect(() => {
    let alive = true
    ensure(page)
    if (alive) {
      ensure(page + 1)
      ensure(page - 1)
    }
    localStorage.setItem(LAST_PAGE_KEY, String(page))
    setParams((p) => {
      const next = new URLSearchParams(p)
      next.set('page', String(page))
      return next
    }, { replace: true })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  // حفظ موضع القراءة بعد استقرار التنقّل (لا كتابة عند كل قلبِ ورقة)
  useEffect(() => {
    const t = window.setTimeout(() => {
      db.upsert(
        'resume',
        {
          kind: 'mushaf',
          page,
          label: `المصحف — صفحة ${page}`,
          href: `/mushaf?page=${page}`,
          at: new Date().toISOString(),
        },
        'me'
      ).catch(() => {})
    }, 1400)
    return () => window.clearTimeout(t)
  }, [page])

  useEffect(() => {
    db.select('bookmarks', {}, { order: '-createdAt', limit: 30 }).then(setMarks).catch(() => {})
  }, [])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const jumpTo = useCallback((n) => {
    const target = Math.min(PAGE_COUNT, Math.max(1, Number(n) || 1))
    if (target === pageRef.current) return
    setPage(target)
    setLeaf(null)
    setProgress(0)
    setSettling(false)
    busyRef.current = false
    prefetchPage(target + 1)
    prefetchPage(target - 1)
  }, [])

  const commit = useCallback((to) => {
    setPage(to)
    setLeaf(null)
    setProgress(0)
    setSettling(false)
    busyRef.current = false
  }, [])

  const animateFlip = (dir, to) => {
    if (to < 1 || to > PAGE_COUNT || to === pageRef.current) return
    const target = cache.current.get(to)
    if (!target) {
      // لم تُحمَّل بعد: تنقّلٌ هادئ بلا انقلاب ورق
      ensure(to).then((r) => { if (r) jumpTo(to) })
      return
    }
    busyRef.current = true
    pageSound.play(1)
    setLeaf({ dir, to })
    setSettling(true)
    setProgress(0)
    if (navigator.vibrate) navigator.vibrate(7)
    requestAnimationFrame(() => requestAnimationFrame(() => setProgress(1)))
    timerRef.current = window.setTimeout(() => commit(to), FLIP_MS + 60)
  }

  const go = (delta) => animateFlip(delta > 0 ? 'next' : 'prev', pageRef.current + delta)

  // ── السحب ──
  const onDown = (e) => {
    if (busyRef.current) return
    dragRef.current = { x: e.clientX, y: e.clientY, w: e.currentTarget?.clientWidth || 340, dir: null, to: 0, dx: 0, t: performance.now() }
  }

  const onMove = (e) => {
    const d = dragRef.current
    if (!d || busyRef.current) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    d.dx = dx
    if (!d.dir) {
      if (Math.abs(dx) < 10) return
      if (Math.abs(dx) < Math.abs(dy) * 1.15) return
      const dir = dx > 0 ? 'next' : 'prev'
      const to = dir === 'next' ? pageRef.current + 1 : pageRef.current - 1
      if (to < 1 || to > PAGE_COUNT) { d.dir = 'blocked'; return }
      if (!cache.current.get(to)) { d.dir = 'blocked'; ensure(to).then((r) => { if (r) jumpTo(to) }); return }
      d.dir = dir
      d.to = to
      setSettling(false)
      setLeaf({ dir, to })
      pageSound.play(0.3)
    }
    if (d.dir === 'blocked') return
    const p = Math.min(1, Math.abs(dx) / (d.w * 0.55))
    progressRef.current = p
    setProgress(p)
  }

  const onUp = useCallback(() => {
    const d = dragRef.current
    dragRef.current = null
    if (!d || !d.dir || d.dir === 'blocked') return
    const dt = Math.max(1, performance.now() - d.t)
    const speed = Math.abs(d.dx) / dt
    const finish = progressRef.current > 0.3 || speed > 0.5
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
      }, FLIP_MS * 0.8)
    }
  }, [commit, pageSound])

  useEffect(() => {
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [onUp])

  // ── تنقّل بإصبع أفقي عبر لوحة المفاتيح (للحاسوب) ──
  useEffect(() => {
    const onKey = (e) => {
      if (panel) return
      if (e.key === 'ArrowLeft') go(1)
      if (e.key === 'ArrowRight') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel])

  // ── الانتقال إلى موضع (سورة / جزء) ──
  const gotoAyah = async (surah, ayah) => {
    setPanel(null)
    const r = await loadSurahAyahPage(surah, ayah)
    if (r) jumpTo(r)
  }

  const loadSurahAyahPage = async (surah, ayah) => {
    try {
      const r = await loadSurah(surah)
      if (!r.ok) return null
      const a = r.ayahs.find((x) => x.num === ayah)
      return a?.page || r.ayahs[0]?.page || null
    } catch {
      return null
    }
  }

  const doBookmark = async (a) => {
    await db.insert('bookmarks', { surah: a.surah, surahName: a.surahName, ayah: a.num, text: a.text }).catch(() => {})
    setSavedMark(true)
    setTimeout(() => setSavedMark(false), 2000)
    db.select('bookmarks', {}, { order: '-createdAt', limit: 30 }).then(setMarks).catch(() => {})
  }

  const doCopy = async (a) => {
    try {
      await navigator.clipboard.writeText(`${a.text}\n﴿ سورة ${a.surahName} — الآية ${a.num} ﴾`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* تجاهل */
    }
  }

  const doShare = async (a) => {
    const text = `${a.text}\n﴿ سورة ${a.surahName} — الآية ${a.num} ﴾\n— من تطبيق أثر`
    if (navigator.share) {
      try { await navigator.share({ text }); return } catch { /* dismissed */ }
    }
    doCopy(a)
  }

  const base = cache.current.get(leaf ? leaf.to : page) || null
  const leafData = leaf ? cache.current.get(page) || null : null
  const angle = leaf ? (leaf.dir === 'next' ? -180 * progress : 180 * progress) : 0
  const lift = Math.sin(progress * Math.PI) * 12
  const bend = (leaf ? (leaf.dir === 'next' ? -1 : 1) : 1) * Math.sin(progress * Math.PI) * 3.2

  return (
    <div className="-mx-4 md:-mx-8 -mt-4 md:-mt-8">
      {/* الشريط العلوي */}
      <div
        className="sticky top-0 z-30 px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] flex items-center gap-1.5"
        style={{ background: 'var(--bg)', borderBottom: '1px solid var(--line)' }}
      >
        <Link to="/quran" className="h-9 w-9 grid place-items-center rounded-full shrink-0" style={{ border: '1px solid var(--line)' }} aria-label="رجوع">
          <ArrowRight size={15} className="muted" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-extrabold ink truncate">المصحف للقراءة</p>
          <p className="text-[9.5px] muted truncate">صفحة {page} من {PAGE_COUNT}</p>
        </div>

        <button onClick={() => setPanel('index')} className="h-9 px-2.5 rounded-full text-[10.5px] inline-flex items-center gap-1 shrink-0" style={{ border: '1px solid var(--line)' }}>
          <List size={13} className="gold" /> فهرس
        </button>
        <button onClick={() => setPanel('search')} className="h-9 w-9 grid place-items-center rounded-full shrink-0" style={{ border: '1px solid var(--line)' }} aria-label="بحث">
          <Search size={14} className="gold" />
        </button>
        <button onClick={() => setNight(!night)} className="h-9 w-9 grid place-items-center rounded-full shrink-0" style={{ border: '1px solid var(--line)' }} aria-label="الوضع الليلي">
          {night ? <Sun size={14} className="gold" /> : <Moon size={14} className="muted" />}
        </button>
      </div>

      {/* أدوات التكبير والتقليب */}
      <div className="px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 card-flat px-1.5 py-1">
          <button onClick={dec} className="h-7 w-7 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }} aria-label="تصغير الخط">
            <Minus size={13} className="muted" />
          </button>
          <button onClick={() => setZoom(1)} className="text-[10px] muted tabular-nums w-10 text-center" aria-label="الخط الافتراضي">
            {Math.round(zoom * 100)}%
          </button>
          <button onClick={inc} className="h-7 w-7 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }} aria-label="تكبير الخط">
            <Plus size={13} className="gold" />
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setPanel('marks')} className="h-8 px-2.5 rounded-full text-[10.5px] inline-flex items-center gap-1" style={{ border: '1px solid var(--line)' }}>
            <Bookmark size={12} className="gold" /> العلامات
          </button>
          <button onClick={() => pageSound.setMuted(!pageSound.muted)} className="h-8 px-2.5 rounded-full text-[10.5px] inline-flex items-center gap-1" style={{ border: '1px solid var(--line)' }}>
            <Type size={12} className={pageSound.muted ? 'muted' : 'gold'} /> {pageSound.muted ? 'صامت' : 'حفيف'}
          </button>
        </div>
      </div>

      {/* الورقة */}
      <div className="px-2 md:px-4 select-text">
        <div
          className="mushaf-stage relative rounded-[1.5rem]"
          onPointerDown={onDown}
          onPointerMove={onMove}
        >
          <div className="relative z-0 rounded-[1.5rem] overflow-hidden">
            <Sheet data={base} zoom={zoom} theme={theme} onTap={setSel} />
          </div>

          {leaf && (
            <div className={`mushaf-under-shadow ${leaf.dir === 'prev' ? 'flip-left' : ''}`} style={{ opacity: Math.min(1, progress * 1.35) }} />
          )}

          {leaf && leafData && (
            <div
              className={`mushaf-leaf absolute inset-0 z-20 ${leaf.dir === 'next' ? 'from-right' : 'from-left'}`}
              style={{
                transform: `rotateY(${angle}deg) translateZ(${lift}px)`,
                transition: settling ? `transform ${FLIP_MS}ms cubic-bezier(.26,.06,.24,1)` : 'none',
                pointerEvents: 'none',
              }}
            >
              <div style={{ transform: `skewY(${bend}deg)`, transformOrigin: leaf.dir === 'next' ? 'right center' : 'left center' }}>
                <Sheet data={leafData} zoom={zoom} theme={theme} onTap={() => {}} />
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
                style={{ left: leaf.dir === 'next' ? 'auto' : 0, right: leaf.dir === 'next' ? 0 : 'auto', opacity: Math.min(0.7, progress * 0.9) }}
              />
            </div>
          )}

          <span className="mushaf-edge left" aria-hidden />
          <span className="mushaf-edge right" aria-hidden />
        </div>

        {/* أدوات التقليب */}
        <div className="flex items-center justify-between gap-2 mt-3 px-1">
          <button onClick={() => go(-1)} disabled={page <= 1} className="btn-ghost px-4 py-2.5 text-[11px] inline-flex items-center gap-1 disabled:opacity-40">
            <ChevronRight size={14} /> السابقة
          </button>
          <button onClick={() => setPanel('page')} className="text-[11px] muted tabular-nums px-3 py-2 rounded-full" style={{ border: '1px dashed var(--line)' }}>
            {page} / {PAGE_COUNT}
          </button>
          <button onClick={() => go(1)} disabled={page >= PAGE_COUNT} className="btn-gold px-4 py-2.5 text-[11px] inline-flex items-center gap-1 disabled:opacity-40">
            التالية <ChevronLeft size={14} />
          </button>
        </div>
        <p className="text-center text-[10px] muted mt-1.5 px-4">
          اسحب الورقة بيدك: إلى اليمين للصفحة التالية، وإلى اليسار للسابقة — تتبع إصبعك ثم تكمل أو ترتدّ.
        </p>
      </div>

      {/* ── نافذة الآية ── */}
      {sel && createPortal(
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setSel(null)}>
          <div
            className="w-full max-w-md p-5 pop-in overflow-y-auto scroll-slim"
            style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-[11px] muted">سورة {sel.surahName} — الآية</p>
                <p className="display text-xl gold-text">{sel.num}</p>
              </div>
              <button onClick={() => setSel(null)} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
                <X size={15} className="muted" />
              </button>
            </div>
            <p className="quran text-[1.05rem] leading-[2.1] ink mb-4 line-clamp-4">{sel.text}</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => { player.play({ surah: sel.surah, ayah: sel.num }); setSel(null) }} className="card-tint p-3 flex items-center gap-2">
                <Play size={15} className="gold" /> <span className="text-[12px] ink font-bold">تلاوة الآية</span>
              </button>
              <button onClick={() => doBookmark(sel)} className="card-tint p-3 flex items-center gap-2">
                <Bookmark size={15} className="gold" /> <span className="text-[12px] ink font-bold">{savedMark ? 'تم الحفظ' : 'علامة'}</span>
              </button>
              <button onClick={() => doCopy(sel)} className="card-tint p-3 flex items-center gap-2">
                <Copy size={15} className="gold" /> <span className="text-[12px] ink font-bold">{copied ? 'تم النسخ' : 'نسخ'}</span>
              </button>
              <button onClick={() => doShare(sel)} className="card-tint p-3 flex items-center gap-2">
                <Share2 size={15} className="gold" /> <span className="text-[12px] ink font-bold">مشاركة</span>
              </button>
              <Link to={`/quran/${sel.surah}?ayah=${sel.num}`} className="card-tint p-3 flex items-center gap-2 col-span-2">
                <BookOpen size={15} className="gold" /> <span className="text-[12px] ink font-bold">فتح السورة مع التفسير والتلاوة</span>
              </Link>
            </div>
          </div>
        </div>,
        document.getElementById('app-shell') || document.body
      )}

      {/* ── لوحات التنقّل ── */}
      {panel && createPortal(
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setPanel(null)}>
          <div
            className="w-full max-w-lg p-5 pop-in overflow-y-auto scroll-slim"
            style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="display text-lg ink">
                {panel === 'index' ? 'الفهرس' : panel === 'search' ? 'بحث في المصحف' : panel === 'page' ? 'اذهب إلى صفحة' : 'علاماتي'}
              </h3>
              <button onClick={() => setPanel(null)} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
                <X size={15} className="muted" />
              </button>
            </div>
            {panel === 'index' && <IndexPanel onSurah={(s) => gotoAyah(s, 1)} onJuz={gotoAyah} onPick={(n) => { setPanel(null); jumpTo(n) }} />}
            {panel === 'search' && (
              <SearchPanel
                onPick={(r) => {
                  setPanel(null)
                  if (r.page) jumpTo(r.page)
                  else gotoAyah(r.surah, r.ayah)
                }}
              />
            )}
            {panel === 'page' && (
              <div className="space-y-3">
                <input
                  type="number"
                  min="1"
                  max={PAGE_COUNT}
                  defaultValue={page}
                  onKeyDown={(e) => { if (e.key === 'Enter') { setPanel(null); jumpTo(Number(e.target.value)) } }}
                  className="w-full card-flat px-4 py-3 text-center text-lg ink outline-none"
                />
                <input type="range" min="1" max={PAGE_COUNT} value={page} onChange={(e) => jumpTo(Number(e.target.value))} className="w-full accent-[var(--gold)]" />
                <div className="grid grid-cols-4 gap-2">
                  {[1, 100, 300, 604].map((n) => (
                    <button key={n} onClick={() => { setPanel(null); jumpTo(n) }} className="chip px-2 py-2 text-[11px]">{n}</button>
                  ))}
                </div>
              </div>
            )}
            {panel === 'marks' && (
              <div className="space-y-1.5">
                {marks.length === 0 && <p className="text-[11.5px] muted text-center py-6">لا علامات بعد — المس آيةً ثم «علامة».</p>}
                {marks.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => gotoAyah(m.surah, m.ayah)}
                    className="w-full text-right card-flat px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-[12px] ink font-bold truncate">{surahById(m.surah)?.name} — الآية {m.ayah}</span>
                      <span className="block text-[10px] muted truncate">{m.text}</span>
                    </span>
                    <ChevronLeft size={13} className="muted shrink-0" />
                  </button>
                ))}
              </div>
            )}
            <div className="h-[env(safe-area-inset-bottom)]" />
          </div>
        </div>,
        document.getElementById('app-shell') || document.body
      )}
    </div>
  )
}

// ── فهرس السور والأجزاء ──
function IndexPanel({ onSurah, onJuz, onPick }) {
  const [tab, setTab] = useState('surah')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const list = useMemo(() => {
    const n = q.trim()
    if (!n) return SURAHS
    return SURAHS.filter((s) => s.name.includes(n) || String(s.n) === n)
  }, [q])

  return (
    <div>
      <div className="flex gap-2 mb-3">
        {[['surah', 'سور'], ['juz', 'أجزاء']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`chip px-3 py-1.5 text-[11px] ${tab === id ? 'chip-on' : ''}`}>{label}</button>
        ))}
      </div>

      {tab === 'surah' && (
        <>
          <div className="card-flat flex items-center gap-2 px-3 py-2 mb-2">
            <Search size={14} className="muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم السورة…" className="flex-1 bg-transparent outline-none text-[12px] ink placeholder:text-[var(--muted)]" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[52vh] overflow-y-auto scroll-slim">
            {list.map((s) => (
              <button key={s.n} onClick={() => onSurah(s.n)} className="card-flat px-2.5 py-2 text-right flex items-center gap-2">
                <span className="h-6 w-6 shrink-0 grid place-items-center rounded-md text-[10px] font-extrabold" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}>{s.n}</span>
                <span className="min-w-0 text-[11.5px] ink truncate">{s.name}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === 'juz' && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-[52vh] overflow-y-auto scroll-slim">
          {JUZ_STARTS.map(([surah, ayah], i) => (
            <button
              key={i}
              disabled={busy}
              onClick={async () => { setBusy(true); await onJuz(surah, ayah); setBusy(false) }}
              className="card-flat py-3 text-center disabled:opacity-50"
            >
              <span className="block text-[14px] font-extrabold gold-deep tabular-nums">{i + 1}</span>
              <span className="block text-[9px] muted truncate">{surahById(surah)?.name}</span>
            </button>
          ))}
          {busy && <p className="col-span-full text-center text-[10px] muted inline-flex items-center justify-center gap-1"><Loader2 size={11} className="animate-spin" /> يُحدّد موضع الجزء…</p>}
        </div>
      )}
      <div className="mt-3">
        <button onClick={() => onPick(1)} className="chip px-3 py-1.5 text-[10.5px] inline-flex items-center gap-1"><Layers size={11} /> من أول المصحف</button>
      </div>
    </div>
  )
}

// ── البحث في نصّ القرآن ──
function SearchPanel({ onPick }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)

  const run = async (text) => {
    const query = String(text != null ? text : q).trim()
    if (query.length < 2) return
    setBusy(true)
    const r = await searchQuran(query)
    setRes(r)
    setBusy(false)
  }

  return (
    <div>
      <div className="card-flat flex items-center gap-2 px-3 py-2">
        <Search size={15} className="muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') run() }}
          placeholder="اكتب كلمة من القرآن… مثال: الرحمن"
          className="flex-1 bg-transparent outline-none text-[12.5px] ink placeholder:text-[var(--muted)]"
        />
        <button onClick={() => run()} disabled={busy} className="btn-gold px-3 py-1.5 text-[11px] shrink-0 inline-flex items-center gap-1 disabled:opacity-60">
          {busy ? <Loader2 size={12} className="animate-spin" /> : null} بحث
        </button>
      </div>
      <p className="text-[10px] muted mt-2 leading-relaxed">
        يبحث أولًا في السور المحفوظة على جهازك (يعمل بلا اتصال)، ثم يكمل من المصدر عند الحاجة.
      </p>

      {res && (
        <div className="mt-3 space-y-1.5 max-h-[50vh] overflow-y-auto scroll-slim">
          {res.results.length === 0 && <p className="text-[11.5px] muted text-center py-6">لا نتيجة لهذه الكلمة.</p>}
          {res.results.map((r, i) => (
            <button key={`${r.surah}-${r.ayah}-${i}`} onClick={() => onPick(r)} className="w-full text-right card-flat px-3 py-2.5">
              <span className="flex items-center justify-between gap-2">
                <span className="text-[10px] gold-deep font-bold">{surahById(r.surah)?.name || r.surahName} — {r.ayah}</span>
                {r.page ? <span className="text-[9.5px] muted">صفحة {r.page}</span> : null}
              </span>
              <span className="block quran text-[12px] ink mt-1 line-clamp-2">{r.text}</span>
            </button>
          ))}
          {res.results.length > 0 && (
            <p className="text-center text-[9.5px] muted pt-1">
              {res.source === 'device' ? 'نتائج من ذاكرة جهازك' : 'نتائج من المصدر'} {res.partial ? '— قد تكون غير مكتملة بلا اتصال' : ''}
            </p>
          )}
        </div>
      )}
      {!res && !busy && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {['الرحمن', 'الصبر', 'الفلق', 'الجنة', 'التقوى'].map((w) => (
            <button key={w} onClick={() => { setQ(w); run(w) }} className="chip px-2.5 py-1 text-[10.5px]">{w}</button>
          ))}
        </div>
      )}
    </div>
  )
}
