import { SURAHS } from './quran'

// القرّاء — ترتيب مميّز: المنشاوي أولًا بوسم «الطبقة الذهبية»
// التلاوات آية-بآية من مكتبة everyayah الصوتية (ملفات mp3 ثابتة الروابط)
export const RECITERS = [
  {
    id: 'minshawi',
    name: 'محمد صديق المنشاوي',
    latin: 'Al-Minshawi',
    // الاسم الصحيح لمجلد التلاوات على المكتبة الصوتية (Minshawy وليس Minshawi)
    base: 'https://everyayah.com/data/Minshawy_Murattal_128kbps/',
    // مسار بديل يُجرَّب تلقائيًا إن تعذّر الأول
    alt: ['https://everyayah.com/data/Minshawy_Teacher_128kbps/'],
    golden: true,
    note: 'الطبقة الذهبية — صوتٌ من نور، ترتيلٌ يُهدّئ القلب',
  },
  {
    id: 'abdulbasit',
    name: 'عبد الباسط عبد الصمد',
    latin: 'Abdul Basit',
    base: 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/',
    note: 'المقرئ الكبير — تجويدٌ خالد',
  },
  {
    id: 'sudais',
    name: 'عبد الرحمن السديس',
    latin: 'Al-Sudais',
    base: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/',
    note: 'إمام الحرم المكي',
  },
  {
    id: 'husary',
    name: 'محمود خليل الحصري',
    latin: 'Al-Husary',
    base: 'https://everyayah.com/data/Husary_128kbps/',
    note: 'شيخ القرّاء — حُجّة في التلاوة',
  },
  {
    id: 'shatri',
    name: 'أبو بكر الشاطري',
    latin: 'Al-Shatri',
    base: 'https://everyayah.com/data/Abu_Bakr_Ash-Shaatree_128kbps/',
    note: 'تلاوة هادئة متأنية',
  },
  {
    id: 'maher',
    name: 'ماهر المعيقلي',
    latin: 'Maher Al-Muaiqly',
    base: 'https://everyayah.com/data/MaherAlMuaiqly128kbps/',
    note: 'إمام الحرم المكي',
  },
  {
    id: 'ajmi',
    name: 'أحمد بن علي العجمي',
    latin: 'Al-Ajmi',
    base: 'https://everyayah.com/data/ahmed_ibn_ali_al_ajamy_128kbps/',
    note: 'صوتٌ مؤثر',
  },
  {
    id: 'ghamdi',
    name: 'سعد الغامدي',
    latin: 'Saad Al-Ghamdi',
    base: 'https://everyayah.com/data/Ghamadi_40kbps/',
    note: 'ترتيلٌ ميسّر',
  },
  {
    id: 'shuraim',
    name: 'سعود الشريم',
    latin: 'Saud Al-Shuraim',
    base: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/',
    note: 'إمام الحرم المكي',
  },
  {
    id: 'alafasy',
    name: 'مشاري العفاسي',
    latin: 'Mishary Alafasy',
    base: 'https://everyayah.com/data/Alafasy_128kbps/',
    note: 'صوتٌ عذبٌ مشهور',
  },
  {
    id: 'tablawi',
    name: 'محمد الطبلاوي',
    latin: 'Al-Tablawi',
    base: 'https://everyayah.com/data/Mohammad_al_Tablaway_128kbps/',
    note: 'من أعلام التلاوة المصرية',
  },
  {
    id: 'ayyoub',
    name: 'محمد أيوب',
    latin: 'Muhammad Ayyoub',
    base: 'https://everyayah.com/data/Muhammad_Ayyoub_128kbps/',
    note: 'إمام المسجد النبوي',
  },
  {
    id: 'hudhaify',
    name: 'علي الحذيفي',
    latin: 'Al-Hudhaify',
    base: 'https://everyayah.com/data/Hudhaify_128kbps/',
    note: 'إمام المسجد النبوي',
  },
  {
    id: 'dussary',
    name: 'ياسر الدوسري',
    latin: 'Yasser Al-Dussary',
    base: 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/',
    note: 'تلاوةٌ خشوعٌ مؤثرة',
  },
  {
    id: 'qatami',
    name: 'ناصر القطامي',
    latin: 'Nasser Al-Qatami',
    base: 'https://everyayah.com/data/Nasser_Alqatami_128kbps/',
    note: 'صوتٌ ندِيّ',
  },
  {
    id: 'juhaynee',
    name: 'عبد الله الجهني',
    latin: 'Al-Juhaynee',
    base: 'https://everyayah.com/data/Abdullaah_3awwaad_Al-Juhaynee_128kbps/',
    note: 'إمام الحرم المكي',
  },
  {
    id: 'budair',
    name: 'صلاح البدير',
    latin: 'Salah Al-Budair',
    base: 'https://everyayah.com/data/Salah_Al_Budair_128kbps/',
    note: 'إمام المسجد النبوي',
  },
  {
    id: 'jaleel',
    name: 'خالد الجليل',
    latin: 'Khalid Al-Jaleel',
    base: 'https://everyayah.com/data/Khaalid_Abdullaah_al-Jaleel_128kbps/',
    note: 'ترتيلٌ خاشع',
  },
  {
    id: 'basfar',
    name: 'عبد الله بصفر',
    latin: 'Abdullah Basfar',
    base: 'https://everyayah.com/data/Abdullah_Basfar_32kbps/',
    note: 'تجويدٌ متقن',
  },
  {
    id: 'rifai',
    name: 'هاني الرفاعي',
    latin: 'Hani Ar-Rifai',
    base: 'https://everyayah.com/data/Hani_Rifai_192kbps/',
    note: 'صوتٌ هادئٌ دافئ',
  },
  {
    id: 'minshawi_mujawwad',
    name: 'المنشاوي — مجوّد',
    latin: 'Al-Minshawi Mujawwad',
    base: 'https://everyayah.com/data/Minshawy_Mujawwad_192kbps/',
    alt: ['https://everyayah.com/data/Minshawy_Murattal_128kbps/'],
    note: 'مرتبة التجويد الكاملة',
  },
  {
    id: 'abdulbasit_mujawwad',
    name: 'عبد الباسط — مجوّد',
    latin: 'Abdul Basit Mujawwad',
    base: 'https://everyayah.com/data/Abdul_Basit_Mujawwad_128kbps/',
    note: 'مقاماتٌ وتجويد',
  },
  {
    id: 'fares',
    name: 'فارس عباد',
    latin: 'Fares Abbad',
    base: 'https://everyayah.com/data/Fares_Abbad_128kbps/',
    note: 'صوتٌ خاشعٌ متمكّن',
  },
  {
    id: 'bukhatir',
    name: 'صلاح بوخاطر',
    latin: 'Salah Bukhatir',
    base: 'https://everyayah.com/data/Salaah_AbdulRahman_Bukhatir_128kbps/',
    note: 'ترتيلٌ مؤثرٌ هادئ',
  },
  {
    id: 'jibreel',
    name: 'محمد جبريل',
    latin: 'Muhammad Jibreel',
    base: 'https://everyayah.com/data/Muhammad_Jibreel_128kbps/',
    note: 'من كبار قرّاء مصر',
  },
  {
    id: 'abdulkareem',
    name: 'محمد عبد الكريم',
    latin: 'Muhammad Abdul Kareem',
    base: 'https://everyayah.com/data/Muhammad_AbdulKareem_128kbps/',
    note: 'تلاوةٌ سودانيةٌ عذبة',
  },
  {
    id: 'akdur',
    name: 'إبراهيم أكدور',
    latin: 'Ibrahim Akdur',
    base: 'https://everyayah.com/data/Ibrahim_Akdur_128kbps/',
    note: 'ترتيلٌ متأنٍّ مرتب',
  },
  {
    id: 'husary_mujawwad',
    name: 'الحصري — مجوّد',
    latin: 'Al-Husary Mujawwad',
    base: 'https://everyayah.com/data/Husary_Mujawwad_128kbps/',
    note: 'المرتبة الكاملة للحصري',
  },
]

