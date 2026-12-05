import { http } from './lib/http'
import { loadSurah, loadTafsir, prefetchSurah } from './data/quranCache'

const PRAYER = 'https://api.aladhan.com'

// ── تخزين مؤقت: يمنع تكرار الطلبات الخارجية لكل فتح صفحة ──
// (الحد اليومي للطلبات مشترك بين كل تطبيقات الحساب، فلا نطلبه مرتين لنفس النص)
const mem = new Map()
const inflight = new Map()

const store = {
  get(key) {
    if (mem.has(key)) return mem.get(key)
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (parsed && parsed.exp && parsed.exp < Date.now()) {
        localStorage.removeItem(key)
        return null
      }
      mem.set(key, parsed)
      return parsed
    } catch {
      return null
    }
  },
  set(key, value, ttlMs) {
    mem.set(key, value)
    try {
      localStorage.setItem(key, JSON.stringify({ ...value, exp: ttlMs ? Date.now() + ttlMs : 0 }))
    } catch {
      /* الذاكرة ممتلئة — يكفي التخزين المؤقت في الجلسة */
    }
  },
}

// يوحّد الطلبات المتزامنة ويرجع النسخة المخزّنة إن وُجدت
function cached(key, ttlMs, fetcher) {
  const hit = store.get(key)
  if (hit && 'data' in hit) return Promise.resolve(hit.data)
  if (inflight.has(key)) return inflight.get(key)
  const p = fetcher()
    .then((data) => {
      store.set(key, { data }, ttlMs)
      return data
    })
    .finally(() => {
      inflight.delete(key)
    })
  inflight.set(key, p)
  return p
}

function friendly(err) {
  if (err && (err.code === 'HOST_NOT_APPROVED' || err.code === 'SECRET_MISSING')) {
    return { code: err.code, message: 'الاتصال بالمصدر بانتظار موافقة صاحب التطبيق.' }
  }
  if (err && (err.code === 'QUOTA_EXCEEDED' || err.code === 'DAILY_LIMIT' || err.code === 'RATE_LIMITED')) {
    return { code: err.code, message: 'تعذّر تحديث المواقيت من المصدر الآن — تُعرض آخر مواقيت محفوظة على جهازك.' }
  }
  return { code: (err && err.code) || 'NETWORK', message: 'تعذّر الوصول إلى المصدر الآن. تحقّق من الاتصال وأعد المحاولة.' }
}

// نص القرآن وترجمته: من محرّك التخزين المحلي (IndexedDB) — يُطلب مرة واحدة فقط
// ثم يُقرأ دائمًا من الجهاز، بلا أي حدٍّ يومي للطلبات.
export { prefetchSurah }

export function fetchSurah(n) {
  return loadSurah(n)
}

export function fetchTafsir(surah, ayah) {
  return loadTafsir(surah, ayah)
}

const PRAYER_KEYS = [
  ['Fajr', 'الفجر'],
  ['Sunrise', 'الشروق'],
  ['Dhuhr', 'الظهر'],
  ['Asr', 'العصر'],
  ['Maghrib', 'المغرب'],
  ['Isha', 'العشاء'],
]

const dayKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function shapeTimes(json) {
  const t = json.data.timings
  const hijri = json.data.date.hijri
  return {
    ok: true,
    times: PRAYER_KEYS.map(([k, ar]) => ({ key: k, name: ar, time: t[k].slice(0, 5) })),
    hijri: `${hijri.day} ${hijri.month.ar} ${hijri.year} هـ`,
    gregorian: json.data.date.readable,
    method: json.data.meta.method.name,
  }
}

export async function fetchPrayerTimes(lat, lng, date = new Date(), method = 5) {
  const d = dayKey(date)
  const key = `athar.cache.pt.${d}.${Number(lat).toFixed(2)}.${Number(lng).toFixed(2)}.${method}`
  try {
    // مواقيت اليوم لا تتغيّر — تُحفظ لبقية اليوم
    const json = await cached(key, 20 * 3600 * 1000, () => {
      const dd = `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`
      return http.getJSON(`${PRAYER}/v1/timings/${dd}?latitude=${lat}&longitude=${lng}&method=${method}`)
    })
    return shapeTimes(json)
  } catch (err) {
    const stale = mem.get(key)
    if (stale && stale.data) return shapeTimes(stale.data)
    return { ok: false, error: friendly(err) }
  }
}

export function hijriToday(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date) + ' هـ'
  } catch {
    return ''
  }
}

export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('no-geo'))
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (e) => reject(e),
      { timeout: 12000, maximumAge: 600000 }
    )
  })
}

// اتجاه القبلة بالحساب المثلثي (مكة المكرمة)
export function qiblaBearing(lat, lng) {
  const toRad = (x) => (x * Math.PI) / 180
  const toDeg = (x) => (x * 180) / Math.PI
  const kLat = 21.4225
  const kLng = 39.8262
  const dLng = toRad(kLng - lng)
  const y = Math.sin(dLng)
  const x = Math.cos(toRad(lat)) * Math.tan(toRad(kLat)) - Math.sin(toRad(lat)) * Math.cos(dLng)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

export function to12h(hhmm) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h < 12 ? 'ص' : 'م'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}
