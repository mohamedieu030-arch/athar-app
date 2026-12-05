import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  Heart, MessageCircle, Send, Plus, Trophy, Crown, LogIn, X, Flame, Sparkles,
  Users, UserPlus, UserMinus, Image as ImageIcon, Video, Globe, Lock, Loader2,
  Search, ChevronLeft, Check, UserCheck, Inbox, UserRoundCheck,
} from 'lucide-react'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { social } from '../lib/social'
import { messaging } from '../lib/messaging'
import { storage } from '../lib/storage'
import { useLiveShared } from '../lib/useLive'
import { useProfile } from '../hooks/useProfile'

const POSTS_OPTS = { order: '-createdAt', limit: 60 }
const ROOM_OPTS = { order: 'createdAt', limit: 120 }
const SCORES_OPTS = { order: '-tasbih', limit: 20 }

// أقصى مدة لمقطع الفيديو المنشور في المدونة
const MAX_VIDEO_SEC = 50

function videoDuration(file) {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file)
      const v = document.createElement('video')
      let done = false
      const finish = (d) => {
        if (done) return
        done = true
        URL.revokeObjectURL(url)
        resolve(d)
      }
      v.preload = 'metadata'
      v.onloadedmetadata = () => finish(Number.isFinite(v.duration) ? v.duration : 0)
      v.onerror = () => finish(0)
      v.src = url
      setTimeout(() => finish(0), 7000)
    } catch {
      resolve(0)
    }
  })
}

function Avatar({ name, emoji, url, size = 36 }) {
  const s = { width: size, height: size }
  if (url) {
    return <img src={url} alt={name || ''} className="rounded-full object-cover shrink-0" style={s} />
  }
  return (
    <span className="grid place-items-center rounded-full shrink-0 text-base" style={{ ...s, background: 'var(--gold-soft)' }}>
      {emoji || '🌙'}
    </span>
  )
}

// ── محادثة خاصة مع صديق ──
function ChatSheet({ friend, onClose }) {
  const [channel, setChannel] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const ch = await messaging.createDM(friend.id)
        if (!alive) return
        setChannel(ch)
        const history = await messaging.getMessages(ch.id, { limit: 60 })
        if (!alive) return
        setMsgs(history || [])
      } catch {
        if (alive) setErr('تعذّر فتح المحادثة الآن.')
      }
    })()
    return () => {
      alive = false
    }
  }, [friend.id])

  useEffect(() => {
    if (!channel) return
    const sub = messaging.onMessage(channel.id, (msg) => {
      setMsgs((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
    })
    return () => sub.unsubscribe()
  }, [channel])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs.length])

  const send = async () => {
    const body = text.trim()
    if (!body || !channel || busy) return
    setBusy(true)
    setText('')
    try {
      await messaging.send(channel.id, { text: body })
    } catch {
      setErr('تعذّر إرسال الرسالة.')
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-end md:items-center justify-center bg-black/50" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={onClose}>
      <div
        className="w-full max-w-md pop-in flex flex-col"
        style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 p-4 shrink-0" style={{ borderBottom: '1px solid var(--line)' }}>
          <Avatar name={friend.displayName} emoji="🌙" url={friend.avatarUrl} size={34} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-extrabold ink truncate">{friend.displayName || 'صديق'}</p>
            <p className="text-[9px] muted inline-flex items-center gap-1"><Lock size={9} /> محادثة خاصة بينكما</p>
          </div>
          <button onClick={onClose} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}><X size={15} className="muted" /></button>
        </div>

        <div className="flex-1 overflow-y-auto scroll-slim p-3 space-y-2 min-h-[200px]">
          {msgs.length === 0 && <p className="text-center text-[11px] muted py-8">ابدأ الحديث بسلام.</p>}
          {msgs.map((m) => {
            const mine = m.senderId && m.senderId !== friend.id
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                <div className="max-w-[80%] px-3 py-2 rounded-2xl text-[12px] leading-relaxed" style={{ background: mine ? 'var(--gold-soft)' : 'var(--surface-2)', color: 'var(--ink)' }}>
                  {m.content}
                </div>
              </div>
            )
          })}
          <div ref={endRef} />
        </div>

        {err && <p className="text-[10px] px-4 pb-1" style={{ color: '#c0392b' }}>{err}</p>}
        <div className="flex gap-2 p-3 shrink-0" style={{ borderTop: '1px solid var(--line)' }}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="اكتب رسالة…"
            className="flex-1 card-flat px-3 py-2.5 text-sm ink outline-none placeholder:text-[var(--muted)]"
          />
          <button onClick={send} className="btn-gold h-10 w-10 grid place-items-center"><Send size={15} /></button>
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.getElementById('app-shell') || document.body
  )
}

