import { Link, useLocation } from 'react-router-dom'
import { Play, Pause, SkipBack, SkipForward, X, Repeat, Repeat1, Headphones, Loader2 } from 'lucide-react'
import { usePlayer, player } from '../hooks/usePlayer'
import { ayahCountOf } from '../data/reciters'

const fmt = (s) => {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

const LOOP_NEXT = { off: 'surah', surah: 'ayah', ayah: 'off' }
const LOOP_LABEL = { off: 'بدون تكرار', surah: 'تكرار السورة', ayah: 'تكرار الآية' }

// الشريط المصغّر: يبقى ظاهرًا في كل الصفحات ويستمر الصوت في الخلفية
export default function PlayerBar() {
  const p = usePlayer()
  const { pathname } = useLocation()
  if (!p.surah) return null
  const noBar = pathname.startsWith('/quran/') || pathname === '/assistant' || pathname === '/mushaf'

  const total = ayahCountOf(p.surah) || 1
  const seekable = p.mode === 'file' && p.duration > 0
  const pct = seekable ? Math.min(100, (p.time / p.duration) * 100) : ((p.ayah - 1) / total) * 100

  return (
    <div
      className={`fixed inset-x-0 ${noBar ? 'bottom-[calc(env(safe-area-inset-bottom,0px)+8px)]' : 'bottom-[calc(62px+env(safe-area-inset-bottom,0px))]'} z-[45] px-3 pointer-events-none md:inset-x-auto md:right-6 md:bottom-6 md:w-[390px] md:px-0`}
    >
      <div
        className="pointer-events-auto rounded-2xl overflow-hidden pop-in"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold)', boxShadow: '0 22px 46px -26px rgba(0,0,0,.7)' }}
      >
        {/* شريط التقدّم */}
        <div className="h-[3px] w-full" style={{ background: 'var(--surface-2)' }}>
          <div className="h-full transition-[width] duration-200" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,var(--gold),var(--gold-deep))' }} />
        </div>

        <div className="p-2.5 flex items-center gap-2.5">
          <Link
            to="/tilawat"
            className="h-10 w-10 shrink-0 grid place-items-center rounded-xl"
            style={{ background: 'linear-gradient(135deg, var(--gold), var(--gold-deep))' }}
            aria-label="صفحة التلاوات"
          >
            <Headphones size={17} color="#1e1408" />
          </Link>

          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] font-extrabold ink truncate">سورة {p.surahName}</p>
            <p className="text-[10px] muted truncate">
              {p.reciterName}
              {p.mode === 'ayah' ? ` • الآية ${p.ayah}` : ''}
              {seekable ? ` • ${fmt(p.time)} / ${fmt(p.duration)}` : ''}
            </p>
          </div>

          <button onClick={() => player.prev()} className="h-8 w-8 shrink-0 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }} aria-label="السابق">
            <SkipBack size={13} className="muted" />
          </button>
          <button
            onClick={() => player.toggle()}
            className="h-9 w-9 shrink-0 grid place-items-center rounded-full btn-gold"
            aria-label={p.playing ? 'إيقاف' : 'تشغيل'}
          >
            {p.loading ? <Loader2 size={14} className="animate-spin" /> : p.playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button onClick={() => player.next()} className="h-8 w-8 shrink-0 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }} aria-label="التالي">
            <SkipForward size={13} className="gold" />
          </button>

          <button
            onClick={() => player.setLoop(LOOP_NEXT[p.loop] || 'surah')}
            className="h-8 w-8 shrink-0 grid place-items-center rounded-full"
            style={{ border: '1px solid var(--line)' }}
            title={LOOP_LABEL[p.loop]}
            aria-label={LOOP_LABEL[p.loop]}
          >
            {p.loop === 'ayah' ? <Repeat1 size={13} className="gold" /> : <Repeat size={13} className={p.loop === 'surah' ? 'gold' : 'muted'} />}
          </button>
          <button onClick={() => player.stop()} className="h-8 w-8 shrink-0 grid place-items-center rounded-full" aria-label="إغلاق المشغل">
            <X size={14} className="muted" />
          </button>
        </div>

        {p.error && <p className="px-3 pb-2 text-[10px] leading-relaxed" style={{ color: '#c0562f' }}>{p.error}</p>}
      </div>
    </div>
  )
}
