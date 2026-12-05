import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
  BookOpen, Sparkles, Check, Lock, Flame, Target, X, ChevronLeft, Search,
  Gem, Cpu, ShoppingBag, Crown, ArrowUpDown,
} from 'lucide-react'
import { CoinBook } from '../components/Coin'
import { STORE_ITEMS, STORE_CATS, MISSIONS, CURRENCY } from '../data/store'
import { useProfile, buyItem, ownsItem } from '../hooks/useProfile'

const todayKey = () => new Date().toISOString().slice(0, 10)

function Toast({ msg }) {
  if (!msg) return null
  return createPortal(
    <div className="fixed left-0 right-0 bottom-24 z-[60] flex justify-center px-4 pointer-events-none">
      <div className="pop-in rounded-2xl px-4 py-2.5 flex items-center gap-2 max-w-sm" style={{ background: 'var(--surface)', border: '1px solid var(--gold)', boxShadow: '0 16px 36px -18px rgba(0,0,0,.5)' }}>
        <Sparkles size={14} className="gold shrink-0" />
        <p className="text-[11px] ink leading-relaxed">{msg}</p>
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )
}

function Swatch({ colors }) {
  return (
    <span className="flex gap-1">
      {colors.map((c, i) => (
        <span key={i} className="h-3 w-3 rounded-full" style={{ background: c, border: '1px solid rgba(0,0,0,.12)' }} />
      ))}
    </span>
  )
}

// معاينة مصغّرة للعنصر
function Preview({ item }) {
  if (item.kind === 'mushaf') {
    return (
      <span className={`relative h-[62px] w-[46px] shrink-0 rounded-lg read-${item.id} grid place-items-center`} style={{ borderWidth: 1 }}>
        <span className="text-[9px] font-bold leading-none">﷽</span>
        <span className="absolute inset-x-1 bottom-1.5 h-[1px]" style={{ background: 'currentColor', opacity: 0.35 }} />
      </span>
    )
  }
  const isEl = item.type === 'electronic'
  return (
    <span
      className="relative h-[52px] w-[52px] shrink-0 rounded-full grid place-items-center"
      style={{
        background: isEl ? `linear-gradient(145deg, ${item.body[0]}, ${item.body[1]})` : `radial-gradient(circle at 32% 28%, ${item.a}, ${item.b})`,
        boxShadow: `0 8px 16px -10px ${item.b || item.accent}`,
        border: '1px solid rgba(0,0,0,.13)',
      }}
    >
      {isEl ? (
        <span className="text-[10px] font-extrabold" style={{ color: item.accent }}>33</span>
      ) : (
        <span className="h-2 w-2 rounded-full bg-white/70" />
      )}
    </span>
  )
}

