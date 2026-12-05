import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mail, Chrome, Apple, Check, ChevronLeft, Smartphone, ShieldCheck,
  Sparkles, Users, Flame, ShoppingBag, BookOpen, Loader2, AlertTriangle,
  RotateCw, UserCheck, Type, Volume2, WifiOff, Phone, KeyRound, Pencil,
  ArrowRight, Send, BadgeCheck, Clock,
} from 'lucide-react'
import { auth } from '../lib/auth'
import { email } from '../lib/email'
import { useProfile } from '../hooks/useProfile'
import { useZoom, useAudioPrefs } from '../hooks/useReadingPrefs'
import { reciterById } from '../data/reciters'

const GUEST_KEY = 'athar.guest'
const IDENTITY_KEY = 'athar.identity'

const COUNTRIES = [
  { iso: 'EG', name: 'مصر', dial: '+20' },
  { iso: 'SA', name: 'السعودية', dial: '+966' },
  { iso: 'AE', name: 'الإمارات', dial: '+971' },
  { iso: 'KW', name: 'الكويت', dial: '+965' },
  { iso: 'QA', name: 'قطر', dial: '+974' },
  { iso: 'BH', name: 'البحرين', dial: '+973' },
  { iso: 'OM', name: 'عُمان', dial: '+968' },
  { iso: 'JO', name: 'الأردن', dial: '+962' },
  { iso: 'PS', name: 'فلسطين', dial: '+970' },
  { iso: 'LB', name: 'لبنان', dial: '+961' },
  { iso: 'SY', name: 'سوريا', dial: '+963' },
  { iso: 'IQ', name: 'العراق', dial: '+964' },
  { iso: 'YE', name: 'اليمن', dial: '+967' },
  { iso: 'SD', name: 'السودان', dial: '+249' },
  { iso: 'LY', name: 'ليبيا', dial: '+218' },
  { iso: 'TN', name: 'تونس', dial: '+216' },
  { iso: 'DZ', name: 'الجزائر', dial: '+213' },
  { iso: 'MA', name: 'المغرب', dial: '+212' },
  { iso: 'MR', name: 'موريتانيا', dial: '+222' },
  { iso: 'SO', name: 'الصومال', dial: '+252' },
  { iso: 'DJ', name: 'جيبوتي', dial: '+253' },
  { iso: 'KM', name: 'جزر القمر', dial: '+269' },
  { iso: 'TR', name: 'تركيا', dial: '+90' },
  { iso: 'PK', name: 'باكستان', dial: '+92' },
  { iso: 'IN', name: 'الهند', dial: '+91' },
  { iso: 'ID', name: 'إندونيسيا', dial: '+62' },
  { iso: 'MY', name: 'ماليزيا', dial: '+60' },
  { iso: 'NG', name: 'نيجيريا', dial: '+234' },
  { iso: 'GB', name: 'بريطانيا', dial: '+44' },
  { iso: 'US', name: 'أمريكا', dial: '+1' },
]

const PERKS = [
  { icon: BookOpen, t: 'وردك وعلاماتك محفوظة', d: 'تكمل من حيث توقفت على أي جهاز' },
  { icon: ShoppingBag, t: 'أنوارك ومقتنياتك', d: 'أشكال المصحف والسبحة تبقى معك' },
  { icon: Users, t: 'أصدقاؤك ومدونتك', d: 'طلبات الصداقة والمنشورات الخاصة' },
  { icon: Flame, t: 'سلسلة أيامك', d: 'وتقدّمك في مسابقة رجال الفجر' },
]

const inPreview = () => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

function readIdentity() {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY)
    if (!raw) return null
    const v = JSON.parse(raw)
    return v && typeof v === 'object' ? v : null
  } catch {
    return null
  }
}

function writeIdentity(v) {
  try {
    localStorage.setItem(IDENTITY_KEY, JSON.stringify(v))
  } catch {
    /* تجاهل */
  }
}

const digits = (s) => String(s || '').replace(/[^\d]/g, '')

