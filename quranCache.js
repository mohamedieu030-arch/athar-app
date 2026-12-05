// ── محرّك نص القرآن: تنزيل مباشر + تخزين دائم على الجهاز ──
// الفكرة: النص يُطلب مرة واحدة فقط في حياة الجهاز ثم يُقرأ من قاعدة محلية
// (IndexedDB). والطلب يذهب مباشرة إلى المصدر من المتصفح (طلبٌ لا يمرّ على
// وسيط المنصة) فلا يستهلك حصة الطلبات اليومية، وإن تعذّر المباشر استعملنا
// الوسيط كخطة ثانية، ثم النسخة المحفوظة كخطة أخيرة.
import { http } from '../lib/http'

const TEXT_BASE = 'https://api.alquran.cloud'
const IDB_NAME = 'athar-quran-text'
const IDB_STORE = 'text'

export const PAGE_COUNT = 604

// نسخةُ مفتاح التخزين: تغييرها يُبطل النص القديم المخزَّن فيُعاد تنزيله مرّة واحدة
const V = 'v2'

const mem = new Map()
let dbPromise = null

function idb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null)
        const req = indexedDB.open(IDB_NAME, 1)
        req.onupgradeneeded = () => {
          const d = req.result
          if (!d.objectStoreNames.contains(IDB_STORE)) d.createObjectStore(IDB_STORE)
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
      } catch {
        resolve(null)
      }
    })
  }
  return dbPromise
}

