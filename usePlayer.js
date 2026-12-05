import { useEffect, useState } from 'react'
import { ayahAudioUrls, ayahCountOf, globalAyahNumber, reciterById, surahAudioUrls } from '../data/reciters'
import { surahById } from '../data/quran'

// ── مشغّلٌ واحد للتلاوات يعيش خارج الصفحات ──
// الصوت لا ينقطع عند الانتقال بين الأقسام (تشغيل في الخلفية)، وله شريطٌ صغير
// دائم. يجرّب أولًا ملفّ السورة الكامل (قابل للتقديم والإرجاع)، فإن لم يتوفّر
// انتقل تلقائيًا إلى التشغيل آية-بآية بلا أن يرى المستخدم خطأً.

const LOOP_KEY = 'athar.player.loop'
const RECITER_KEY = 'athar.reciter'

const initial = {
  surah: 0,
  ayah: 1,
  reciterId: (typeof localStorage !== 'undefined' && localStorage.getItem(RECITER_KEY)) || 'minshawi',
  playing: false,
  loading: false,
  mode: 'file',
  time: 0,
  duration: 0,
  loop: (typeof localStorage !== 'undefined' && localStorage.getItem(LOOP_KEY)) || 'surah',
  error: null,
  surahName: '',
  surahType: '',
  reciterName: '',
}

let state = { ...initial }
const subs = new Set()

let audio = null
let fileQueue = []
let fileIdx = 0
let ayahTry = 0

function emit(patch) {
  state = { ...state, ...patch }
  subs.forEach((fn) => {
    try {
      fn(state)
    } catch {
      /* تجاهل */
    }
  })
}

export function subscribePlayer(fn) {
  subs.add(fn)
  fn(state)
  return () => subs.delete(fn)
}

function ensureAudio() {
  if (audio) return audio
  audio = new Audio()
  audio.preload = 'auto'
  audio.addEventListener('timeupdate', () => {
    if (state.mode !== 'file' || !audio) return
    emit({ time: audio.currentTime || 0, duration: audio.duration || 0 })
  })
  audio.addEventListener('loadedmetadata', () => {
    if (state.mode === 'file' && audio) emit({ duration: audio.duration || 0 })
  })
  return audio
}

function safePause() {
  if (!audio) return
  try {
    audio.pause()
  } catch {
    /* تجاهل */
  }
}

function setSessionMeta() {
  try {
    if (!('mediaSession' in navigator)) return
    const r = reciterById(state.reciterId)
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: `سورة ${state.surahName || surahById(state.surah)?.name || ''}`,
      artist: r.name,
      album: state.mode === 'ayah' ? `الآية ${state.ayah}` : 'أثر — المصحف',
    })
  } catch {
    /* غير مدعوم */
  }
}

function wireSession() {
  try {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.setActionHandler('play', () => player.resume())
    navigator.mediaSession.setActionHandler('pause', () => player.pause())
    navigator.mediaSession.setActionHandler('nexttrack', () => player.next())
    navigator.mediaSession.setActionHandler('previoustrack', () => player.prev())
    navigator.mediaSession.setActionHandler('seekbackward', () => player.seek((state.time || 0) - 10))
    navigator.mediaSession.setActionHandler('seekforward', () => player.seek((state.time || 0) + 10))
  } catch {
    /* بعض الإجراءات غير مدعومة */
  }
}

// ── ملف السورة الكامل ──
function tryNextFile() {
  if (fileIdx >= fileQueue.length) return startAyahMode(state.ayah || 1)
  const a = ensureAudio()
  const url = fileQueue[fileIdx++]
  a.onended = onFileEnded
  a.onerror = () => {
    if (state.mode === 'file') tryNextFile()
  }
  try {
    a.src = url
    a.playbackRate = 1
  } catch {
    return tryNextFile()
  }
  const p = a.play()
  if (p && p.catch) p.catch(() => {
    if (state.mode === 'file') tryNextFile()
  })
  emit({ playing: true, loading: false, error: null })
}

function onFileEnded() {
  if (state.mode !== 'file') return
  if (state.loop === 'surah') {
    try {
      if (audio) {
        audio.currentTime = 0
        const p = audio.play()
        if (p && p.catch) p.catch(() => {})
      }
    } catch {
      /* تجاهل */
    }
    return
  }
  emit({ playing: false, time: 0 })
}

function startFileMode(startAyah) {
  const urls = surahAudioUrls(state.reciterId, state.surah)
  emit({
    mode: 'file',
    loading: true,
    error: null,
    time: 0,
    duration: 0,
    ayah: startAyah || 1,
    playing: false,
  })
  setSessionMeta()
  if (!urls.length) return startAyahMode(startAyah || 1)
  fileQueue = urls
  fileIdx = 0
  tryNextFile()
}

// ── التشغيل آية-بآية (يُستخدم دائمًا لتكرار الآية، وكبديلٍ عند تعذّر الملف) ──
function startAyahMode(ayah) {
  const total = ayahCountOf(state.surah) || 1
  const n = Math.min(Math.max(1, Number(ayah) || 1), total)
  const g = globalAyahNumber(state.surah, n)
  const urls = ayahAudioUrls(state.reciterId, state.surah, n, g)
  emit({ mode: 'ayah', ayah: n, loading: true, error: null, time: 0, duration: 0, playing: false })
  setSessionMeta()
  if (!urls.length) return emit({ loading: false, error: 'لا يوجد مصدرٌ صوتيٌّ لهذا القارئ.' })
  ayahTry = 0
  playAyahAttempt(urls, n)
}

