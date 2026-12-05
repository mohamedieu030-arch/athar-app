// ─────────────────────────────────────────────
// متجر أثر — أشكال المصحف، السبحة الواقعية والإلكترونية، وعملة «نور»
// العملة على هيئة مصحفٍ صغير (انظر components/Coin.jsx)
// ─────────────────────────────────────────────

export const CURRENCY = {
  name: 'نور',
  plural: 'أنوار',
}

// أشكال المصحف (المظاهر). id يطابق صنف CSS باسم read-<id>
export const MUSHAF_THEMES = [
  {
    id: 'madinah',
    name: 'مصحف المدينة',
    desc: 'ورقٌ عاجي وإطارٌ رفيع — المظهر الكلاسيكي',
    price: 0,
    cat: 'mushaf',
    swatch: ['#faf3e0', '#b8860b', '#3a2a12'],
  },
  {
    id: 'minimal',
    name: 'نقاء',
    desc: 'أبيض نقيٌّ ومساحةٌ للتنفّس',
    price: 0,
    cat: 'mushaf',
    swatch: ['#ffffff', '#e8e4da', '#1e1e1e'],
  },
  {
    id: 'royal',
    name: 'الإطار الملكي',
    desc: 'إطارٌ ذهبيٌّ مزدوج بلمسةٍ فخمة',
    price: 120,
    cat: 'mushaf',
    swatch: ['#fffdf6', '#d4af37', '#7a5a0a'],
  },
  {
    id: 'night',
    name: 'ليلة دافئة',
    desc: 'ورقٌ كهرماني مريح للعين ليلًا',
    price: 90,
    cat: 'mushaf',
    swatch: ['#241c12', '#e3be5e', '#f4e6c8'],
  },
  {
    id: 'sand',
    name: 'رمال الحجاز',
    desc: 'لونُ رملٍ دافئ وخطٌّ واضح، جديد',
    price: 100,
    cat: 'mushaf',
    tag: 'جديد',
    swatch: ['#fdf5e6', '#e2c795', '#4a3a1c'],
  },
  {
    id: 'rose',
    name: 'وردٌ خجول',
    desc: 'ورديٌّ ناعم لقراءةٍ هادئة، جديد',
    price: 130,
    cat: 'mushaf',
    tag: 'جديد',
    swatch: ['#fff7f8', '#e9b9c4', '#5a1f2b'],
  },
  {
    id: 'marble',
    name: 'رخام فاخر',
    desc: 'نسيجُ رخامٍ بعروقٍ ذهبية',
    price: 160,
    cat: 'mushaf',
    swatch: ['#f2f0ec', '#b8860b', '#4a463f'],
  },
  {
    id: 'emerald',
    name: 'زمرد',
    desc: 'أخضرُ هادئ وحواشٍ ذهبية',
    price: 170,
    cat: 'mushaf',
    swatch: ['#eaf5ee', '#1fbf8f', '#0b3d2e'],
  },
  {
    id: 'pearl',
    name: 'لؤلؤ',
    desc: 'لمعةٌ لؤلؤية ناعمة',
    price: 190,
    cat: 'mushaf',
    swatch: ['#fbf9f5', '#cfc4ad', '#5b5344'],
  },
  {
    id: 'velvet',
    name: 'مخمل ملكي',
    desc: 'أحمرُ داكن فخم بكتابةٍ ذهبية',
    price: 200,
    cat: 'mushaf',
    tag: 'حصري',
    swatch: ['#2a0f14', '#d4af37', '#f7e7c0'],
  },
  {
    id: 'sapphire',
    name: 'ياقوت أزرق',
    desc: 'أزرقُ ليليّ عميق وحروفٌ فضيّة، جديد',
    price: 210,
    cat: 'mushaf',
    tag: 'جديد',
    swatch: ['#0d1b3a', '#142c56', '#e9efff'],
  },
  {
    id: 'andalus',
    name: 'أندلسي',
    desc: 'زخرفةٌ أندلسية بلا نهاية',
    price: 220,
    cat: 'mushaf',
    swatch: ['#fdf6ea', '#0f7a6c', '#b8860b'],
  },
  {
    id: 'noir',
    name: 'ليلٌ وذهب',
    desc: 'أسودُ فخم بكتابةٍ ذهبية — الأكثر طلبًا',
    price: 240,
    cat: 'mushaf',
    tag: 'حصري',
    swatch: ['#15130f', '#d4af37', '#f0dda8'],
  },
]

export const themeById = (id) => MUSHAF_THEMES.find((t) => t.id === id) || MUSHAF_THEMES[0]