export default function Community() {
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [tab, setTab] = useState('feed')
  const { profile } = useProfile()
  const [composer, setComposer] = useState(false)
  const [text, setText] = useState('')
  const [media, setMedia] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [audience, setAudience] = useState('friends')
  const [busy, setBusy] = useState(false)
  const [openPost, setOpenPost] = useState(null)
  const [commentText, setCommentText] = useState('')
  const [chatText, setChatText] = useState('')
  const [myLikes, setMyLikes] = useState({})
  const [err, setErr] = useState('')
  const [friends, setFriends] = useState([])
  const [followers, setFollowers] = useState([])
  const [results, setResults] = useState([])
  const [sq, setSq] = useState('')
  const [chatWith, setChatWith] = useState(null)
  const fileRef = useRef(null)

  const { data: posts } = useLiveShared('posts', POSTS_OPTS)
  const { data: room } = useLiveShared('room', ROOM_OPTS)
  const { data: scores } = useLiveShared('scores', SCORES_OPTS)
  const commentOpts = useMemo(() => ({ filters: { postId: openPost?.id || '__none__' }, order: 'createdAt' }), [openPost?.id])
  const { data: comments } = useLiveShared('comments', commentOpts)
  const { data: likes } = useLiveShared('likes')
  const { data: friendReqs } = useLiveShared('friendReqs', { order: '-createdAt', limit: 200 })

  useEffect(() => auth.onAuthChange(setUser), [])

  const myName = profile?.name || user?.displayName || 'عضو أثر'
  const myAva = profile?.avatar || '🌙'
  const myUrl = profile?.avatarUrl || ''

  const loadFriends = useCallback(async () => {
    if (!auth.getCurrentUser()) return
    try {
      const [list, fol] = await Promise.all([
        social.getFollowing().catch(() => []),
        social.getFollowers().catch(() => []),
      ])
      setFriends(list || [])
      setFollowers(fol || [])
    } catch {
      setFriends([])
      setFollowers([])
    }
  }, [])

  useEffect(() => {
    loadFriends()
  }, [loadFriends, user])

  useEffect(() => {
    if (!user) return
    const mine = {}
    ;(likes || []).forEach((l) => {
      if (l._createdBy === user.id || l.uid === user.id) mine[l.postId] = true
    })
    setMyLikes(mine)
  }, [likes, user])

  const signIn = async () => {
    setErr('')
    const u = await auth.signIn()
    if (u) setUser(u)
  }

  const search = async (value) => {
    setSq(value)
    if (!value.trim()) return setResults([])
    try {
      const found = await social.searchUsers(value.trim())
      setResults((found || []).filter((f) => f.id !== user?.id))
    } catch {
      setResults([])
    }
  }

  const toggleFollow = async (u) => {
    if (!user) return signIn()
    const isF = friends.some((f) => f.id === u.id)
    try {
      if (isF) await social.unfollow(u.id)
      else await social.follow(u.id)
      await loadFriends()
    } catch {
      setErr('تعذّر تحديث قائمة الأصدقاء.')
    }
  }

  const pickFile = async (file) => {
    if (!file) return
    setErr('')
    const isVideo = (file.type || '').startsWith('video')
    let dur = 0
    if (isVideo) {
      setUploading(true)
      dur = await videoDuration(file)
      setUploading(false)
      if (dur && dur > MAX_VIDEO_SEC + 0.6) {
        setErr(`أقصى مدة للمقطع ${MAX_VIDEO_SEC} ثانية — مقطعك ${Math.ceil(dur)} ثانية. اختر مقطعًا أقصر (يمكنك تقصيره من تطبيق الصور في هاتفك).`)
        return
      }
    }
    setErr('')
    setUploading(true)
    try {
      const { url } = await storage.upload(file, file.name || 'media')
      setMedia({ url, type: isVideo ? 'video' : 'image', seconds: dur ? Math.round(dur) : 0 })
    } catch (e) {
      setErr(e?.code === 'PAYLOAD_TOO_LARGE' ? 'حجم الملف أكبر من المسموح (25 ميجابايت).' : 'تعذّر رفع الملف. جرّب ملفًا أصغر.')
    } finally {
      setUploading(false)
    }
  }

  const publish = async () => {
    if (busy) return
    if (!text.trim() && !media) return
    if (!user) return signIn()
    setBusy(true)
    setErr('')
    try {
      const base = {
        text: text.trim(),
        mediaUrl: media?.url || '',
        mediaType: media?.type || '',
        authorId: user.id,
        authorName: myName,
        avatar: myAva,
        avatarUrl: myUrl,
        likes: 0,
        audience,
      }
      if (audience === 'public') {
        await db.insertShared('posts', base, undefined, { visibleTo: 'public' })
      } else {
        const ids = (friends || []).map((f) => f.id).filter(Boolean).slice(0, 30)
        if (ids.length === 0) {
          setErr('أضف صديقًا أولًا من تبويب «الأصدقاء» لتشاركهم منشورك.')
          setBusy(false)
          return
        }
        base.audienceIds = ids
        for (const fid of ids) {
          await db.insertShared('posts', base, undefined, { visibleTo: `user:${fid}` })
        }
        await db.insertShared('posts', base, undefined, {})
      }
      setText('')
      setMedia(null)
      setComposer(false)
    } catch {
      setErr('تعذّر نشر المشاركة الآن. أعد المحاولة.')
    } finally {
      setBusy(false)
    }
  }

  const toggleLike = async (post) => {
    if (!user) return signIn()
    const id = `${post.id}:${user.id}`
    try {
      if (myLikes[post.id]) {
        setMyLikes((v) => ({ ...v, [post.id]: false }))
        await db.deleteShared('likes', id).catch(() => {})
        await db.incrementShared('posts', post.id, 'likes', -1).catch(() => {})
      } else {
        setMyLikes((v) => ({ ...v, [post.id]: true }))
        await db.insertShared('likes', { postId: post.id, uid: user.id }, id, { visibleTo: 'public' })
        await db.incrementShared('posts', post.id, 'likes', 1)
      }
    } catch {
      setErr('تعذّر تسجيل الإعجاب.')
    }
  }

  const addComment = async () => {
    if (!commentText.trim() || !openPost) return
    if (!user) return signIn()
    const body = commentText.trim()
    setCommentText('')
    try {
      const base = { postId: openPost.id, text: body, authorName: myName, avatar: myAva, avatarUrl: myUrl }
      if (openPost.audience === 'public') {
        await db.insertShared('comments', base, undefined, { visibleTo: 'public' })
      } else {
        const ids = Array.isArray(openPost.audienceIds) ? openPost.audienceIds : []
        for (const fid of ids) await db.insertShared('comments', base, undefined, { visibleTo: `user:${fid}` })
        await db.insertShared('comments', base, undefined, {})
      }
    } catch {
      setErr('تعذّر إضافة التعليق.')
    }
  }

  const sendChat = async () => {
    if (!chatText.trim()) return
    if (!user) return signIn()
    const body = chatText.trim()
    setChatText('')
    try {
      await db.insertShared('room', { text: body, authorName: myName, avatar: myAva, avatarUrl: myUrl }, undefined, { visibleTo: 'public' })
    } catch {
      setErr('تعذّر إرسال الرسالة.')
    }
  }

  const publishScore = async () => {
    if (!user) return signIn()
    await db.upsertShared('scores', {
      name: myName,
      avatar: myAva,
      tasbih: profile?.totalTasbih || 0,
      streak: profile?.streak || 1,
    }, user.id, { visibleTo: 'public' }).catch(() => setErr('تعذّر نشر نتيجتك.'))
  }

  // ── طلبات الصداقة والمتابعون ──
  const incoming = useMemo(
    () => (friendReqs || []).filter((r) => r.toId === user?.id && r.status === 'pending'),
    [friendReqs, user]
  )
  const outgoing = useMemo(
    () => (friendReqs || []).filter((r) => r.fromId === user?.id).slice(0, 30),
    [friendReqs, user]
  )
  const pendingTo = useMemo(
    () => new Set(outgoing.filter((r) => r.status === 'pending').map((r) => r.toId)),
    [outgoing]
  )

  const sendRequest = async (u) => {
    if (!user) return signIn()
    const id = `${user.id}__${u.id}`
    try {
      await db.insertShared(
        'friendReqs',
        {
          fromId: user.id,
          fromName: myName,
          fromAvatar: myAva,
          fromUrl: myUrl,
          toId: u.id,
          toName: u.displayName || '',
          toUrl: u.avatarUrl || '',
          status: 'pending',
          at: new Date().toISOString(),
        },
        id,
        { visibleTo: `user:${u.id}`, writableBy: `user:${u.id}` }
      )
      setErr('')
    } catch {
      setErr('تعذّر إرسال طلب الصداقة الآن.')
    }
  }

  const acceptRequest = async (r) => {
    try {
      await db.updateShared('friendReqs', r.id, { status: 'accepted' })
      await social.follow(r.fromId).catch(() => {})
      await loadFriends()
    } catch {
      setErr('تعذّر قبول الطلب.')
    }
  }

  const declineRequest = async (r) => {
    try {
      await db.updateShared('friendReqs', r.id, { status: 'declined' })
    } catch {
      setErr('تعذّر رفض الطلب.')
    }
  }

  const sortedScores = useMemo(() => (scores || []).slice(0, 20), [scores])

  return (
    <div className="space-y-4">
      <header className="fade-up flex items-start justify-between gap-3">
        <div>
          <h1 className="display text-3xl md:text-4xl ink">المجتمع</h1>
          <p className="text-xs muted mt-1">مدونةُ أصدقائك ومجلسُ الذكر</p>
        </div>
        {!user ? (
          <button onClick={signIn} className="btn-gold px-3 py-2 text-[11px] inline-flex items-center gap-1.5">
            <LogIn size={13} /> دخول
          </button>
        ) : (
          <Link to="/profile" className="flex items-center gap-2 chip px-2.5 py-1.5">
            <Avatar name={myName} emoji={myAva} url={myUrl} size={26} />
            <span className="text-[10px] muted max-w-[70px] truncate">{myName}</span>
          </Link>
        )}
      </header>

      <div className="flex gap-2 overflow-x-auto scroll-slim pb-1">
        {[['feed', 'المدونة'], ['friends', 'الأصدقاء'], ['requests', 'الطلبات'], ['room', 'المجلس'], ['top', 'المتصدرون']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`shrink-0 px-3 py-2 text-[12px] chip inline-flex items-center gap-1.5 ${tab === id ? 'chip-on' : ''}`}>
            {label}
            {id === 'requests' && incoming.length > 0 && (
              <span className="h-4 min-w-4 px-1 grid place-items-center rounded-full text-[9px] font-extrabold" style={{ background: 'var(--gold)', color: '#1e1408' }}>{incoming.length}</span>
            )}
          </button>
        ))}
      </div>

      {err && (
        <div className="card-tint p-3 flex items-center justify-between gap-2">
          <p className="text-[11px] muted flex-1">{err}</p>
          <button onClick={() => setErr('')}><X size={13} className="muted" /></button>
        </div>
      )}

      {/* ── المدونة ── */}
      {tab === 'feed' && (
        <>
          <button onClick={() => (user ? setComposer(true) : signIn())} className="card p-4 w-full text-right flex items-center gap-3">
            <Avatar name={myName} emoji={myAva} url={myUrl} size={40} />
            <span className="text-[12px] muted flex-1">شارك أثرًا مع أصدقائك: نص، صورة، أو مقطع…</span>
            <span className="h-8 w-8 grid place-items-center rounded-full" style={{ background: 'var(--gold-soft)' }}><Plus size={15} className="gold" /></span>
          </button>

          {(posts || []).length === 0 && (
            <div className="card p-8 text-center">
              <Sparkles size={22} className="gold mx-auto mb-2" />
              <p className="text-[12px] muted leading-relaxed">
                لا مشاركات بعد. أضف أصدقاء من التبويب المجاور، أو انشر أثرًا عامًّا ليقرأه الجميع.
              </p>
            </div>
          )}

          <div className="space-y-3">
            {(posts || []).map((p, i) => (
              <article key={p.id} className="card p-4 fade-up" style={{ animationDelay: `${Math.min(i * 30, 240)}ms` }}>
                <div className="flex items-center gap-2 mb-2">
                  <Avatar name={p.authorName} emoji={p.avatar} url={p.avatarUrl} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold ink truncate">{p.authorName || 'عضو'}</p>
                    <p className="text-[9px] muted inline-flex items-center gap-1">
                      {new Date(p.createdAt).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })}
                      {p.audience === 'friends' ? <><Lock size={8} /> للأصدقاء</> : <><Globe size={8} /> عام</>}
                    </p>
                  </div>
                </div>

                {p.text && <p className="text-[13px] leading-[1.95] ink whitespace-pre-wrap">{p.text}</p>}

                {p.mediaUrl && p.mediaType === 'image' && (
                  <img src={p.mediaUrl} alt="" className="mt-2 rounded-2xl w-full object-cover" style={{ border: '1px solid var(--line)' }} loading="lazy" />
                )}
                {p.mediaUrl && p.mediaType === 'video' && (
                  <video src={p.mediaUrl} controls playsInline className="mt-2 rounded-2xl w-full" style={{ border: '1px solid var(--line)', maxHeight: 420 }} />
                )}

                <div className="flex items-center gap-4 mt-3">
                  <button onClick={() => toggleLike(p)} className="inline-flex items-center gap-1.5 text-[11px]">
                    <Heart size={14} style={{ color: myLikes[p.id] ? '#c0392b' : 'var(--muted)', fill: myLikes[p.id] ? '#c0392b' : 'transparent' }} />
                    <span className="muted">{p.likes || 0}</span>
                  </button>
                  <button onClick={() => setOpenPost(p)} className="inline-flex items-center gap-1.5 text-[11px] muted">
                    <MessageCircle size={14} /> تعليق
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* ── الأصدقاء ── */}
      {tab === 'friends' && (
        <div className="space-y-3">
          {!user && (
            <div className="card p-6 text-center">
              <Users size={22} className="gold mx-auto mb-2" />
              <p className="text-[12px] muted leading-relaxed mb-3">سجّل الدخول لتضيف أصدقاء وتحادثهم في الخاص.</p>
              <button onClick={signIn} className="btn-gold px-4 py-2 text-[12px] inline-flex items-center gap-1.5"><LogIn size={13} /> دخول</button>
            </div>
          )}

          {user && (
            <>
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Search size={14} className="muted" />
                  <input
                    value={sq}
                    onChange={(e) => search(e.target.value)}
                    placeholder="ابحث عن صديق بالاسم أو البريد…"
                    className="flex-1 bg-transparent outline-none text-[12px] ink placeholder:text-[var(--muted)]"
                  />
                </div>
                {results.length > 0 && (
                  <div className="space-y-1.5 mt-2">
                    {results.map((u) => {
                      const isF = friends.some((f) => f.id === u.id)
                      return (
                        <div key={u.id} className="flex items-center gap-2 px-2 py-2 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                          <Avatar name={u.displayName} emoji="🌙" url={u.avatarUrl} size={30} />
                          <span className="text-[12px] ink flex-1 truncate">{u.displayName || u.email}</span>
                          {isF ? (
                            <button onClick={() => setChatWith(u)} className="px-2.5 py-1.5 rounded-full text-[10px] inline-flex items-center gap-1 chip">
                              <MessageCircle size={11} /> محادثة
                            </button>
                          ) : pendingTo.has(u.id) ? (
                            <span className="px-2.5 py-1.5 rounded-full text-[10px] inline-flex items-center gap-1 chip">
                              <UserCheck size={11} /> أُرسل الطلب
                            </span>
                          ) : (
                            <button onClick={() => sendRequest(u)} className="px-2.5 py-1.5 rounded-full text-[10px] inline-flex items-center gap-1 btn-gold">
                              <UserPlus size={11} /> طلب صداقة
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
                {sq && results.length === 0 && <p className="text-[10px] muted mt-2">لا نتائج — جرّب الاسم كما هو في حسابه.</p>}
              </div>

              <div className="card p-4">
                <p className="text-[12px] font-extrabold ink mb-2">أصدقائي ({friends.length})</p>
                {friends.length === 0 && <p className="text-[11px] muted leading-relaxed">لم تضف أصدقاء بعد. ابحث عن اسم صاحبك في الأعلى وأضفه.</p>}
                <div className="space-y-1.5">
                  {friends.map((f) => (
                    <div key={f.id} className="flex items-center gap-2 px-2 py-2 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                      <Avatar name={f.displayName} emoji="🌙" url={f.avatarUrl} size={32} />
                      <span className="text-[12px] ink flex-1 truncate">{f.displayName || 'صديق'}</span>
                      <button onClick={() => setChatWith(f)} className="btn-gold px-3 py-1.5 text-[10px] inline-flex items-center gap-1">
                        <MessageCircle size={11} /> محادثة
                      </button>
                      <button onClick={() => toggleFollow(f)} className="chip px-2 py-1.5 text-[10px] inline-flex items-center gap-1" aria-label="إزالة الصديق">
                        <UserMinus size={11} />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] muted mt-3 leading-relaxed inline-flex items-start gap-1.5">
                  <Lock size={11} className="gold shrink-0 mt-0.5" />
                  المحادثات الخاصة بينك وبين صديقك فقط، ومنشورك «للأصدقاء» لا يظهر إلا لمن أضفتهم.
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── طلبات الصداقة والمتابعون ── */}
      {tab === 'requests' && (
        <div className="space-y-3">
          {!user && (
            <div className="card p-6 text-center">
              <UserCheck size={22} className="gold mx-auto mb-2" />
              <p className="text-[12px] muted leading-relaxed mb-3">سجّل الدخول لتصلك طلبات الصداقة وترى متابعيك.</p>
              <button onClick={signIn} className="btn-gold px-4 py-2 text-[12px] inline-flex items-center gap-1.5"><LogIn size={13} /> دخول</button>
            </div>
          )}

          {user && (
            <>
              <div className="card p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[12px] font-extrabold ink inline-flex items-center gap-1.5"><Inbox size={14} className="gold" /> طلبات الصداقة</p>
                  <span className="chip px-2 py-0.5 text-[10px]">{incoming.length}</span>
                </div>
                {incoming.length === 0 && (
                  <p className="text-[11px] muted leading-relaxed py-2">لا طلبات جديدة الآن. ابحث عن صديق من تبويب «الأصدقاء» وأرسل له طلبًا.</p>
                )}
                <div className="space-y-1.5">
                  {incoming.map((r) => (
                    <div key={r.id} className="flex items-center gap-2 px-2 py-2 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                      <Avatar name={r.fromName} emoji={r.fromAvatar} url={r.fromUrl} size={32} />
                      <span className="text-[12px] ink flex-1 truncate">{r.fromName || 'عضو'}</span>
                      <button onClick={() => acceptRequest(r)} className="btn-gold px-2.5 py-1.5 text-[10px] inline-flex items-center gap-1">
                        <Check size={11} /> قبول
                      </button>
                      <button onClick={() => declineRequest(r)} className="chip px-2 py-1.5 text-[10px]">رفض</button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-4">
                <p className="text-[12px] font-extrabold ink mb-2 inline-flex items-center gap-1.5"><UserPlus size={14} className="gold" /> طلبات أرسلتها</p>
                {outgoing.length === 0 && <p className="text-[11px] muted leading-relaxed py-2">لم ترسل طلبات بعد.</p>}
                <div className="space-y-1.5">
                  {outgoing.map((r) => (
                    <div key={r.id} className="flex items-center gap-2 px-2 py-2 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                      <span className="text-[12px] ink flex-1 truncate">إلى: {r.toName || 'عضو'}</span>
                      <span className="text-[10px]" style={{ color: r.status === 'accepted' ? 'var(--gold-deep)' : 'var(--muted)' }}>
                        {r.status === 'accepted' ? '✓ تم القبول' : r.status === 'declined' ? 'مرفوض' : 'بانتظار القبول'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-4">
                <p className="text-[12px] font-extrabold ink mb-2 inline-flex items-center gap-1.5"><Users size={14} className="gold" /> المتابعون ({followers.length})</p>
                {followers.length === 0 && <p className="text-[11px] muted leading-relaxed py-2">لا متابعين بعد — منشوراتك العامة تجذبهم.</p>}
                <div className="space-y-1.5">
                  {followers.map((f) => {
                    const isF = friends.some((x) => x.id === f.id)
                    return (
                      <div key={f.id} className="flex items-center gap-2 px-2 py-2 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                        <Avatar name={f.displayName} emoji="🌙" url={f.avatarUrl} size={30} />
                        <span className="text-[12px] ink flex-1 truncate">{f.displayName || 'عضو'}</span>
                        {!isF && (
                          <button onClick={() => sendRequest(f)} className="btn-gold px-2.5 py-1.5 text-[10px] inline-flex items-center gap-1">
                            <UserPlus size={11} /> أضف
                          </button>
                        )}
                        <button onClick={() => setChatWith(f)} className="chip px-2.5 py-1.5 text-[10px] inline-flex items-center gap-1">
                          <MessageCircle size={11} /> محادثة
                        </button>
                      </div>
                    )
                  })}
                </div>
                <p className="text-[10px] muted mt-3 leading-relaxed inline-flex items-start gap-1.5">
                  <Lock size={11} className="gold shrink-0 mt-0.5" />
                  لا يظهر في المتابعين إلا من تابعك، ولا تُقبل الصداقة إلا بموافقتك — والمحادثات بينكما فقط.
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── المجلس العام ── */}
      {tab === 'room' && (
        <div className="card p-4">
          <p className="text-[10px] muted mb-3">مجلس أثر — حديثٌ عام بين الأعضاء. كن لطيفًا، فالمنابر تُحفظ.</p>
          <div className="space-y-2 max-h-[48vh] overflow-y-auto scroll-slim pr-1">
            {(room || []).length === 0 && <p className="text-center text-[11px] muted py-6">ابدأ الحديث بسلام.</p>}
            {(room || []).map((m) => {
              const mine = user && m._createdBy === user.id
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                  <div className="max-w-[80%]">
                    <p className="text-[9px] muted mb-0.5 px-1">{m.authorName || 'عضو'}</p>
                    <div className="px-3 py-2 rounded-2xl text-[12px] leading-relaxed" style={{ background: mine ? 'var(--gold-soft)' : 'var(--surface-2)', color: 'var(--ink)' }}>
                      {m.text}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex gap-2 mt-3">
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChat()}
              placeholder="اكتب رسالة…"
              className="flex-1 card-flat px-3 py-2.5 text-sm ink outline-none placeholder:text-[var(--muted)]"
            />
            <button onClick={sendChat} className="btn-gold h-10 w-10 grid place-items-center"><Send size={15} /></button>
          </div>
        </div>
      )}

      {/* ── المتصدرون ── */}
      {tab === 'top' && (
        <div className="space-y-3">
          <div className="card p-4 flex items-center justify-between">
            <div>
              <p className="text-[12px] font-extrabold ink">لوحة المتصدرين</p>
              <p className="text-[10px] muted">مجموع تسبيحاتك المسجّلة: {profile?.totalTasbih || 0}</p>
            </div>
            <button onClick={publishScore} className="btn-gold px-3 py-2 text-[11px]">انشر نتيجتي</button>
          </div>
          {sortedScores.length === 0 && (
            <div className="card p-8 text-center">
              <Trophy size={22} className="gold mx-auto mb-2" />
              <p className="text-[12px] muted">لا أحد على المنصة بعد — كن أول المتصدرين.</p>
            </div>
          )}
          {sortedScores.map((s, i) => (
            <div key={s.id} className="card-flat p-3 flex items-center gap-3">
              <span className="h-9 w-9 grid place-items-center rounded-full text-[12px] font-extrabold shrink-0" style={{ background: i === 0 ? 'linear-gradient(135deg, var(--gold), var(--gold-deep))' : 'var(--gold-soft)', color: i === 0 ? '#1e1408' : 'var(--gold-deep)' }}>
                {i === 0 ? <Crown size={15} /> : i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-bold ink truncate">{s.avatar} {s.name || 'عضو'}</p>
                <p className="text-[9px] muted inline-flex items-center gap-1"><Flame size={9} /> {s.streak || 0} يوم متتابع</p>
              </div>
              <span className="text-[13px] font-extrabold gold-deep tabular-nums">{s.tasbih || 0}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── نافذة النشر ── */}
      {composer && createPortal(
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setComposer(false)}>
          <div
            className="w-full max-w-md p-5 pop-in"
            style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1rem)', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold ink">مشاركة جديدة</h3>
              <button onClick={() => setComposer(false)} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}><X size={15} className="muted" /></button>
            </div>

            <div className="flex gap-2 mb-3">
              <button onClick={() => setAudience('friends')} className={`flex-1 chip py-2 text-[11px] inline-flex items-center justify-center gap-1.5 ${audience === 'friends' ? 'chip-on' : ''}`}>
                <Lock size={11} /> أصدقائي فقط
              </button>
              <button onClick={() => setAudience('public')} className={`flex-1 chip py-2 text-[11px] inline-flex items-center justify-center gap-1.5 ${audience === 'public' ? 'chip-on' : ''}`}>
                <Globe size={11} /> عام
              </button>
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾ …"
              className="w-full card-flat p-3 text-sm ink outline-none resize-none placeholder:text-[var(--muted)]"
            />

            {media && (
              <div className="mt-2 relative rounded-2xl overflow-hidden" style={{ border: '1px solid var(--line)' }}>
                {media.type === 'image' ? (
                  <img src={media.url} alt="" className="w-full max-h-56 object-cover" />
                ) : (
                  <video src={media.url} controls playsInline className="w-full max-h-56" />
                )}
                <button onClick={() => setMedia(null)} className="absolute top-2 left-2 h-7 w-7 grid place-items-center rounded-full" style={{ background: 'rgba(0,0,0,.55)' }}>
                  <X size={13} color="#fff" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 mt-2">
              <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
              <button onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost px-3 py-2 text-[11px] inline-flex items-center gap-1.5">
                {uploading ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} className="gold" />} صورة
              </button>
              <button onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost px-3 py-2 text-[11px] inline-flex items-center gap-1.5">
                <Video size={12} className="gold" /> مقطع
              </button>
            </div>
            <p className="text-[9px] muted mt-1.5">الصور حتى ٢٥ ميجابايت — المقاطع حتى ٥٠ ثانية و٢٥ ميجابايت.</p>

            <button onClick={publish} disabled={busy || uploading || (!text.trim() && !media)} className="btn-gold w-full mt-3 py-2.5 text-[13px] disabled:opacity-50">
              {busy ? 'جارٍ النشر…' : audience === 'friends' ? 'انشر لأصدقائي' : 'انشر للجميع'}
            </button>
            <div className="h-[env(safe-area-inset-bottom)]" />
          </div>
        </div>,
        document.getElementById('app-shell') || document.body
      )}

      {/* ── التعليقات ── */}
      {openPost && createPortal(
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setOpenPost(null)}>
          <div
            className="w-full max-w-md p-5 pop-in"
            style={{ background: 'var(--surface)', borderRadius: '1.75rem 1.75rem 0 0', maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold ink">التعليقات</h3>
              <button onClick={() => setOpenPost(null)} className="h-9 w-9 grid place-items-center rounded-full" style={{ border: '1px solid var(--line)' }}><X size={15} className="muted" /></button>
            </div>
            <p className="text-[12px] ink leading-relaxed mb-3 pb-3" style={{ borderBottom: '1px solid var(--line)' }}>{openPost.text}</p>
            <div className="flex-1 overflow-y-auto scroll-slim space-y-2 min-h-[120px]">
              {(comments || []).length === 0 && <p className="text-center text-[11px] muted py-4">لا تعليقات بعد.</p>}
              {(comments || []).map((c) => (
                <div key={c.id} className="card-flat p-2.5">
                  <p className="text-[10px] gold-deep font-bold inline-flex items-center gap-1">
                    <Avatar name={c.authorName} emoji={c.avatar} url={c.avatarUrl} size={16} /> {c.authorName}
                  </p>
                  <p className="text-[12px] ink mt-0.5">{c.text}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addComment()}
                placeholder="أضف تعليقًا…"
                className="flex-1 card-flat px-3 py-2.5 text-sm ink outline-none placeholder:text-[var(--muted)]"
              />
              <button onClick={addComment} className="btn-gold h-10 w-10 grid place-items-center"><Send size={15} /></button>
            </div>
            <div className="h-[env(safe-area-inset-bottom)]" />
          </div>
        </div>,
        document.getElementById('app-shell') || document.body
      )}

      {chatWith && <ChatSheet friend={chatWith} onClose={() => setChatWith(null)} />}
    </div>
  )
}
