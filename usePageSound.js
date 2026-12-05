import { useCallback, useEffect, useRef, useState } from 'react'

// حفيف الورق عند قلب الصفحة — ملفٌّ ثابت محفوظ، بلا أي استهلاك للنقاط.
const PAPER_SRC =
  'https://oamxhkjbwnomadglkmca.supabase.co/storage/v1/object/public/app-ambient/sound-library/v1/sfx/card-fan-1.mp3'

const MUTE_KEY = 'athar.paper.muted'
const VOL_KEY = 'athar.paper.volume'

/**
 * صوت تقليب الورق: يُشغَّل بحسب قوة السحب، ويمكن كتمه وتغيير مستواه،
 * والخيارات تُحفظ على الجهاز.
 */
export function usePageSound() {
  const [muted, setMuted] = useState(() => localStorage.getItem(MUTE_KEY) === '1')
  const [volume, setVolume] = useState(() => {
    const v = Number(localStorage.getItem(VOL_KEY))
    return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.6
  })
  const elRef = useRef(null)
  const prefRef = useRef(null)

  useEffect(() => {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
  }, [muted])
  useEffect(() => {
    localStorage.setItem(VOL_KEY, String(volume))
  }, [volume])

  // تهيئة الصوت بعد أول لمسة (سياسة التشغيل التلقائي تمنع غيرها)
  const ensure = useCallback(() => {
    if (!elRef.current && typeof Audio === 'function') {
      const a = new Audio(PAPER_SRC)
      a.preload = 'auto'
      elRef.current = a
    }
    return elRef.current
  }, [])

  const play = useCallback(
    (strength = 1) => {
      if (muted) return
      const a = ensure()
      if (!a) return
      try {
        a.volume = Math.max(0.02, Math.min(1, volume * (0.55 + 0.45 * strength)))
        a.currentTime = 0
        const p = a.play()
        if (p && p.catch) p.catch(() => {})
      } catch {
        /* لا شيء — الصوت رفاهية لا تُعطّل القراءة */
      }
    },
    [ensure, muted, volume]
  )

  // تسخين خفيف للملف حتى يكون جاهزًا عند أول قلب
  useEffect(() => {
    if (muted || prefRef.current || typeof Audio !== 'function') return
    prefRef.current = new Audio(PAPER_SRC)
    prefRef.current.preload = 'auto'
  }, [muted])

  return { muted, setMuted, volume, setVolume, play }
}
