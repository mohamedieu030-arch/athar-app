import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Youtube, Search, ExternalLink, BookOpen, BookMarked, Scale, GraduationCap,
  Sparkles, ArrowRight, Library as LibraryIcon, Play, Crown, ShieldCheck,
} from 'lucide-react'

// ── مشاهدة واستماع: تفتح يوتيوب مباشرة (لا تُشغَّل داخل التطبيق) ──
const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`

const TOPICS = [
  {
    id: 'minshawi',
    label: 'المنشاوي',
    icon: Crown,
    accent: '#d4af37',
    items: [
      { t: 'الشيخ محمد صديق المنشاوي — سورة البقرة كاملة', q: 'محمد صديق المنشاوي سورة البقرة كاملة' },
      { t: 'تلاوات المنشاوي الخاشعة — مختارات', q: 'محمد صديق المنشاوي تلاوات خاشعة' },
      { t: 'المنشاوي — المصحف المرتل كامل', q: 'المنشاوي المصحف المرتل كامل' },
      { t: 'المنشاوي — سورة الكهف ويوسف', q: 'المنشاوي سورة الكهف يوسف' },
    ],
  },
  {
    id: 'quran',
    label: 'تلاوات وقرّاء',
    icon: Play,
    accent: '#b8860b',
    items: [
      { t: 'عبد الباسط عبد الصمد — تلاوات نادرة', q: 'عبد الباسط عبد الصمد تلاوات' },
      { t: 'محمود خليل الحصري — المصحف كامل', q: 'الحصري المصحف المرتل كامل' },
      { t: 'عبد الرحمن السديس — الحرم المكي', q: 'السديس تلاوة الحرم المكي' },
      { t: 'تجويد للمبتدئين — أحكام التلاوة', q: 'تعلم التجويد للمبتدئين أحكام التلاوة' },
    ],
  },
  {
    id: 'seerah',
    label: 'السيرة والحديث',
    icon: BookMarked,
    accent: '#7c5c2b',
    items: [
      { t: 'السيرة النبوية كاملة — محاضرات', q: 'السيرة النبوية كاملة محاضرات' },
      { t: 'شرح صحيح البخاري', q: 'شرح صحيح البخاري دروس' },
      { t: 'الأربعون النووية — شرح مبسّط', q: 'شرح الأربعين النووية' },
      { t: 'أحاديث وآداب المسلم اليومية', q: 'أحاديث نبوية آداب المسلم' },
    ],
  },
  {
    id: 'fiqh',
    label: 'فقه العبادات',
    icon: Scale,
    accent: '#6b7f5c',
    items: [
      { t: 'تعليم الوضوء والصلاة خطوة بخطوة', q: 'تعليم الوضوء والصلاة خطوة بخطوة' },
      { t: 'أحكام الصلاة والسنن الرواتب', q: 'أحكام الصلاة السنن الرواتب' },
      { t: 'أركان الإسلام والإيمان — شرح', q: 'أركان الإسلام والإيمان شرح' },
      { t: 'أذكار الصباح والمساء', q: 'أذكار الصباح والمساء مكتوبة صوت' },
    ],
  },
  {
    id: 'tafsir',
    label: 'تفسير وعلوم',
    icon: GraduationCap,
    accent: '#8a6d3b',
    items: [
      { t: 'تفسير القرآن الكريم كامل', q: 'تفسير القرآن الكريم كامل محاضرات' },
      { t: 'أسماء الله الحسنى — معانيها', q: 'أسماء الله الحسنى معانيها شرح' },
      { t: 'الرقائق والمواعظ — القلب السليم', q: 'رقائق ومواعظ إسلامية مؤثرة' },
      { t: 'قيام الليل — كيف تبدأ؟', q: 'قيام الليل للمبتدئين' },
    ],
  },
]

const SITES = [
  { name: 'المصحف الإلكتروني', note: 'نصٌّ عثماني وتلاوات', url: 'https://quran.com' },
  { name: 'موسوعة الحديث', note: 'الكتب الستة والمسانيد', url: 'https://sunnah.com' },
  { name: 'الدرر السنية', note: 'فتاوى وأبحاث محرّرة', url: 'https://dorar.net' },
  { name: 'ابن باز', note: 'مجموع فتاوى ومقالات', url: 'https://binbaz.org.sa' },
  { name: 'الإسلام سؤال وجواب', note: 'فتاوى مبوّبة', url: 'https://islamqa.info/ar' },
  { name: 'مجمع الملك فهد', note: 'مصحف المدينة وتلاواته', url: 'https://qurancomplex.gov.sa' },
  { name: 'المكتبة الشاملة', note: 'كتب التراث والفقه', url: 'https://shamela.ws' },
  { name: 'الألوكة', note: 'مقالات وخطب ومحاضرات', url: 'https://www.alukah.net' },
]

export default function Library() {
  const [topic, setTopic] = useState('minshawi')
  const [q, setQ] = useState('')

  const active = useMemo(() => TOPICS.find((t) => t.id === topic) || TOPICS[0], [topic])
  const found = (s) => !q.trim() || s.t.includes(q.trim()) || s.q.includes(q.trim())

  const openSearch = () => {
    const term = q.trim()
    window.open(yt(term || 'تلاوات القرآن الكريم'), '_blank', 'noopener')
  }

  return (
    <div className="space-y-4 md:space-y-5">
      <header className="fade-up flex items-start justify-between gap-3">
        <div>
          <h1 className="display text-3xl md:text-4xl ink">الدروس والمراجع</h1>
          <p className="text-xs muted mt-1">يوتيوب والمراجع الإسلامية — في مكان واحد</p>
        </div>
        <span className="chip px-2.5 py-1.5 text-[10px] inline-flex items-center gap-1">
          <Youtube size={12} /> يوتيوب
        </span>
      </header>

      {/* بحث يوتيوب */}
      <section className="fade-up card p-3" style={{ animationDelay: '40ms' }}>
        <div className="flex items-center gap-2">
          <Search size={15} className="muted shrink-0" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && openSearch()}
            placeholder="ابحث في يوتيوب: تلاوة، درس، سيرة…"
            className="flex-1 bg-transparent outline-none text-[13px] ink placeholder:text-[var(--muted)]"
          />
          <button onClick={openSearch} className="btn-gold px-3 py-1.5 text-[11px] shrink-0">بحث</button>
        </div>
        <p className="text-[9px] muted mt-2 leading-relaxed">
          البحث والمقاطع تُفتح في يوتيوب خارج التطبيق — التطبيق لا يشغّل مقاطع يوتيوب بداخله.
        </p>
      </section>

      {/* تبويبات المواضيع */}
      <div className="flex gap-2 overflow-x-auto scroll-slim pb-1 fade-up" style={{ animationDelay: '60ms' }}>
        {TOPICS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTopic(t.id)}
              className={`shrink-0 chip px-3 py-2 text-[11px] inline-flex items-center gap-1.5 ${topic === t.id ? 'chip-on' : ''}`}
            >
              <Icon size={12} /> {t.label}
            </button>
          )
        })}
      </div>

      {/* بطاقات المحتوى */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3 fade-up" style={{ animationDelay: '80ms' }}>
        {active.items.filter(found).map((it) => (
          <a
            key={it.t}
            href={yt(it.q)}
            target="_blank"
            rel="noreferrer"
            className="card p-4 flex items-start gap-3 press"
          >
            <span
              className="h-10 w-10 shrink-0 grid place-items-center rounded-full"
              style={{ background: 'var(--gold-soft)' }}
            >
              <Play size={15} className="gold" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-bold ink leading-relaxed">{it.t}</span>
              <span className="block text-[10px] muted mt-0.5">اضغط للفتح في يوتيوب</span>
            </span>
            <ExternalLink size={13} className="muted shrink-0 mt-1" />
          </a>
        ))}
        {active.items.filter(found).length === 0 && (
          <div className="card p-6 text-center md:col-span-2">
            <p className="text-[12px] muted">لا اقتراح بهذا الاسم — جرّب زر «بحث» لتبحث في يوتيوب مباشرة.</p>
          </div>
        )}
      </section>

      {/* المراجع */}
      <section className="fade-up" style={{ animationDelay: '110ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <LibraryIcon size={15} className="gold" />
          <h2 className="text-sm font-bold ink">مراجع موثوقة</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {SITES.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="card-flat p-3 hover:border-[var(--gold)] transition"
            >
              <span className="flex items-center justify-between mb-1">
                <BookOpen size={13} className="gold" />
                <ExternalLink size={11} className="muted" />
              </span>
              <span className="block text-[11.5px] font-bold ink truncate">{s.name}</span>
              <span className="block text-[9px] muted truncate">{s.note}</span>
            </a>
          ))}
        </div>
      </section>

      {/* داخل التطبيق */}
      <section className="card p-4 fade-up" style={{ animationDelay: '140ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">كله داخل أثر — بلا مغادرة</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            { to: '/quran', label: 'المصحف والتلاوات', note: 'المنشاوي و٢٧ قارئًا' },
            { to: '/radio', label: 'إذاعة القرآن من القاهرة', note: 'بثٌّ مباشر' },
            { to: '/hadith', label: 'الحديث والسُّنن', note: 'مختاراتٌ موثّقة' },
            { to: '/kids', label: 'ركن الصغار', note: 'الوضوء والصلاة بالحركة' },
          ].map((l) => (
            <Link key={l.to} to={l.to} className="card-flat p-3 flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] font-bold ink truncate">{l.label}</span>
                <span className="block text-[9px] muted truncate">{l.note}</span>
              </span>
              <ArrowRight size={13} className="muted shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      <p className="text-center text-[10px] muted inline-flex items-center justify-center gap-1.5 w-full leading-relaxed">
        <ShieldCheck size={11} className="gold" /> التطبيق لا يحمّل محتوى يوتيوب بداخله، ولا يجمع بيانات المشاهدة.
      </p>
    </div>
  )
}
