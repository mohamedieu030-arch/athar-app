import { useEffect, useRef, useState } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
  Home as HomeIcon, BookOpen, BookMarked, Wrench, Users, Sparkles, User, Moon, Sun,
  Baby, X, MoreHorizontal, ShoppingBag, Radio as RadioIcon, Sunrise, Bell,
  LibraryBig, CircleUserRound, Headphones, GraduationCap, Mic,
} from 'lucide-react'
import { ThemeProvider, useTheme } from './components/ThemeProvider'
import Home from './pages/Home'
import Quran from './pages/Quran'
import SurahReader from './pages/SurahReader'
import Hadith from './pages/Hadith'
import Tools from './pages/Tools'
import Tasbih from './pages/Tasbih'
import Adhkar from './pages/Adhkar'
import Qibla from './pages/Qibla'
import Community from './pages/Community'
import Kids from './pages/Kids'
import Assistant from './pages/Assistant'
import Profile from './pages/Profile'
import Store from './pages/Store'
import Splash from './components/Splash'
import Radio from './pages/Radio'
import Fajr from './pages/Fajr'
import Reminders from './pages/Reminders'
import Library from './pages/Library'
import Account from './pages/Account'
import Mushaf from './pages/Mushaf'
import Tilawat from './pages/Tilawat'
import Hifz from './pages/Hifz'
import Tasmee from './pages/Tasmee'
import PlayerBar from './components/PlayerBar'
import { usePlayer } from './hooks/usePlayer'
import Footer from './components/Footer'
import { useAutoReminders } from './hooks/useAutoReminders'

const NAV = [
  { to: '/', label: 'الرئيسية', short: 'الرئيسية', icon: HomeIcon },
  { to: '/quran', label: 'القرآن الكريم', short: 'القرآن', icon: BookOpen },
  { to: '/radio', label: 'إذاعة القرآن', short: 'الإذاعة', icon: RadioIcon },
  { to: '/store', label: 'المتجر', short: 'المتجر', icon: ShoppingBag },
  { to: '/fajr', label: 'رجال الفجر', short: 'الفجر', icon: Sunrise },
  { to: '/hadith', label: 'الحديث والسُّنن', short: 'الحديث', icon: BookMarked },
  { to: '/tools', label: 'عدّة المسلم', short: 'الأدوات', icon: Wrench },
  { to: '/reminders', label: 'تذكير الصلوات', short: 'التذكير', icon: Bell },
  { to: '/mushaf', label: 'المصحف للقراءة', short: 'المصحف', icon: BookOpen },
  { to: '/tilawat', label: 'تلاوات الشيوخ', short: 'التلاوات', icon: Headphones },
  { to: '/hifz', label: 'تحفيظ الصغار بالصوت', short: 'التحفيظ', icon: GraduationCap },
  { to: '/tasmee', label: 'التسميع التفاعلي', short: 'التسميع', icon: Mic },
  { to: '/library', label: 'الدروس والمراجع', short: 'المراجع', icon: LibraryBig },
  { to: '/account', label: 'الحساب وطرق التسجيل', short: 'الحساب', icon: CircleUserRound },
  { to: '/community', label: 'المجتمع', short: 'المجتمع', icon: Users },
  { to: '/kids', label: 'ركن الصغار', short: 'الصغار', icon: Baby },
  { to: '/assistant', label: 'المساعد الذكي', short: 'المساعد', icon: Sparkles },
  { to: '/profile', label: 'ملفي', short: 'ملفي', icon: User },
]

const TAB_PATHS = ['/', '/quran', '/radio', '/store']
const TABS = NAV.filter((n) => TAB_PATHS.includes(n.to))
const MORE = NAV.filter((n) => !TAB_PATHS.includes(n.to))

function ScrollReset({ scrollRef }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [pathname, scrollRef])
  return null
}

function Brand({ size = 'text-3xl' }) {
  return (
    <span className={`display ${size} gold-text leading-tight`} style={{ letterSpacing: '0.02em' }}>
      أثر
    </span>
  )
}