export default function Account() {
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [step, setStep] = useState('home') // home | phone | verify
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST_KEY) === '1')
  const [identity, setIdentity] = useState(() => readIdentity())

  // نموذج الاسم والهاتف
  const [name, setName] = useState(() => readIdentity()?.name || '')
  const [dial, setDial] = useState(() => readIdentity()?.dial || '+20')
  const [phone, setPhone] = useState(() => readIdentity()?.phone || '')
  const [formErr, setFormErr] = useState(null)

  // خطوة رمز التحقق (بريد حقيقي)
  const [addr, setAddr] = useState(() => readIdentity()?.email || '')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [verifyMsg, setVerifyMsg] = useState(null)
  const [wait, setWait] = useState(0)
  const timerRef = useRef(0)

  const { profile, save } = useProfile()
  const { zoom } = useZoom()
  const { prefs } = useAudioPrefs()

  useEffect(() => auth.onAuthChange((u) => {
    setUser(u)
    if (u) {
      setError(null)
      setGuest(false)
      localStorage.removeItem(GUEST_KEY)
    }
  }), [])

  // عدّاد انتظار إعادة إرسال الرمز
  useEffect(() => {
    if (wait <= 0) return
    timerRef.current = window.setTimeout(() => setWait((w) => w - 1), 1000)
    return () => window.clearTimeout(timerRef.current)
  }, [wait])

  const displayName = useMemo(
    () => profile?.name || identity?.name || user?.displayName || '',
    [profile?.name, identity?.name, user?.displayName]
  )

  // الدخول عبر النافذة الرسمية (Google / Apple / بريد وكلمة مرور)
  const open = async (label) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const u = await auth.signIn()
      if (u) {
        setUser(u)
        if (!profile?.name && u.displayName) await save({ name: u.displayName })
      } else if (!auth.isAuthenticated()) {
        setError(
          inPreview()
            ? `لم يكتمل ${label || 'الدخول'}. متابعة Google وApple لا تعمل داخل معاينة المحرّر — افتح التطبيق المنشور وأعد المحاولة، أو ادخل بالبريد من نفس النافذة، أو سجّل بالاسم والهاتف أدناه.`
            : `لم يكتمل ${label || 'الدخول'}. أعد المحاولة، أو ادخل بطريقة أخرى — أو استمر كزائر فكل الأقسام تعمل.`
        )
      }
    } catch {
      setError('تعذّر إتمام الدخول الآن. أعد المحاولة بعد لحظات، أو سجّل بالاسم والهاتف، أو تابع كزائر.')
    } finally {
      setBusy(false)
    }
  }

  const useGuest = () => {
    localStorage.setItem(GUEST_KEY, '1')
    setGuest(true)
    setError(null)
  }

  // ── الخطوة الأولى: الاسم ورقم الهاتف ──
  const submitPhone = async () => {
    const clean = digits(phone)
    if (name.trim().length < 2) {
      setFormErr('اكتب اسمك الكامل (حرفان على الأقل).')
      return
    }
    if (clean.length < 7 || clean.length > 15) {
      setFormErr('رقم الهاتف غير مكتمل — اكتب الرقم بلا مفتاح الدولة.')
      return
    }
    setFormErr(null)
    const next = {
      name: name.trim(),
      dial,
      phone: clean,
      full: `${dial}${clean}`,
      email: addr.trim() || identity?.email || '',
      verified: !!identity?.verified,
      at: new Date().toISOString(),
    }
    writeIdentity(next)
    setIdentity(next)
    await save({ name: next.name, phone: next.full })
    setStep('verify')
  }

  // ── الخطوة الثانية: رمز تحقق حقيقي على البريد ──
  const sendCode = async () => {
    const to = addr.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
      setVerifyMsg({ kind: 'err', text: 'اكتب بريدًا إلكترونيًا صحيحًا ليصلك الرمز عليه.' })
      return
    }
    setSending(true)
    setVerifyMsg(null)
    try {
      await email.sendCode(to, {
        subject: 'رمز التحقق — أثر',
        body: 'رمز التحقق الخاص بك في أثر هو {code}. ينتهي خلال عشر دقائق.',
      })
      setCodeSent(true)
      setWait(45)
      setVerifyMsg({ kind: 'ok', text: `أرسلنا الرمز إلى ${to} — تفقّد صندوق الوارد (والمهملات).` })
    } catch (e) {
      const c = e && e.code
      if (c === 'RATE_LIMITED') {
        const secs = Number(e?.body?.retryAfterSeconds || 0)
        setWait(secs > 0 ? secs : 60)
        setVerifyMsg({ kind: 'err', text: 'أُرسل رمز منذ قليل. انتظر قليلًا ثم أعد المحاولة — الرمز السابق ما زال يعمل.' })
      } else if (c === 'QUOTA_EXCEEDED') {
        setVerifyMsg({ kind: 'err', text: 'بلغ التطبيق حد الرسائل اليومي. تستطيع تخطّي التحقق الآن وإكماله لاحقًا من صفحة الحساب.' })
      } else {
        setVerifyMsg({ kind: 'err', text: 'تعذّر إرسال الرمز الآن. تحقّق من البريد أو تخطَّ التحقق واكمل.' })
      }
    } finally {
      setSending(false)
    }
  }

  const confirmCode = async () => {
    const typed = digits(code)
    if (typed.length < 4) {
      setVerifyMsg({ kind: 'err', text: 'اكتب الرمز الذي وصلك في البريد.' })
      return
    }
    setChecking(true)
    setVerifyMsg(null)
    try {
      const ok = await email.checkCode(addr.trim(), typed)
      if (ok) {
        const next = { ...(readIdentity() || {}), email: addr.trim(), verified: true }
        writeIdentity(next)
        setIdentity(next)
        setVerifyMsg({ kind: 'ok', text: 'تم التحقق من بريدك — ملفك محفوظ ويُستعاد في كل مرة تفتح التطبيق.' })
        setStep('home')
      } else {
        setVerifyMsg({ kind: 'err', text: 'الرمز غير صحيح أو انتهت صلاحيته. أعد المحاولة أو اطلب رمزًا جديدًا.' })
      }
    } catch {
      setVerifyMsg({ kind: 'err', text: 'تعذّر التحقق الآن. تحقّق من الاتصال وأعد المحاولة.' })
    } finally {
      setChecking(false)
    }
  }

  const skipVerify = () => {
    const next = { ...(readIdentity() || {}), verified: false }
    writeIdentity(next)
    setIdentity(next)
    setStep('home')
    setVerifyMsg(null)
  }

  const METHODS = [
    { id: 'google', icon: Chrome, t: 'المتابعة عبر Google', d: 'الأسرع — بلا كلمة مرور جديدة', tone: 'rgba(66,133,244,.12)' },
    { id: 'apple', icon: Apple, t: 'المتابعة عبر Apple', d: 'تسجيل دخول خاص يحمي بريدك', tone: 'rgba(30,30,30,.10)' },
    { id: 'email', icon: Mail, t: 'البريد الإلكتروني وكلمة المرور', d: 'إنشاء حساب أو دخول — واستعادة كلمة المرور متاحة', tone: 'var(--gold-soft)' },
  ]

  const hasLocalProfile = !!(identity && identity.name && identity.phone)

  return (
    <div className="space-y-4 md:space-y-5 max-w-2xl lg:max-w-4xl">
      <header className="fade-up">
        <h1 className="display text-3xl md:text-4xl ink">الحساب</h1>
        <p className="text-xs muted mt-1">كل طرق التسجيل في مكان واحد — وكلها تفتح التطبيق كاملًا</p>
      </header>

      {error && (
        <div className="fade-up card p-3.5 flex items-start gap-2.5" style={{ borderColor: 'rgba(192,86,47,.4)', background: 'rgba(192,86,47,.06)' }}>
          <AlertTriangle size={16} className="shrink-0 mt-0.5" style={{ color: '#c0562f' }} />
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] leading-relaxed" style={{ color: '#a8482a' }}>{error}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <button onClick={() => open()} disabled={busy} className="chip px-3 py-1.5 text-[11px] inline-flex items-center gap-1 disabled:opacity-60">
                {busy ? <Loader2 size={11} className="animate-spin" /> : <RotateCw size={11} />} إعادة المحاولة
              </button>
              <button onClick={() => { setStep('phone'); setError(null) }} className="chip px-3 py-1.5 text-[11px] inline-flex items-center gap-1">
                <Phone size={11} /> التسجيل بالاسم والهاتف
              </button>
              <button onClick={useGuest} className="chip px-3 py-1.5 text-[11px] inline-flex items-center gap-1">
                <WifiOff size={11} /> المتابعة كزائر
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ مسجّل الدخول ═══ */}
      {user ? (
        <section className="card p-5 fade-up relative overflow-hidden" style={{ animationDelay: '30ms' }}>
          <div className="absolute -left-12 -top-14 h-40 w-40 rounded-full" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.22), transparent 70%)' }} />
          <div className="relative flex items-center gap-3">
            <span className="h-14 w-14 shrink-0 rounded-2xl grid place-items-center text-2xl overflow-hidden" style={{ background: 'linear-gradient(135deg, var(--gold), var(--gold-deep))' }}>
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                profile?.avatar || '🌙'
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-extrabold ink truncate">{displayName || 'عضو أثر'}</p>
              <p className="text-[11px] muted truncate" dir="ltr">{user.email || identity?.email || ''}</p>
              <p className="text-[10px] mt-1 inline-flex items-center gap-1" style={{ color: 'var(--gold-deep)' }}>
                <UserCheck size={11} /> جلستك محفوظة وتُستعاد تلقائيًا على هذا الجهاز
              </p>
            </div>
          </div>
          <button onClick={() => open('إدارة الحساب')} disabled={busy} className="btn-gold w-full mt-4 py-2.5 text-[12.5px] inline-flex items-center justify-center gap-2 disabled:opacity-60">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />} إدارة حسابي (الخروج / الحذف)
          </button>
          <p className="text-[10px] muted mt-2 leading-relaxed">
            تسجيل الخروج وحذف الحساب داخل نافذة إدارة الحساب. حذف الحساب لا يمكن التراجع عنه.
          </p>
        </section>
      ) : (
        <>
          {/* ═══ ملف محلي سابق (تسجيل بالاسم والهاتف) ═══ */}
          {hasLocalProfile && step === 'home' && (
            <section className="card p-4 fade-up" style={{ animationDelay: '20ms' }}>
              <div className="flex items-center gap-3">
                <span className="h-11 w-11 shrink-0 rounded-2xl grid place-items-center" style={{ background: 'var(--gold-soft)' }}>
                  <Phone size={17} className="gold" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-extrabold ink truncate">{identity.name}</p>
                  <p className="text-[11px] muted tabular-nums" dir="ltr">{identity.full}</p>
                </div>
                <button onClick={() => setStep('phone')} className="chip px-2.5 py-1.5 text-[10.5px] inline-flex items-center gap-1">
                  <Pencil size={10} /> تعديل
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5">
                {identity.verified ? (
                  <span className="text-[10px] inline-flex items-center gap-1" style={{ color: '#3f7a52' }}>
                    <BadgeCheck size={12} /> بريدك محقَّق: {identity.email}
                  </span>
                ) : (
                  <button onClick={() => setStep('verify')} className="text-[10.5px] inline-flex items-center gap-1" style={{ color: 'var(--gold-deep)' }}>
                    <KeyRound size={11} /> أكمل التحقق برمز على بريدك ›
                  </button>
                )}
              </div>
              <p className="text-[10px] muted mt-2 leading-relaxed">
                هذا الملف محفوظ على هذا الجهاز. لتنتقل بياناتك وأنوارك معك إلى أي جهاز، اربط الملف بحساب من الأسفل.
              </p>
            </section>
          )}

          {/* ═══ شاشة الخيارات ═══ */}
          {step === 'home' && (
            <section className="card p-5 fade-up" style={{ animationDelay: '40ms' }}>
              <h2 className="text-[13px] font-extrabold ink mb-1">ادخل إلى أثر</h2>
              <p className="text-[11px] muted mb-3 leading-relaxed">اختر الطريقة التي تريحك — كل الأقسام مفتوحة بأي منها.</p>

              <div className="space-y-2">
                {METHODS.map(({ id, icon: Icon, t, d, tone }) => (
                  <button
                    key={id}
                    onClick={() => open(t)}
                    disabled={busy}
                    className="w-full card-flat p-3 flex items-center gap-3 text-right hover:border-[var(--gold)] transition disabled:opacity-60"
                  >
                    <span className="h-10 w-10 shrink-0 grid place-items-center rounded-xl" style={{ background: tone }}>
                      {busy ? <Loader2 size={16} className="animate-spin muted" /> : <Icon size={17} style={{ color: 'var(--ink)' }} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-bold ink">{t}</span>
                      <span className="block text-[10px] muted leading-relaxed">{d}</span>
                    </span>
                    <ChevronLeft size={15} className="muted shrink-0" />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 my-3">
                <span className="flex-1 h-px" style={{ background: 'var(--line)' }} />
                <span className="text-[10px] muted">أو</span>
                <span className="flex-1 h-px" style={{ background: 'var(--line)' }} />
              </div>

              <button onClick={() => { setStep('phone'); setFormErr(null) }} className="w-full card-flat p-3 flex items-center gap-3 text-right hover:border-[var(--gold)] transition">
                <span className="h-10 w-10 shrink-0 grid place-items-center rounded-xl" style={{ background: 'var(--gold-soft)' }}>
                  <Phone size={16} className="gold" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-bold ink">تسجيل بالاسم ورقم الهاتف</span>
                  <span className="block text-[10px] muted leading-relaxed">اسمك ورقمك فقط — مع اختيار مفتاح الدولة</span>
                </span>
                <ChevronLeft size={15} className="muted shrink-0" />
              </button>

              <button onClick={useGuest} className="w-full card-flat p-3 flex items-center gap-3 text-right mt-2">
                <span className="h-10 w-10 shrink-0 grid place-items-center rounded-xl" style={{ background: 'var(--surface-2)' }}>
                  <WifiOff size={16} className="muted" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-bold ink">دخول سريع كضيف</span>
                  <span className="block text-[10px] muted leading-relaxed">بلمسة واحدة — كل الأقسام تعمل وتفضيلاتك تبقى على هذا الجهاز</span>
                </span>
                <ChevronLeft size={15} className="muted shrink-0" />
              </button>

              <p className="text-[10px] muted mt-3 leading-relaxed inline-flex items-start gap-1.5">
                <Smartphone size={11} className="gold shrink-0 mt-0.5" />
                متابعة Google وApple تعمل في التطبيق المنشور (لا داخل معاينة المحرّر). إن تعذّرت: البريد، أو الاسم والهاتف، أو الزائر — كلها تعمل فورًا.
              </p>
            </section>
          )}

          {/* ═══ نموذج الاسم والهاتف ═══ */}
          {step === 'phone' && (
            <section className="card p-5 fade-up" style={{ animationDelay: '40ms' }}>
              <button onClick={() => { setStep('home'); setFormErr(null) }} className="text-[10.5px] muted inline-flex items-center gap-1 mb-3">
                <ArrowRight size={12} /> رجوع لطرق الدخول
              </button>
              <h2 className="text-[13px] font-extrabold ink mb-1">تسجيل بالاسم ورقم الهاتف</h2>
              <p className="text-[11px] muted mb-4 leading-relaxed">نحفظ اسمك ورقمك في ملفك، ونكمل بخيار تحقق اختياري على بريدك.</p>

              <label className="block mb-3">
                <span className="text-[11px] font-bold ink block mb-1.5">الاسم الكامل</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: محمد أحمد"
                  autoComplete="name"
                  className="w-full px-3 py-2.5 rounded-xl text-[12.5px] ink"
                  style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}
                />
              </label>

              <label className="block mb-3">
                <span className="text-[11px] font-bold ink block mb-1.5">رقم الهاتف</span>
                <div className="flex items-stretch gap-2" dir="ltr">
                  <select
                    value={dial}
                    onChange={(e) => setDial(e.target.value)}
                    aria-label="مفتاح الدولة"
                    className="px-2 rounded-xl text-[12px] ink tabular-nums shrink-0 max-w-[8.5rem]"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.iso} value={c.dial}>{c.name} {c.dial}</option>
                    ))}
                  </select>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, ''))}
                    placeholder="10 1234 5678"
                    inputMode="tel"
                    autoComplete="tel"
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl text-[12.5px] ink tabular-nums"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}
                  />
                </div>
                <span className="text-[10px] muted mt-1 block tabular-nums" dir="ltr">{dial}{digits(phone)}</span>
              </label>

              {formErr && (
                <p className="text-[10.5px] mb-2 inline-flex items-start gap-1.5" style={{ color: '#a8482a' }}>
                  <AlertTriangle size={12} className="shrink-0 mt-0.5" /> {formErr}
                </p>
              )}

              <button onClick={submitPhone} className="btn-gold w-full py-2.5 text-[12.5px] inline-flex items-center justify-center gap-2">
                <Check size={14} /> حفظ ملفي والمتابعة
              </button>
              <p className="text-[10px] muted mt-2 leading-relaxed">
                رقمك يُحفظ في ملفك الخاص ولا يظهر لأي عضو آخر. التطبيق لا يرسل رسائل SMS — التحقق يتم على بريدك.
              </p>
            </section>
          )}

          {/* ═══ خطوة رمز التحقق ═══ */}
          {step === 'verify' && (
            <section className="card p-5 fade-up" style={{ animationDelay: '40ms' }}>
              <button onClick={() => setStep('home')} className="text-[10.5px] muted inline-flex items-center gap-1 mb-3">
                <ArrowRight size={12} /> رجوع
              </button>
              <div className="flex items-center gap-2 mb-1">
                <KeyRound size={15} className="gold" />
                <h2 className="text-[13px] font-extrabold ink">رمز التحقق</h2>
              </div>
              <p className="text-[11px] muted mb-3 leading-relaxed">
                رمز اختياري يثبت أن البريد بريدك — يُرسل على بريدك الإلكتروني (لا رسائل SMS).
                تستطيع تخطّيه الآن وإكماله لاحقًا.
              </p>

              <label className="block mb-2">
                <span className="text-[11px] font-bold ink block mb-1.5">بريدك الإلكتروني</span>
                <div className="flex items-stretch gap-2">
                  <input
                    value={addr}
                    onChange={(e) => setAddr(e.target.value)}
                    placeholder="name@example.com"
                    inputMode="email"
                    autoComplete="email"
                    dir="ltr"
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl text-[12.5px] ink"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}
                  />
                  <button
                    onClick={sendCode}
                    disabled={sending || wait > 0}
                    className="chip px-3 text-[11px] inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
                  >
                    {sending ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                    {wait > 0 ? `${wait} ث` : codeSent ? 'إعادة' : 'أرسل الرمز'}
                  </button>
                </div>
              </label>

              {codeSent && (
                <label className="block mb-2 fade-up">
                  <span className="text-[11px] font-bold ink block mb-1.5">الرمز (٦ أرقام)</span>
                  <input
                    value={code}
                    onChange={(e) => setCode(digits(e.target.value).slice(0, 6))}
                    placeholder="••••••"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    dir="ltr"
                    className="w-full px-3 py-3 rounded-xl text-[18px] tracking-[.4em] text-center ink tabular-nums"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}
                  />
                </label>
              )}

              {verifyMsg && (
                <p className="text-[10.5px] mb-2 leading-relaxed inline-flex items-start gap-1.5" style={{ color: verifyMsg.kind === 'ok' ? '#3f7a52' : '#a8482a' }}>
                  {verifyMsg.kind === 'ok' ? <Check size={12} className="shrink-0 mt-0.5" /> : <AlertTriangle size={12} className="shrink-0 mt-0.5" />}
                  {verifyMsg.text}
                </p>
              )}

              <div className="flex flex-wrap gap-2 mt-1">
                <button
                  onClick={confirmCode}
                  disabled={checking || !codeSent}
                  className="btn-gold flex-1 py-2.5 text-[12px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {checking ? <Loader2 size={14} className="animate-spin" /> : <BadgeCheck size={14} />} تحقّق من الرمز
                </button>
                <button onClick={skipVerify} className="chip px-4 py-2.5 text-[11.5px] inline-flex items-center gap-1">
                  <Clock size={12} /> تخطّي الآن
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {guest && !user && (
        <section className="fade-up card-flat p-3.5 flex items-start gap-2.5" style={{ animationDelay: '50ms' }}>
          <WifiOff size={15} className="gold shrink-0 mt-0.5" />
          <p className="text-[10.5px] muted leading-relaxed">
            أنت تتابع كضيف. تفضيلاتك وعلاماتك وحجم خطك محفوظة على هذا الجهاز، ولو غيّرتَ الجهاز فلن تجدها — سجّل الدخول وقتما تشاء لتصحبك أينما ذهبت.
          </p>
        </section>
      )}

      {/* ═══ التفضيلات المحفوظة ═══ */}
      <section className="card p-4 fade-up" style={{ animationDelay: '70ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <Type size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">تفضيلاتك المحفوظة</h2>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between card-flat px-3 py-2">
            <span className="text-[11.5px] ink inline-flex items-center gap-1.5"><Type size={12} className="muted" /> حجم خط المصحف</span>
            <span className="text-[11px] gold-deep font-bold tabular-nums">{Math.round(zoom * 100)}%</span>
          </div>
          <div className="flex items-center justify-between card-flat px-3 py-2">
            <span className="text-[11.5px] ink inline-flex items-center gap-1.5"><Volume2 size={12} className="muted" /> القارئ المفضّل</span>
            <span className="text-[11px] gold-deep font-bold truncate max-w-[55%]">{reciterById(prefs.reciterId).name}</span>
          </div>
          <div className="flex items-center justify-between card-flat px-3 py-2">
            <span className="text-[11.5px] ink inline-flex items-center gap-1.5"><BookOpen size={12} className="muted" /> آخر موضع قراءة</span>
            <Link to="/mushaf" className="text-[11px] gold-deep font-bold">متابعة القراءة ›</Link>
          </div>
          <div className="flex items-center justify-between card-flat px-3 py-2">
            <span className="text-[11.5px] ink inline-flex items-center gap-1.5"><Phone size={12} className="muted" /> رقمي المسجّل</span>
            <span className="text-[11px] gold-deep font-bold tabular-nums" dir="ltr">{identity?.full || '—'}</span>
          </div>
        </div>
        <p className="text-[10px] muted mt-2 leading-relaxed">
          {user
            ? 'هذه التفضيلات تُزامن مع حسابك فتجدها على أي جهاز.'
            : 'هذه التفضيلات محفوظة على هذا الجهاز وتُستعاد عند كل فتح — وسجّل الدخول لتُزامن مع حسابك.'}
        </p>
      </section>

      <section className="card p-4 fade-up" style={{ animationDelay: '90ms' }}>
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={14} className="gold" />
          <h2 className="text-[12px] font-extrabold ink">ماذا يفتح لك الحساب</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PERKS.map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex items-start gap-2.5">
              <span className="h-7 w-7 shrink-0 grid place-items-center rounded-lg" style={{ background: 'var(--gold-soft)' }}>
                <Icon size={13} className="gold" />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold ink">{t}</p>
                <p className="text-[10px] muted leading-relaxed">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 fade-up" style={{ animationDelay: '110ms' }}>
        <Link to="/profile" className="card-flat p-3 flex items-center justify-between">
          <span className="text-[11.5px] ink">ملفي وصورتي الشخصية</span>
          <ChevronLeft size={13} className="muted" />
        </Link>
        <Link to="/community" className="card-flat p-3 flex items-center justify-between">
          <span className="text-[11.5px] ink">الأصدقاء وطلبات الصداقة</span>
          <ChevronLeft size={13} className="muted" />
        </Link>
      </div>

      <p className="text-[10px] muted text-center leading-relaxed">
        حساب واحد لكل تطبيقات المنصة — لا نطلب كلمة مرور داخل التطبيق، والنافذة الرسمية تتولى الحماية.
      </p>
    </div>
  )
}
