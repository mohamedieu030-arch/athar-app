import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Flame, Sparkles, Bookmark, BookMarked, Moon, Sun, LogIn, Check, ChevronLeft,
  Camera, Loader2, ShoppingBag, Trash2, Users,
} from 'lucide-react'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { storage } from '../lib/storage'
import { useProfile } from '../hooks/useProfile'
import { useTheme } from '../components/ThemeProvider'
import { CoinPill } from '../components/Coin'
import { MUSHAF_THEMES, TASBIH_SKINS } from '../data/store'

const AVAS = ['🌙', '⭐', '🕌', '📖', '🌿', '🌅', '🤍', '✨', '🕋', '📿']

export default function Profile() {
  const { profile, save } = useProfile()
  const { night, setNight } = useTheme()
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)
  const [stats, setStats] = useState({ marks: 0, hadiths: 0 })
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState('')
  const fileRef = useRef(null)

  useEffect(() => auth.onAuthChange(setUser), [])

  useEffect(() => {
    if (profile?.name != null) setName(profile.name)
  }, [profile?.name])

  useEffect(() => {
    Promise.all([db.count('bookmarks').catch(() => 0), db.count('hadith_saves').catch(() => 0)]).then(([marks, hadiths]) =>
      setStats({ marks, hadiths })
    )
  }, [])

  const commitName = async () => {
    await save({ name: name.trim() })
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  const uploadAvatar = async (file) => {
    if (!file) return
    setErr('')
    setUploading(true)
    try {
      const { url } = await storage.upload(file, file.name || 'avatar.jpg')
      await save({ avatarUrl: url })
    } catch (e) {
      setErr(e?.code === 'PAYLOAD_TOO_LARGE' ? 'الصورة أكبر من المسموح (25 ميجابايت).' : 'تعذّر رفع الصورة. جرّب صورة أصغر.')
    } finally {
      setUploading(false)
    }
  }

  const owned = Array.isArray(profile?.owned) ? profile.owned : []
  const ownedMushaf = MUSHAF_THEMES.filter((t) => t.price === 0 || owned.includes(t.id))
  const ownedTasbih = TASBIH_SKINS.filter((s) => s.price === 0 || owned.includes(s.id))

  return (
    <div className="space-y-4">
      <section className="card p-5 fade-up relative overflow-hidden">
        <div className="absolute -right-10 -top-14 h-40 w-40 rounded-full" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.25), transparent 70%)' }} />
        <div className="relative flex items-center gap-4">
          <button
            onClick={() => fileRef.current?.click()}
            className="relative h-16 w-16 shrink-0 rounded-3xl overflow-hidden grid place-items-center text-3xl"
            style={{ background: 'linear-gradient(135deg, var(--gold), var(--gold-deep))' }}
            aria-label="تغيير الصورة"
          >
            {profile?.avatarUrl ? (
              <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              profile?.avatar || '🌙'
            )}
            <span className="absolute bottom-0 left-0 right-0 h-5 grid place-items-center" style={{ background: 'rgba(0,0,0,.42)' }}>
              {uploading ? <Loader2 size={11} color="#fff" className="animate-spin" /> : <Camera size={11} color="#fff" />}
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadAvatar(e.target.files?.[0])} />

          <div className="min-w-0 flex-1">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={commitName}
              placeholder="اسمك الكريم"
              className="w-full bg-transparent outline-none text-lg font-extrabold ink placeholder:text-[var(--muted)]"
            />
            <p className="text-[11px] muted mt-0.5 truncate">{user?.email || 'زائر — سجّل الدخول لمزامنة أثرك'}</p>
            <div className="mt-1.5"><Link to="/store"><CoinPill value={profile?.coins || 0} /></Link></div>
          </div>
          {saved && <Check size={16} className="gold" />}
        </div>

        {err && <p className="relative text-[10px] mt-2" style={{ color: '#c0392b' }}>{err}</p>}

        <div className="relative flex items-center justify-between mt-3">
          <span className="text-[10px] muted">أو اختر رمزًا</span>
          {profile?.avatarUrl && (
            <button onClick={() => save({ avatarUrl: '' })} className="text-[10px] inline-flex items-center gap-1" style={{ color: '#c0392b' }}>
              <Trash2 size={10} /> إزالة الصورة
            </button>
          )}
        </div>
        <div className="relative flex gap-2 mt-1.5 overflow-x-auto scroll-slim pb-1">
          {AVAS.map((a) => (
            <button
              key={a}
              onClick={() => save({ avatar: a, avatarUrl: '' })}
              className="h-10 w-10 shrink-0 rounded-full grid place-items-center text-lg transition"
              style={{
                background: profile?.avatar === a && !profile?.avatarUrl ? 'var(--gold-soft)' : 'var(--surface-2)',
                border: `1px solid ${profile?.avatar === a && !profile?.avatarUrl ? 'var(--gold)' : 'var(--line)'}`,
              }}
            >
              {a}
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2 fade-up">
        {[
          { label: 'سلسلة الأيام', value: profile?.streak || 1, icon: Flame },
          { label: 'مجموع التسبيح', value: profile?.totalTasbih || 0, icon: Sparkles },
          { label: 'علامات القرآن', value: stats.marks, icon: Bookmark },
          { label: 'أنوار', value: profile?.coins || 0, icon: ShoppingBag },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card-flat p-3 text-center">
            <Icon size={15} className="gold mx-auto mb-1" />
            <p className="text-base font-extrabold ink tabular-nums">{value}</p>
            <p className="text-[9px] muted leading-tight">{label}</p>
          </div>
        ))}
      </section>

      <section className="card p-4 fade-up">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[12px] font-extrabold ink">مقتنياتي</h2>
          <Link to="/store" className="text-[11px] gold-deep inline-flex items-center gap-1"><ShoppingBag size={11} /> المتجر</Link>
        </div>
        <p className="text-[10px] muted mb-2">أشكال المصحف: {ownedMushaf.length} • أشكال السبحة: {ownedTasbih.length}</p>
        <div className="flex gap-2 overflow-x-auto scroll-slim pb-1">
          {ownedMushaf.map((t) => (
            <span key={t.id} className={`shrink-0 w-11 h-14 rounded-md read-${t.id} grid place-items-center`} style={{ borderWidth: 1 }} title={t.name}>
              <span className="text-[8px] font-bold">﷽</span>
            </span>
          ))}
          {ownedTasbih.map((s) => (
            <span
              key={s.id}
              className="shrink-0 h-11 w-11 rounded-full grid place-items-center mt-1.5"
              title={s.name}
              style={{ background: s.type === 'electronic' ? `linear-gradient(145deg, ${s.body[0]}, ${s.body[1]})` : `radial-gradient(circle at 32% 28%, ${s.a}, ${s.b})` }}
            />
          ))}
        </div>
      </section>

      <section className="card p-4 space-y-1 fade-up">
        <div className="flex items-center justify-between py-2.5 px-1">
          <span className="text-[12px] ink inline-flex items-center gap-2">{night ? <Sun size={15} className="gold" /> : <Moon size={15} className="gold" />} الوضع الليلي الدافئ</span>
          <button
            onClick={() => setNight(!night)}
            className="h-7 w-12 rounded-full relative transition"
            style={{ background: night ? 'var(--gold)' : 'var(--surface-2)', border: '1px solid var(--line)' }}
          >
            <span className="absolute top-0.5 h-5 w-5 rounded-full transition-all" style={{ background: 'var(--surface)', right: night ? 4 : 26, boxShadow: '0 1px 4px rgba(0,0,0,.25)' }} />
          </button>
        </div>
        <div className="h-px" style={{ background: 'var(--line)' }} />
        <Link to="/store" className="flex items-center justify-between py-2.5 px-1">
          <span className="text-[12px] ink inline-flex items-center gap-2"><ShoppingBag size={15} className="gold" /> متجر أشكال المصحف والسبحة</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
        <div className="h-px" style={{ background: 'var(--line)' }} />
        <Link to="/community" className="flex items-center justify-between py-2.5 px-1">
          <span className="text-[12px] ink inline-flex items-center gap-2"><Users size={15} className="gold" /> أصدقائي والمدونة</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
        <div className="h-px" style={{ background: 'var(--line)' }} />
        <Link to="/quran" className="flex items-center justify-between py-2.5 px-1">
          <span className="text-[12px] ink inline-flex items-center gap-2"><BookMarked size={15} className="gold" /> المصحف والورد اليومي</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
        <div className="h-px" style={{ background: 'var(--line)' }} />
        <Link to="/hadith" className="flex items-center justify-between py-2.5 px-1">
          <span className="text-[12px] ink inline-flex items-center gap-2"><Bookmark size={15} className="gold" /> الأحاديث المحفوظة ({stats.hadiths})</span>
          <ChevronLeft size={14} className="muted" />
        </Link>
      </section>

      <button onClick={() => auth.signIn()} className="btn-gold w-full py-3 text-[13px] inline-flex items-center justify-center gap-2 fade-up">
        <LogIn size={15} /> {user ? 'إدارة حسابي' : 'تسجيل الدخول / إنشاء حساب'}
      </button>
      <p className="text-[10px] muted text-center leading-relaxed">
        الحساب يحفظ وردك وعلاماتك ومقتنياتك وأصدقاءك بين أجهزتك — وصورتك الشخصية تظهر لمن تشاركه.
      </p>

      <footer className="text-center pt-3 pb-2">
        <p className="text-[11px] muted">
          تمت بواسطه{' '}
          <a href="https://wa.me/201064477513" target="_blank" rel="noreferrer" className="glow-name font-extrabold">mohamed barka</a>
        </p>
      </footer>
    </div>
  )
}