function NightToggle({ compact }) {
  const { night, setNight } = useTheme()
  return (
    <button
      onClick={() => setNight(!night)}
      aria-label="الوضع الليلي"
      className={`grid place-items-center rounded-full transition ${
        compact ? 'h-10 w-10' : 'h-11 w-11'
      } ${night ? 'bg-[var(--gold-soft)] text-[var(--gold)]' : 'text-[var(--muted)]'}`}
      style={{ border: '1px solid var(--line)' }}
    >
      {night ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

function MoreSheet({ open, onClose }) {
  const navigate = useNavigate()
  const { night, setNight } = useTheme()
  if (!open) return null
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md p-5 pop-in overflow-y-auto scroll-slim"
        style={{
          background: 'var(--surface)',
          borderRadius: '1.75rem 1.75rem 0 0',
          maxHeight: 'calc(var(--visual-height, 100dvh) - 1rem)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <span className="display text-xl ink">المزيد</span>
          <button onClick={onClose} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
            <X size={16} className="muted" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {MORE.map(({ to, label, icon: Icon }) => (
            <button
              key={to}
              onClick={() => { onClose(); navigate(to) }}
              className="card-tint p-4 flex items-center gap-3 text-right"
            >
              <span className="h-10 w-10 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}>
                <Icon size={18} className="gold" />
              </span>
              <span className="text-sm font-medium ink">{label}</span>
            </button>
          ))}
        </div>
        <button
          onClick={() => setNight(!night)}
          className="btn-ghost w-full mt-3 py-3 flex items-center justify-center gap-2 text-sm"
        >
          {night ? <Sun size={16} /> : <Moon size={16} />}
          {night ? 'الوضع النهاري' : 'الوضع الليلي الدافئ'}
        </button>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )
}

function Shell() {
  const scrollRef = useRef(null)
  const { pathname } = useLocation()
  const [more, setMore] = useState(false)
  const hideBar = pathname.startsWith('/quran/') || pathname === '/assistant' || pathname === '/mushaf'
  const current = usePlayer()

  return (
    <div className="h-full flex app-bg" dir="rtl">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col border-l pt-[env(safe-area-inset-top)]" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
        <div className="px-6 pt-7 pb-5">
          <Brand size="text-4xl" />
          <p className="text-[11px] muted mt-1 tracking-wide">مساحةٌ للقرآن والذكر</p>
        </div>
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto scroll-slim">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition ${
                  isActive ? 'font-bold' : 'muted hover:bg-[var(--surface-2)]'
                }`
              }
              style={({ isActive }) => (isActive ? { background: 'var(--gold-soft)', color: 'var(--gold-deep)' } : undefined)}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4" style={{ borderTop: '1px solid var(--line)' }}>
          <div className="flex items-center justify-between gap-2">
            <Footer compact />
            <NightToggle compact />
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="md:hidden shrink-0 pt-[env(safe-area-inset-top)]" style={{ background: 'var(--bg)', display: pathname === '/mushaf' ? 'none' : undefined }}>
          <div className="flex items-center justify-between px-4 h-14">
            <Brand size="text-2xl" />
            <div className="flex items-center gap-2">
              <NavLink to="/assistant" className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
                <Sparkles size={17} className="gold" />
              </NavLink>
              <NavLink to="/account" aria-label="الحساب" className="h-10 w-10 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}>
                <CircleUserRound size={17} className="gold" />
              </NavLink>
              <NightToggle compact />
            </div>
          </div>
        </header>

        <main ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto scroll-slim">
          <ScrollReset scrollRef={scrollRef} />
          <div className={`mx-auto w-full px-4 md:px-8 py-4 md:py-8 ${hideBar ? 'pb-6' : current.surah ? 'pb-44 md:pb-32' : 'pb-28 md:pb-10'} max-w-3xl md:max-w-4xl lg:max-w-5xl`}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/quran" element={<Quran />} />
              <Route path="/quran/:surah" element={<SurahReader />} />
              <Route path="/store" element={<Store />} />
              <Route path="/radio" element={<Radio />} />
              <Route path="/fajr" element={<Fajr />} />
              <Route path="/hadith" element={<Hadith />} />
              <Route path="/tools" element={<Tools />} />
              <Route path="/tools/tasbih" element={<Tasbih />} />
              <Route path="/tools/adhkar" element={<Adhkar />} />
              <Route path="/tools/qibla" element={<Qibla />} />
              <Route path="/reminders" element={<Reminders />} />
              <Route path="/library" element={<Library />} />
              <Route path="/account" element={<Account />} />
              <Route path="/mushaf" element={<Mushaf />} />
              <Route path="/tilawat" element={<Tilawat />} />
              <Route path="/hifz" element={<Hifz />} />
              <Route path="/tasmee" element={<Tasmee />} />
              <Route path="/community" element={<Community />} />
              <Route path="/kids" element={<Kids />} />
              <Route path="/assistant" element={<Assistant />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="*" element={<Home />} />
            </Routes>
            <div className="md:hidden">
              <Footer />
            </div>
          </div>
        </main>

        {/* Mobile bottom bar */}
        {!hideBar && (
          <nav
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom,0px)]"
            style={{ background: 'var(--surface)', borderTop: '1px solid var(--line)', boxShadow: '0 -12px 30px -22px rgba(0,0,0,.5)' }}
          >
            <div className="flex items-stretch justify-around px-1 h-[62px]">
              {TABS.map(({ to, short, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className="flex-1 flex flex-col items-center justify-center gap-1 text-[10px]"
                >
                  {({ isActive }) => (
                    <>
                      <span className={`h-8 w-12 grid place-items-center rounded-full transition ${isActive ? '' : 'opacity-60'}`} style={isActive ? { background: 'var(--gold-soft)' } : undefined}>
                        <Icon size={19} style={{ color: isActive ? 'var(--gold)' : 'var(--ink)' }} />
                      </span>
                      <span style={{ color: isActive ? 'var(--gold-deep)' : 'var(--muted)', fontWeight: isActive ? 700 : 400 }}>{short}</span>
                    </>
                  )}
                </NavLink>
              ))}
              <button onClick={() => setMore(true)} className="flex-1 flex flex-col items-center justify-center gap-1 text-[10px]">
                <span className="h-8 w-12 grid place-items-center rounded-full opacity-60">
                  <MoreHorizontal size={19} style={{ color: 'var(--ink)' }} />
                </span>
                <span className="muted">المزيد</span>
              </button>
            </div>
          </nav>
        )}

        <PlayerBar />
        <MoreSheet open={more} onClose={() => setMore(false)} />
      </div>
    </div>
  )
}

export default function App() {
  const [splash, setSplash] = useState(true)
  useAutoReminders()

  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
    const t = setTimeout(() => setSplash(false), 2600)
    return () => clearTimeout(t)
  }, [])

  return (
    <ThemeProvider>
      <HashRouter>
        <Shell />
        {splash && <Splash />}
      </HashRouter>
    </ThemeProvider>
  )
}