// أشكال السبحة: واقعية (خرزٌ على خيط) أو إلكترونية
export const TASBIH_SKINS = [
  {
    id: 'classic-gold',
    type: 'classic',
    name: 'ذهبٌ خالص',
    desc: 'خرزٌ ذهبي على خيطٍ حريري',
    price: 0,
    a: '#f8e6a2',
    b: '#b8860b',
    thread: '#8a6a1f',
  },
  {
    id: 'electronic-lux',
    type: 'electronic',
    name: 'السبحة الإلكترونية',
    desc: 'عدّادٌ رقمي أنيق بلمسةٍ ذهبية',
    price: 0,
    body: ['#fdfaf2', '#ddd0ae'],
    accent: '#b8860b',
  },
  {
    id: 'classic-emerald',
    type: 'classic',
    name: 'زمرد',
    desc: 'خرزٌ أخضر متوهّج',
    price: 110,
    a: '#5ae8bb',
    b: '#067a58',
    thread: '#0a4636',
  },
  {
    id: 'classic-coral',
    type: 'classic',
    name: 'مرجان',
    desc: 'برتقاليُّ مرجانيٍّ دافئ، جديد',
    price: 115,
    tag: 'جديد',
    a: '#ffbb8f',
    b: '#c2471a',
    thread: '#7a2a0c',
  },
  {
    id: 'classic-ruby',
    type: 'classic',
    name: 'ياقوت',
    desc: 'أحمرُ ورديٌّ عميق',
    price: 130,
    a: '#ff9fb4',
    b: '#8c0f2f',
    thread: '#4d0718',
  },
  {
    id: 'classic-amber',
    type: 'classic',
    name: 'كهرمان',
    desc: 'كهرمانٌ دافئ شفّاف',
    price: 140,
    a: '#ffd27a',
    b: '#a2540a',
    thread: '#5c2f05',
  },
  {
    id: 'classic-sapphire',
    type: 'classic',
    name: 'ياقوت أزرق',
    desc: 'أزرقُ ملكي',
    price: 150,
    a: '#93bcff',
    b: '#123a86',
    thread: '#0a2145',
  },
  {
    id: 'classic-onyx',
    type: 'classic',
    name: 'عقيق أسود',
    desc: 'أسودُ صقيل بلمعةٍ رصينة',
    price: 150,
    a: '#71717c',
    b: '#141418',
    thread: '#000000',
  },
  {
    id: 'classic-pearl',
    type: 'classic',
    name: 'لؤلؤ',
    desc: 'لؤلؤٌ أبيض ناعم',
    price: 170,
    a: '#ffffff',
    b: '#cdc4b2',
    thread: '#9a9384',
  },
  {
    id: 'classic-turquoise',
    type: 'classic',
    name: 'فيروز',
    desc: 'فيروزٌ صافٍ كسماء الفجر، جديد',
    price: 160,
    tag: 'جديد',
    a: '#a8f2ef',
    b: '#0f8b93',
    thread: '#065056',
  },
  {
    id: 'electronic-jade',
    type: 'electronic',
    name: 'جهاز الزمرد',
    desc: 'شاشةٌ زمردية بإضاءةٍ خفيفة، جديد',
    price: 200,
    tag: 'جديد',
    body: ['#0f2018', '#07110d'],
    accent: '#5ae8bb',
  },
  {
    id: 'electronic-neon',
    type: 'electronic',
    name: 'عدّادٌ متوهّج',
    desc: 'شاشةٌ ليلية بذهبٍ متوهّج',
    price: 220,
    a: '#ffbb8f',
    tag: 'حصري',
    body: ['#1c1509', '#0f0b05'],
    accent: '#e3be5e',
  },
]

export const skinById = (id) => TASBIH_SKINS.find((s) => s.id === id) || TASBIH_SKINS[0]

// تبويبات المتجر
export const STORE_CATS = [
  { id: 'all', label: 'الكل' },
  { id: 'mushaf', label: 'أشكال المصحف' },
  { id: 'classic', label: 'سبحة واقعية' },
  { id: 'electronic', label: 'سبحة إلكترونية' },
]

export const STORE_ITEMS = [
  ...MUSHAF_THEMES.map((t) => ({ ...t, cat: 'mushaf', kind: 'mushaf' })),
  ...TASBIH_SKINS.map((s) => ({ ...s, cat: s.type, kind: 'tasbih' })),
]

export const itemById = (id) => STORE_ITEMS.find((i) => i.id === id)

// المهام اليومية — كل مهمة تُمنح مرة واحدة في اليوم
export const MISSIONS = [
  {
    id: 'quran',
    label: 'افتح المصحف واقرأ',
    desc: 'آيةٌ واحدةٌ تكفي لتُضيء يومك',
    reward: 5,
    to: '/quran',
  },
  {
    id: 'tasbih',
    label: 'أكمل دورة تسبيح',
    desc: 'ثلاثةٌ وثلاثون على السبحة',
    reward: 6,
    to: '/tools/tasbih',
  },
  {
    id: 'adhkar',
    label: 'أذكار الصباح أو المساء',
    desc: 'أتمّ ذكرًا واحدًا كاملًا',
    reward: 6,
    to: '/tools/adhkar',
  },
  {
    id: 'radio',
    label: 'استمع لإذاعة القرآن',
    desc: 'دقيقةٌ من بثّ القرآن الكريم',
    reward: 4,
    to: '/radio',
  },
  {
    id: 'fajr',
    label: 'سجّل في رجال الفجر',
    desc: 'صلِّ الفجر في وقتها وسجّل حضورك',
    reward: 15,
    to: '/fajr',
  },
  {
    id: 'werd',
    label: 'أتمّ وردك اليومي',
    desc: 'أكمل هدف الورد الذي اخترته',
    reward: 12,
    to: '/quran',
  },
]

export const missionById = (id) => MISSIONS.find((m) => m.id === id)