export const pad3 = (n) => String(n).padStart(3, '0')

// نسخة المصحف الصوتية على شبكة islamic.network (أية-بآية برقم الآية العام)
// نستعملها كمصدرٍ أول موازٍ لمكتبة everyayah حتى لا يتوقف الصوت أبدًا.
const ISLAMIC_EDITION = {
  minshawi: 'ar.minshawi',
  abdulbasit: 'ar.abdulbasitmurattal',
  sudais: 'ar.abdurrahmaansudais',
  husary: 'ar.husary',
  shatri: 'ar.shaatree',
  maher: 'ar.mahermuaiqly',
  ajmi: 'ar.ahmedajamy',
  shuraim: 'ar.saoodshuraym',
  alafasy: 'ar.alafasy',
  ayyoub: 'ar.muhammadayyoub',
  hudhaify: 'ar.hudhaify',
  basfar: 'ar.abdullahbasfar',
  rifai: 'ar.hanirifai',
  minshawi_mujawwad: 'ar.minshawimujawwad',
  fares: 'ar.faresabbad',
  jibreel: 'ar.muhammadjibreel',
  husary_mujawwad: 'ar.husarymujawwad',
}

export const reciterById = (id) => RECITERS.find((x) => x.id === id) || RECITERS[0]

export const ayahAudioUrl = (reciterId, surah, ayah, global) => ayahAudioUrls(reciterId, surah, ayah, global)[0]

