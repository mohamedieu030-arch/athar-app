import { useCallback, useEffect, useState } from 'react'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import { missionById } from '../data/store'

const todayKey = () => new Date().toISOString().slice(0, 10)

// ── ذاكرة مشتركة بين كل الصفحات (حتى تبقى عملة «نور» متزامنة) ──
let cache = null
let inflight = null
const subs = new Set()

function emit(p) {
  cache = p
  subs.forEach((fn) => {
    try {
      fn(p)
    } catch {
      /* ignore */
    }
  })
}

function blankProfile() {
  return {
    name: '',
    avatar: '🌙',
    avatarUrl: '',
    streak: 1,
    lastDay: todayKey(),
    totalTasbih: 0,
    joined: todayKey(),
    coins: 0,
    owned: [],
    missions: { date: todayKey(), done: {} },
  }
}

function normalize(p) {
  const base = blankProfile()
  const merged = { ...base, ...(p || {}) }
  if (!Array.isArray(merged.owned)) merged.owned = []
  if (!merged.missions || merged.missions.date !== todayKey()) {
    merged.missions = { date: todayKey(), done: {} }
  } else if (!merged.missions.done || typeof merged.missions.done !== 'object') {
    merged.missions = { date: todayKey(), done: {} }
  }
  merged.coins = Number(merged.coins) || 0
  return merged
}

async function doLoad() {
  let p = await db.get('profile', 'me')
  const user = auth.getCurrentUser()
  if (!p) {
    p = { ...blankProfile(), name: user?.displayName || '' }
    await db.upsert('profile', p, 'me')
    return normalize(p)
  }
  if (p.lastDay !== todayKey()) {
    const y = new Date()
    y.setDate(y.getDate() - 1)
    const streak = p.lastDay === y.toISOString().slice(0, 10) ? (p.streak || 0) + 1 : 1
    await db.upsert('profile', { streak, lastDay: todayKey() }, 'me').catch(() => {})
    p = { ...p, streak, lastDay: todayKey() }
  }
  return normalize(p)
}

export async function ensureProfile() {
  if (cache) return cache
  if (inflight) return inflight
  inflight = doLoad()
    .then((p) => {
      emit(p)
      return p
    })
    .catch(() => {
      const p = normalize(null)
      emit(p)
      return p
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

async function patch(changes) {
  const p = await ensureProfile()
  const next = normalize({ ...p, ...changes })
  emit(next)
  await db.upsert('profile', changes, 'me').catch(() => {})
  return next
}

// منح نقاط مهمة يومية (مرة واحدة في اليوم)
export async function awardMission(id, explicitReward) {
  const m = missionById(id)
  const reward = explicitReward != null ? explicitReward : m?.reward || 0
  const p = await ensureProfile()
  const day = todayKey()
  const missions = p.missions && p.missions.date === day ? p.missions : { date: day, done: {} }
  if (missions.done[id]) return { ok: false, coins: p.coins, reason: 'already' }
  const nextMissions = { date: day, done: { ...missions.done, [id]: true } }
  const coins = (p.coins || 0) + reward
  await patch({ coins, missions: nextMissions })
  return { ok: true, coins, reward }
}

// شراء عنصر من المتجر بعملة نور
export async function buyItem(item) {
  const p = await ensureProfile()
  const owned = p.owned || []
  if (owned.includes(item.id)) return { ok: true, already: true, coins: p.coins }
  if ((p.coins || 0) < item.price) return { ok: false, reason: 'coins', coins: p.coins }
  const coins = p.coins - item.price
  await patch({ coins, owned: [...owned, item.id] })
  return { ok: true, coins }
}

export function ownsItem(profile, id) {
  return !!profile && Array.isArray(profile.owned) && profile.owned.includes(id)
}

export function useProfile() {
  const [profile, setProfile] = useState(cache)

  useEffect(() => {
    let alive = true
    const fn = (p) => {
      if (alive) setProfile(p)
    }
    subs.add(fn)
    if (cache) setProfile(cache)
    ensureProfile()
    return () => {
      alive = false
      subs.delete(fn)
    }
  }, [])

  const save = useCallback(async (changes) => {
    await patch(changes)
  }, [])

  return { profile, save }
}