export default function Store() {
  const { profile, save } = useProfile()
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('default')
  const [onlyOwned, setOnlyOwned] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')
  const [showMissions, setShowMissions] = useState(false)

  const coins = profile?.coins || 0
  const missions = profile?.missions?.date === todayKey() ? profile.missions.done || {} : {}
  const doneCount = MISSIONS.filter((m) => missions[m.id]).length
  const earnedToday = MISSIONS.filter((m) => missions[m.id]).reduce((a, m) => a + m.reward, 0)
  const ownedCount = STORE_ITEMS.filter((i) => i.price === 0 || ownsItem(profile, i.id)).length

  const equipped = (item) => (item.kind === 'mushaf' ? (profile?.mushafTheme || 'madinah') === item.id : (profile?.tasbihSkin || 'classic-gold') === item.id)

  const flash = (text) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 2600)
  }

  const handleBuy = async (item) => {
    if (busy) return
    setBusy(item.id)
    const r = await buyItem(item)
    setBusy('')
    if (r.ok) {
      await save(item.kind === 'mushaf' ? { mushafTheme: item.id } : { tasbihSkin: item.id })
      flash(`تم شراء «${item.name}» وتفعيله — ${item.price} نور`)
    } else if (r.reason === 'coins') {
      flash(`تحتاج ${item.price - coins} نورًا إضافيًا. أكمل مهام اليوم لتكسبها.`)
    } else {
      flash('تعذّر إتمام الشراء الآن. أعد المحاولة.')
    }
  }

  const handleEquip = async (item) => {
    await save(item.kind === 'mushaf' ? { mushafTheme: item.id } : { tasbihSkin: item.id })
    flash(`تم تفعيل «${item.name}»`)
  }

  const list = useMemo(() => {
    let items = STORE_ITEMS.filter((i) => (cat === 'all' ? true : i.cat === cat))
    const needle = q.trim()
    if (needle) items = items.filter((i) => i.name.includes(needle) || (i.desc || '').includes(needle))
    if (onlyOwned) items = items.filter((i) => i.price === 0 || ownsItem(profile, i.id))
    if (sort === 'price-asc') items = [...items].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') items = [...items].sort((a, b) => b.price - a.price)
    if (sort === 'owned') items = [...items].sort((a, b) => Number(ownsItem(profile, b.id)) - Number(ownsItem(profile, a.id)))
    return items
  }, [cat, q, sort, onlyOwned, profile])

  return (
    <div className="space-y-4 md:space-y-5">
      <header className="fade-up flex items-start justify-between gap-3">
        <div>
          <h1 className="display text-3xl md:text-4xl ink">متجر أثر</h1>
          <p className="text-xs muted mt-1">أشكالٌ للمصحف والسبحة بعملة {CURRENCY.name}</p>
        </div>
        <Link to="/tools/tasbih" className="chip px-3 py-2 text-[11px] inline-flex items-center gap-1">
          <Sparkles size={12} className="gold" /> السبح
        </Link>
      </header>

      {/* المحفظة */}
      <section
        className="fade-up relative overflow-hidden rounded-[1.6rem] p-5 md:p-6"
        style={{ background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-2) 100%)', border: '1px solid var(--line)' }}
      >
        <div className="absolute -left-14 -top-16 h-44 w-44 rounded-full floaty" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.30), transparent 70%)' }} />
        <div className="relative flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[11px] muted">رصيدك من {CURRENCY.name}</p>
            <div className="flex items-center gap-2 mt-1">
              <CoinBook size={34} />
              <span className="display text-4xl gold-text tabular-nums">{coins}</span>
              <span className="text-[11px] muted self-end mb-1">نور</span>
            </div>
            <p className="text-[10px] muted mt-1.5">كسبتَ اليوم {earnedToday} نورًا • تملك {ownedCount} من {STORE_ITEMS.length} شكلًا</p>
          </div>
          <button
            onClick={() => setShowMissions((v) => !v)}
            className="rounded-2xl px-4 py-3 text-center transition"
            style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}
          >
            <span className="block text-lg font-extrabold ink tabular-nums">{doneCount}/{MISSIONS.length}</span>
            <span className="block text-[9px] muted">مهام اليوم</span>
          </button>
        </div>
      </section>

      {/* المهام اليومية */}
      <section className="fade-up card p-4 md:p-5" style={{ animationDelay: '60ms' }}>
        <button onClick={() => setShowMissions((v) => !v)} className="w-full flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Target size={15} className="gold" />
            <span className="text-sm font-bold ink">مهام اليوم — اكسب الأنوار</span>
          </span>
          <span className="text-[10px] muted inline-flex items-center gap-1">
            {doneCount}/{MISSIONS.length} {showMissions ? '▲' : '▼'}
          </span>
        </button>
        {(showMissions || doneCount < MISSIONS.length) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3">
            {MISSIONS.map((m) => {
              const done = !!missions[m.id]
              return (
                <Link
                  key={m.id}
                  to={m.to}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl transition press"
                  style={{ background: done ? 'var(--gold-soft)' : 'var(--surface-2)', border: `1px solid ${done ? 'var(--gold)' : 'var(--line)'}` }}
                >
                  <span className="h-8 w-8 shrink-0 grid place-items-center rounded-full" style={{ background: done ? 'var(--gold)' : 'var(--surface)' }}>
                    {done ? <Check size={14} color="#1e1408" /> : <CoinBook size={14} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold ink truncate">{m.label}</span>
                    <span className="block text-[9px] muted truncate">{m.desc}</span>
                  </span>
                  <span className="text-[10px] font-extrabold shrink-0" style={{ color: done ? 'var(--gold-deep)' : 'var(--muted)' }}>+{m.reward}</span>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* أدوات التصفّح */}
      <section className="fade-up space-y-2" style={{ animationDelay: '90ms' }}>
        <div className="flex gap-2 overflow-x-auto scroll-slim pb-1">
          {STORE_CATS.map((c) => {
            const count = c.id === 'all' ? STORE_ITEMS.length : STORE_ITEMS.filter((i) => i.cat === c.id).length
            return (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                className={`shrink-0 chip px-3 py-2 text-[11px] inline-flex items-center gap-1.5 ${cat === c.id ? 'chip-on' : ''}`}
              >
                {c.id === 'mushaf' ? <BookOpen size={12} /> : c.id === 'classic' ? <Gem size={12} /> : c.id === 'electronic' ? <Cpu size={12} /> : <ShoppingBag size={12} />}
                {c.label}
                <span className="opacity-60">{count}</span>
              </button>
            )
          })}
        </div>

        <div className="flex gap-2">
          <div className="flex-1 card-flat flex items-center gap-2 px-3 py-2">
            <Search size={14} className="muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث عن شكل…"
              className="flex-1 bg-transparent outline-none text-[12px] ink placeholder:text-[var(--muted)]"
            />
          </div>
          <button
            onClick={() => setSort(sort === 'default' ? 'price-asc' : sort === 'price-asc' ? 'price-desc' : sort === 'price-desc' ? 'owned' : 'default')}
            className="chip px-3 py-2 text-[11px] inline-flex items-center gap-1"
          >
            <ArrowUpDown size={12} />
            {sort === 'default' ? 'ترتيب' : sort === 'price-asc' ? 'الأرخص' : sort === 'price-desc' ? 'الأغلى' : 'المملوك'}
          </button>
          <button
            onClick={() => setOnlyOwned((v) => !v)}
            className={`chip px-3 py-2 text-[11px] inline-flex items-center gap-1 ${onlyOwned ? 'chip-on' : ''}`}
          >
            <Check size={12} /> أملكها
          </button>
        </div>
      </section>

      {/* العناصر */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {list.map((item, i) => {
          const owned = item.price === 0 || ownsItem(profile, item.id)
          const active = equipped(item)
          return (
            <article
              key={item.id}
              className="card p-4 fade-up flex flex-col gap-3"
              style={{ animationDelay: `${Math.min(i * 30, 220)}ms`, ...(active ? { borderColor: 'var(--gold)', boxShadow: '0 0 0 1px var(--gold), var(--shadow)' } : {}) }}
            >
              <div className="flex items-start gap-3">
                <Preview item={item} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-[13px] font-extrabold ink truncate">{item.name}</p>
                    {item.tag && (
                      <span className="text-[8px] px-1.5 py-0.5 rounded-full font-extrabold inline-flex items-center gap-0.5" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}>
                        {item.tag === 'حصري' && <Crown size={8} />} {item.tag}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] muted leading-relaxed line-clamp-2">{item.desc}</p>
                  <div className="mt-1.5">
                    {item.kind === 'mushaf' ? (
                      <Swatch colors={item.swatch} />
                    ) : (
                      <span className="text-[9px] muted inline-flex items-center gap-1">
                        {item.type === 'electronic' ? <><Cpu size={9} /> سبحة إلكترونية</> : <><Gem size={9} /> سبحة واقعية</>}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 mt-auto pt-1" style={{ borderTop: '1px solid var(--line)' }}>
                <span className="inline-flex items-center gap-1.5">
                  {item.price === 0 ? (
                    <span className="text-[11px] font-bold gold-deep">مجاني</span>
                  ) : (
                    <>
                      <CoinBook size={14} />
                      <span className="text-[12px] font-extrabold ink tabular-nums">{item.price}</span>
                    </>
                  )}
                </span>

                {active ? (
                  <span className="chip-on chip px-3 py-1.5 text-[11px] inline-flex items-center gap-1">
                    <Check size={12} /> مُفعّل
                  </span>
                ) : owned ? (
                  <button onClick={() => handleEquip(item)} className="btn-ghost px-3 py-1.5 text-[11px]">تفعيل</button>
                ) : (
                  <button
                    onClick={() => handleBuy(item)}
                    disabled={busy === item.id}
                    className="btn-gold px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {busy === item.id ? '…' : <><Lock size={11} /> شراء</>}
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </section>

      {list.length === 0 && (
        <div className="card p-8 text-center">
          <ShoppingBag size={22} className="gold mx-auto mb-2" />
          <p className="text-[12px] muted">لا يوجد شكلٌ بهذا الوصف. جرّب كلمةً أخرى أو أزل التصفية.</p>
        </div>
      )}

      <section className="card-tint p-4 fade-up">
        <p className="text-[11px] muted leading-relaxed inline-flex items-start gap-2">
          <Flame size={14} className="gold shrink-0 mt-0.5" />
          كل ما تقرؤه وتسبّح به يمنحك أنوارًا: الورد اليومي، دورة التسبيح، أذكار الصباح والمساء، الاستماع للإذاعة، ومسابقة رجال الفجر. المشتريات تُحفظ في حسابك وتبقى معك على كل أجهزتك.
        </p>
      </section>

      <Link to="/quran" className="btn-ghost w-full py-3 text-[12px] flex items-center justify-center gap-1.5">
        <BookOpen size={14} className="gold" /> اذهب إلى المصحف <ChevronLeft size={13} className="muted" />
      </Link>

      <Toast msg={msg} />
    </div>
  )
}