export async function cacheGet(key) {
  if (mem.has(key)) return mem.get(key)
  const d = await idb()
  if (!d) return null
  const value = await new Promise((resolve) => {
    try {
      const tx = d.transaction(IDB_STORE, 'readonly')
      const rq = tx.objectStore(IDB_STORE).get(key)
      rq.onsuccess = () => resolve(rq.result == null ? null : rq.result)
      rq.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  if (value) mem.set(key, value)
  return value
}

export async function cacheSet(key, value) {
  mem.set(key, value)
  const d = await idb()
  if (!d) return
  try {
    const tx = d.transaction(IDB_STORE, 'readwrite')
    tx.objectStore(IDB_STORE).put(value, key)
  } catch {
    /* ممتلئ أو محجوب — يبقى في الذاكرة */
  }
}

async function cacheAllKeys() {
  const d = await idb()
  if (!d) return [...mem.keys()]
  return await new Promise((resolve) => {
    try {
      const tx = d.transaction(IDB_STORE, 'readonly')
      const rq = tx.objectStore(IDB_STORE).getAllKeys()
      rq.onsuccess = () => resolve(rq.result || [])
      rq.onerror = () => resolve([])
    } catch {
      resolve([])
    }
  })
}

// طلب مباشر من المتصفح — لا يمرّ على وسيط المنصة ولا يستهلك حصتها
async function directJSON(url, timeout = 15000) {
  if (typeof fetch !== 'function') throw new Error('no-fetch')
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeout) : null
  try {
    const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
    if (!res.ok) throw new Error(`http-${res.status}`)
    return await res.json()
  } finally {
    if (timer) clearTimeout(timer)
  }
}

// هل التنزيل المباشر يعمل على هذا الجهاز؟ إن تعذّر مرةً لم نُثقل الوسيط
// بتحميلاتٍ استباقية (الوسيط له حد يومي مشترك).
let directWorks = true

async function smartJSON(url) {
  if (directWorks) {
    try {
      return await directJSON(url)
    } catch {
      directWorks = false
    }
  }
  // خطة ثانية: وسيط المنصة (له حد يومي، فلا نستعمله إلا عند الحاجة)
  return await http.getJSON(url)
}

// ── البسملة: تُعرض مرّة واحدة في رأس السورة، لا داخل الآية الأولى ──
const DIA = '[\\u064B-\\u0655\\u0670\\u06D6-\\u06ED\\u0640]*'
const BASMALA_RE = new RegExp(
  '^[\\s\\u0640]*' +
    `ب${DIA}س${DIA}م${DIA}[\\s\\u0640]+` +
    `[\\u0671\\u0627\\u0623\\u0625\\u0622]${DIA}ل${DIA}ل${DIA}ه${DIA}[\\s\\u0640]+` +
    `[\\u0671\\u0627]${DIA}ل${DIA}ر${DIA}ح${DIA}م${DIA}[\\u0670]?${DIA}ن${DIA}[\\s\\u0640]+` +
    `[\\u0671\\u0627]${DIA}ل${DIA}ر${DIA}ح${DIA}ي${DIA}م${DIA}`
)

function cutBasmala(text, surahNo, ayahNo) {
  if (ayahNo !== 1 || surahNo === 1 || surahNo === 9) return { text, bismillah: false }
  if (!text || !BASMALA_RE.test(text)) return { text, bismillah: true }
  return { text: text.replace(BASMALA_RE, '').trim(), bismillah: true }
}

function shapeSurah(d) {
  return {
    surah: {
      n: d.number,
      name: d.name,
      ayahs: d.numberOfAyahs,
      type: d.revelationType === 'Meccan' ? 'مكية' : 'مدنية',
    },
    ayahs: (d.ayahs || []).map((a) => {
      const cut = cutBasmala(a.text, d.number, a.numberInSurah)
      return {
        num: a.numberInSurah,
        text: cut.text,
        bismillah: cut.bismillah,
        juz: a.juz,
        page: a.page,
        global: a.number,
        sajda: !!a.sajda,
      }
    }),
  }
}

// صفحةٌ من المصحف المدني (١..٦٠٤) كما هي في المصحف المطبوع
function shapePage(d, pageNo) {
  return {
    page: pageNo,
    ayahs: (d.ayahs || []).map((a) => {
      const surahNo = a.surah.number
      const cut = cutBasmala(a.text, surahNo, a.numberInSurah)
      return {
        num: a.numberInSurah,
        surah: surahNo,
        surahName: a.surah.name,
        surahType: a.surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية',
        text: cut.text,
        bismillah: cut.bismillah,
        juz: a.juz,
        page: a.page,
        global: a.number,
        sajda: !!a.sajda,
      }
    }),
  }
}

function friendly(err) {
  const code = (err && err.code) || ''
  if (code === 'HOST_NOT_APPROVED' || code === 'SECRET_MISSING') {
    return 'الاتصال بمصدر النص بانتظار موافقة صاحب التطبيق.'
  }
  if (code === 'QUOTA_EXCEEDED' || code === 'DAILY_LIMIT' || code === 'RATE_LIMITED') {
    return 'تعذّر تحديث النص من المصدر الآن. أعد المحاولة بعد قليل — والسور المقروءة سابقًا تعمل دائمًا من ذاكرة جهازك.'
  }
  return 'تعذّر الوصول إلى مصدر النص الآن. تحقّق من الاتصال وأعد المحاولة — والسور المقروءة سابقًا تعمل من ذاكرة جهازك.'
}

const inflight = new Map()

export async function loadSurah(n) {
  const key = `surah:${V}:${n}`
  const cached = await cacheGet(key)
  if (cached) return { ok: true, ...cached, fromCache: true }

  if (inflight.has(key)) return inflight.get(key)

  const p = (async () => {
    try {
      const json = await smartJSON(`${TEXT_BASE}/v1/surah/${n}/quran-uthmani`)
      const shaped = shapeSurah(json.data)
      await cacheSet(key, shaped)
      return { ok: true, ...shaped }
    } catch (err) {
      return { ok: false, error: friendly(err) }
    } finally {
      inflight.delete(key)
    }
  })()

  inflight.set(key, p)
  return p
}

export async function loadPage(n) {
  const page = Math.min(PAGE_COUNT, Math.max(1, Number(n) || 1))
  const key = `page:${V}:${page}`
  const cached = await cacheGet(key)
  if (cached) return { ok: true, ...cached, fromCache: true }
  if (inflight.has(key)) return inflight.get(key)

  const p = (async () => {
    try {
      const json = await smartJSON(`${TEXT_BASE}/v1/page/${page}/quran-uthmani`)
      const shaped = shapePage(json.data, page)
      await cacheSet(key, shaped)
      return { ok: true, ...shaped }
    } catch (err) {
      return { ok: false, error: friendly(err) }
    } finally {
      inflight.delete(key)
    }
  })()

  inflight.set(key, p)
  return p
}

export function prefetchPage(n) {
  if (!n || n < 1 || n > PAGE_COUNT) return
  if (!directWorks) return
  cacheGet(`page:${V}:${n}`).then((hit) => {
    if (!hit) loadPage(n).catch(() => {})
  })
}

// تحميل استباقي هادئ للفصل التالي — يجهّز الصفحة التالية قبل الحاجة إليها
export function prefetchSurah(n) {
  if (!n) return
  if (!directWorks) return // لا نستهلك حدّ الوسيط في التحميل الاستباقي
  cacheGet(`surah:${V}:${n}`).then((hit) => {
    if (!hit) loadSurah(n).catch(() => {})
  })
}

/**
 * تنزيل المصحف كاملًا (١١٤ سورة) إلى ذاكرة الجهاز — يبدأه المستخدم بضغطة،
 * ويُحفظ كل ما نزل، فإن انقطع الاتصال في المنتصف يكمل من حيث توقّف لاحقًا.
 */
export async function downloadWholeQuran(onProgress) {
  let stored = 0
  let failed = 0
  for (let n = 1; n <= 114; n++) {
    const hit = await cacheGet(`surah:${V}:${n}`)
    if (hit) {
      stored++
    } else {
      try {
        const json = await directJSON(`${TEXT_BASE}/v1/surah/${n}/quran-uthmani`, 20000)
        await cacheSet(`surah:${V}:${n}`, shapeSurah(json.data))
        stored++
      } catch {
        failed++
        directWorks = false
        break
      }
    }
    if (onProgress) onProgress(stored, failed, n)
    await new Promise((r) => setTimeout(r, 60))
  }
  if (onProgress) onProgress(stored, failed, 114)
  return { ok: failed === 0, stored, failed }
}

export async function loadTafsir(surah, ayah) {
  const key = `tafsir:${surah}:${ayah}`
  const cached = await cacheGet(key)
  if (cached) return { ok: true, ...cached, fromCache: true }
  try {
    const json = await smartJSON(`${TEXT_BASE}/v1/ayah/${surah}:${ayah}/ar.muyassar`)
    const out = { text: json.data.text, edition: 'التفسير الميسّر' }
    await cacheSet(key, out)
    return { ok: true, ...out }
  } catch (err) {
    return { ok: false, error: friendly(err) }
  }
}

// ── بحثٌ في نصّ القرآن كاملًا ──
const NORM_RE = /[\u064B-\u0655\u0670\u06D6-\u06ED\u0640]/g
const normalizeAr = (s) =>
  String(s || '')
    .replace(NORM_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

async function scanCachedText(needle) {
  const keys = (await cacheAllKeys()).filter((k) => typeof k === 'string' && k.startsWith('surah:'))
  const out = []
  for (const k of keys) {
    const v = await cacheGet(k)
    if (!v || !v.ayahs) continue
    const surahNo = v.surah?.n
    for (const a of v.ayahs) {
      if (normalizeAr(a.text).includes(needle)) {
        out.push({ surah: surahNo, surahName: v.surah?.name, ayah: a.num, text: a.text, page: a.page })
        if (out.length >= 80) return out
      }
    }
  }
  return out
}

export async function searchQuran(query) {
  const q = String(query || '').trim()
  if (q.length < 2) return { ok: true, results: [], source: 'none' }
  const key = `search:${normalizeAr(q)}`
  const hit = await cacheGet(key)
  if (hit) return { ok: true, ...hit, fromCache: true }

  const needle = normalizeAr(q)
  let local = []
  try {
    local = await scanCachedText(needle)
  } catch {
    local = []
  }
  if (local.length >= 12) {
    const out = { results: local, source: 'device' }
    await cacheSet(key, out)
    return { ok: true, ...out }
  }

  try {
    const json = await smartJSON(`${TEXT_BASE}/v1/search/${encodeURIComponent(q)}/all/ar`)
    const matches = (json?.data?.matches || []).map((m) => ({
      surah: m.surah?.number,
      surahName: m.surah?.name,
      ayah: m.numberInSurah,
      text: m.text,
      page: m.page,
    }))
    const merged = [...local]
    for (const m of matches) {
      if (!merged.some((x) => x.surah === m.surah && x.ayah === m.ayah)) merged.push(m)
      if (merged.length >= 80) break
    }
    if (merged.length) {
      const out = { results: merged, source: 'source' }
      await cacheSet(key, out)
      return { ok: true, ...out }
    }
  } catch {
    /* نكمل بالنتائج المحلية */
  }
  return { ok: true, results: local, source: 'device', partial: true }
}