// كل المسارات المحتملة للقارئ بالترتيب: مصدر islamic.network ثم everyayah
// (الأساسي ثم الطبعات البديلة) ثم نسخة أخفض جودة.
// التشغيل يجرّبها واحدةً تلو الأخرى حتى ينجح واحد — فلا تظهر رسالة عجز
// بسبب مصدرٍ واحد تعطّل.
export const ayahAudioUrls = (reciterId, surah, ayah, global) => {
  const r = reciterById(reciterId)
  const edition = ISLAMIC_EDITION[r.id]
  const out = []
  if (edition && global) out.push(`https://cdn.islamic.network/quran/audio/128/${edition}/${global}.mp3`)
  for (const b of [r.base, ...(r.alt || [])]) {
    if (b) out.push(`${b}${pad3(surah)}${pad3(ayah)}.mp3`)
  }
  if (edition && global) out.push(`https://cdn.islamic.network/quran/audio/64/${edition}/${global}.mp3`)
  return out
}

export const GOLDEN_RECITER = 'minshawi'

// ── أرقام الآيات العامّة (١..٦٢٣٦) — تُحسب من عدد آيات كل سورة ──
const OFFSETS = (() => {
  const o = [0]
  let sum = 0
  for (const s of SURAHS) {
    sum += s.ayahs
    o.push(sum)
  }
  return o
})()

export const globalAyahNumber = (surah, ayah) => (OFFSETS[Number(surah) - 1] || 0) + Number(ayah)
export const ayahCountOf = (surah) => (SURAHS.find((s) => s.n === Number(surah)) || {}).ayahs || 0

// ── تلاوة السورة كاملة (ملفٌّ واحد قابل للتقديم والإرجاع) ──
// تُجرَّب أولًا، فإن لم تتوفّر للسورة أو للقارئ انتقل المشغّل إلى
// التشغيل آية-بآية تلقائيًا — فلا يتوقف الصوت.
export const surahAudioUrls = (reciterId, surah) => {
  const r = reciterById(reciterId)
  const edition = ISLAMIC_EDITION[r.id]
  if (!edition) return []
  const s = Number(surah)
  if (!s || s < 1 || s > 114) return []
  return [
    `https://cdn.islamic.network/quran/audio-surah/128/${edition}/${s}.mp3`,
    `https://cdn.islamic.network/quran/audio-surah/64/${edition}/${s}.mp3`,
  ]
}

// بحثٌ في أسماء الشيوخ
const stripAr = (s) =>
  (s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

export function searchReciters(query) {
  const q = stripAr(query)
  if (!q) return RECITERS
  return RECITERS.filter(
    (r) =>
      stripAr(r.name).includes(q) ||
      stripAr(r.note).includes(q) ||
      stripAr(r.latin).includes(q) ||
      r.id.includes(q)
  )
}
