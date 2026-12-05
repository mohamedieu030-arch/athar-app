import { useEffect } from 'react'
import { fetchPrayerTimes, to12h } from '../api'
import { push } from '../lib/push'

// تُحدَّث تذكيرات الصلوات تلقائيًا كلما استُخدم التطبيق (مرة كل ١٨ ساعة على الأكثر)
// حتى تبقى التذكيرات شغّالة طوال اليوم دون أن يفتح المستخدم صفحة التذكير.
export const PREFS_KEY = 'athar.prayerPrefs'
export const JOBS_KEY = 'athar.prayerJobs'
export const REFRESH_KEY = 'athar.prayerRefreshAt'

const NAMES = { Fajr: 'الفجر', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' }
const HOURS = 18

export function readPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) || 'null')
  } catch {
    return null
  }
}

export function writePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs || {}))
  } catch {
    /* ignore */
  }
}

export async function buildPlan(prefs, days = 3) {
  const loc = (() => {
    try {
      return JSON.parse(localStorage.getItem('athar.loc') || 'null') || { lat: 30.0444, lng: 31.2357 }
    } catch {
      return { lat: 30.0444, lng: 31.2357 }
    }
  })()
  const plan = []
  for (let d = 0; d < days; d++) {
    const date = new Date()
    date.setDate(date.getDate() + d)
    const r = await fetchPrayerTimes(loc.lat, loc.lng, date)
    if (!r.ok) continue
    for (const key of prefs.prayers || []) {
      const t = r.times.find((x) => x.key === key)
      if (!t) continue
      const [h, m] = t.time.split(':').map(Number)
      const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0)
      if (prefs.offset > 0) at.setMinutes(at.getMinutes() - prefs.offset)
      if (at.getTime() <= Date.now() + 60000) continue
      plan.push({
        at,
        title: prefs.offset > 0 ? `صلاة ${NAMES[key]} بعد ${prefs.offset} دقيقة` : `حان وقت صلاة ${NAMES[key]}`,
        body: prefs.offset > 0 ? `${to12h(t.time)} — استعد للصلاة 🤲` : `${to12h(t.time)} — الله أكبر، حيَّ على الصلاة`,
      })
    }
  }
  return plan
}

export function useAutoReminders() {
  useEffect(() => {
    let alive = true
    const timer = setTimeout(async () => {
      try {
        const prefs = readPrefs()
        if (!prefs?.enabled || !Array.isArray(prefs.prayers) || prefs.prayers.length === 0) return
        const last = Number(localStorage.getItem(REFRESH_KEY) || 0)
        if (Date.now() - last < HOURS * 3600 * 1000) return

        let can = true
        try {
          const d = push.diagnose() || {}
          can = d.permission === 'granted' && d.canSchedule !== false
        } catch {
          can = false
        }
        if (!can) return

        const plan = await buildPlan(prefs)
        if (!alive || plan.length === 0) return

        let old = []
        try {
          old = JSON.parse(localStorage.getItem(JOBS_KEY) || '[]')
        } catch {
          old = []
        }
        for (const id of old) await push.cancelSchedule(id).catch(() => {})

        const ids = []
        for (const j of plan) {
          const r = await push.schedule({ at: j.at, title: j.title, body: j.body, url: '#/reminders', sound: prefs.sound }).catch(() => null)
          if (r?.id) ids.push(r.id)
        }
        if (!alive) return
        localStorage.setItem(JOBS_KEY, JSON.stringify(ids))
        localStorage.setItem(REFRESH_KEY, String(Date.now()))
      } catch {
        /* صامت — لا نزعج المستخدم */
      }
    }, 5000)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])
}