function playAyahAttempt(urls, n) {
  if (ayahTry >= urls.length) {
    emit({
      loading: false,
      playing: false,
      error: `تعذّر تشغيل تلاوة ${reciterById(state.reciterId).name} الآن — جرّب قارئًا آخر.`,
    })
    return
  }
  const url = urls[ayahTry++]
  const a = ensureAudio()
  a.onended = onAyahEnded
  a.onerror = () => {
    if (state.mode === 'ayah') playAyahAttempt(urls, n)
  }
  try {
    a.src = url
    a.playbackRate = 1
  } catch {
    return playAyahAttempt(urls, n)
  }
  const p = a.play()
  if (p && p.catch) p.catch(() => {
    if (state.mode === 'ayah') playAyahAttempt(urls, n)
  })
  emit({ playing: true, loading: false, ayah: n, error: null })
  setSessionMeta()
}

function onAyahEnded() {
  if (state.mode !== 'ayah') return
  const total = ayahCountOf(state.surah) || 1
  if (state.loop === 'ayah') return startAyahMode(state.ayah)
  const next = (state.ayah || 1) + 1
  if (next <= total) return startAyahMode(next)
  if (state.loop === 'surah') return startAyahMode(1)
  emit({ playing: false })
}

// ── الواجهة البرمجية ──
export const player = {
  play({ surah, ayah = 1, reciterId } = {}) {
    const s = Number(surah)
    if (!s || s < 1 || s > 114) return
    const rid = reciterId || state.reciterId
    const meta = surahById(s)
    safePause()
    state = {
      ...state,
      surah: s,
      surahName: meta?.name || '',
      surahType: meta?.type || '',
      reciterId: rid,
      reciterName: reciterById(rid).name,
      ayah: Number(ayah) || 1,
    }
    try {
      localStorage.setItem(RECITER_KEY, rid)
    } catch {
      /* تجاهل */
    }
    wireSession()
    if (state.loop === 'ayah') startAyahMode(Number(ayah) || 1)
    else startFileMode(Number(ayah) || 1)
  },

  resume() {
    if (!state.surah) return
    if (!audio || !audio.src) return player.play({ surah: state.surah, ayah: state.ayah })
    const p = audio.play()
    if (p && p.catch) p.catch(() => {})
    emit({ playing: true })
  },

  pause() {
    safePause()
    emit({ playing: false })
  },

  toggle() {
    if (state.playing) return player.pause()
    return player.resume()
  },

  stop() {
    safePause()
    if (audio) {
      try {
        audio.removeAttribute('src')
        audio.load()
      } catch {
        /* تجاهل */
      }
    }
    emit({ playing: false, loading: false, time: 0, duration: 0, surah: 0, ayah: 1 })
  },

  seek(sec) {
    if (state.mode !== 'file' || !audio) return
    const d = audio.duration || state.duration || 0
    if (!d) return
    const t = Math.min(d, Math.max(0, Number(sec) || 0))
    try {
      audio.currentTime = t
      emit({ time: t })
    } catch {
      /* تجاهل */
    }
  },

  next() {
    if (!state.surah) return
    if (state.mode === 'ayah') {
      const total = ayahCountOf(state.surah) || 1
      if (state.ayah < total) return startAyahMode(state.ayah + 1)
      return player.play({ surah: state.surah < 114 ? state.surah + 1 : 1, ayah: 1 })
    }
    return player.play({ surah: state.surah < 114 ? state.surah + 1 : 1, ayah: 1 })
  },

  prev() {
    if (!state.surah) return
    if (state.mode === 'ayah' && state.ayah > 1) return startAyahMode(state.ayah - 1)
    return player.play({ surah: state.surah > 1 ? state.surah - 1 : 114, ayah: 1 })
  },

  setLoop(mode) {
    const m = ['off', 'surah', 'ayah'].includes(mode) ? mode : 'surah'
    try {
      localStorage.setItem(LOOP_KEY, m)
    } catch {
      /* تجاهل */
    }
    emit({ loop: m })
    if (!state.surah) return
    // تغيير أسلوب التكرار يستلزم تبديل نمط التشغيل ليُطبَّق بدقة
    if (m === 'ayah') {
      safePause()
      startAyahMode(state.ayah || 1)
    } else if (state.mode === 'ayah' && state.playing) {
      const from = state.ayah || 1
      safePause()
      startFileMode(from)
    }
  },

  setReciter(id) {
    emit({ reciterId: id, reciterName: reciterById(id).name })
    try {
      localStorage.setItem(RECITER_KEY, id)
    } catch {
      /* تجاهل */
    }
    if (state.surah && state.playing) {
      const from = state.ayah || 1
      safePause()
      if (state.mode === 'ayah') startAyahMode(from)
      else startFileMode(from)
    }
  },
}

export function usePlayer() {
  const [s, setS] = useState(state)
  useEffect(() => subscribePlayer(setS), [])
  return s
}
