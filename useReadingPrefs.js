import { useCallback, useEffect, useRef, useState } from 'react'
import { db } from '../lib/db'
import { auth } from '../lib/auth'

// ── تفضيلات القراءة والصوت ──
// تُحفظ على الجهاز فورًا (فتعمل بلا اتصال وبلا انتظار)، وتُزامن مع الحساب
// حين يكون المستخدم مسجّلًا — فيجد حجم الخط وصوته كما تركه على أي جهاز.
const ZOOM_KEY = 'athar.zoom'
const AUDIO_KEY = 'athar.audio.prefs'

export const ZOOM_MIN = 0.8
export const ZOOM_MAX = 2
export const ZOOM_STEP = 0.1

const clamp = (v) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(v * 100) / 100))

function readLocalZoom() {
  const v = Number(localStorage.getItem(ZOOM_KEY))
  return Number.isFinite(v) && v > 0 ? clamp(v) : 1
}

function readLocalAudio() {
  try {
    const raw = localStorage.getItem(AUDIO_KEY)
    if (!raw) return { reciterId: 'minshawi', pageSound: true, volume: 0.6, speed: 1 }
    const p = JSON.parse(raw)
    return {
      // القارئ المختار في المصحف والمشغّل هو المرجع
      reciterId: localStorage.getItem('athar.reciter') || p.reciterId || 'minshawi',
      pageSound: p.pageSound !== false,
      volume: Number.isFinite(Number(p.volume)) ? Math.min(1, Math.max(0, Number(p.volume))) : 0.6,
      speed: [0.75, 1, 1.25, 1.5].includes(Number(p.speed)) ? Number(p.speed) : 1,
    }
  } catch {
    return { reciterId: 'minshawi', pageSound: true, volume: 0.6, speed: 1 }
  }
}

const listeners = new Set()
let zoomState = null

function emitZoom(z) {
  zoomState = z
  listeners.forEach((fn) => {
    try {
      fn(z)
    } catch {
      /* تجاهل */
    }
  })
}

// مزامنة واحدة فقط لكل جلسة
let synced = false

export function useZoom() {
  const [zoom, setZoomState] = useState(() => {
    if (zoomState != null) return zoomState
    zoomState = readLocalZoom()
    return zoomState
  })
  const saveTimer = useRef(0)

  useEffect(() => {
    const fn = (z) => setZoomState(z)
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, [])

  // عند أول تحميل: إن كان للحساب حجم خطٍّ محفوظ فهو المقدَّم
  useEffect(() => {
    if (synced) return
    synced = true
    let alive = true
    if (!auth.isAuthenticated()) return
    db.get('profile', 'me')
      .then((p) => {
        if (!alive) return
        const remote = Number(p && p.readZoom)
        if (Number.isFinite(remote) && remote > 0 && Math.abs(remote - zoomState) > 0.01) {
          localStorage.setItem(ZOOM_KEY, String(clamp(remote)))
          emitZoom(clamp(remote))
        }
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const setZoom = useCallback((v) => {
    const z = clamp(typeof v === 'function' ? v(zoomState) : v)
    localStorage.setItem(ZOOM_KEY, String(z))
    emitZoom(z)
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      if (auth.isAuthenticated()) db.upsert('profile', { readZoom: z }, 'me').catch(() => {})
    }, 900)
  }, [])

  const inc = useCallback(() => setZoom((zoomState || 1) + ZOOM_STEP), [setZoom])
  const dec = useCallback(() => setZoom((zoomState || 1) - ZOOM_STEP), [setZoom])

  return { zoom, setZoom, inc, dec, min: ZOOM_MIN, max: ZOOM_MAX }
}

export function useAudioPrefs() {
  const [prefs, setPrefs] = useState(readLocalAudio)

  const save = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(AUDIO_KEY, JSON.stringify(next))
      } catch {
        /* تجاهل */
      }
      if (auth.isAuthenticated()) db.upsert('profile', { audioPrefs: next }, 'me').catch(() => {})
      return next
    })
  }, [])

  return { prefs, save }
}
