import { createStore } from 'zustand/vanilla'

/**
 * Shared Qzone economy (persisted locally): QQ农场 field, seed bag and
 * warehouse, experience, 抢车位, and the Qzone guestbook / 说说 / 签到.
 */

export type CropId = 'wheat' | 'carrot' | 'tomato' | 'corn' | 'eggplant' | 'pumpkin' | 'strawberry' | 'rose'

export interface CropInfo {
  readonly name: string
  /** Seed price in coins. */
  readonly seed: number
  /** Unwatered growing time. */
  readonly ms: number
  /** Fruits per harvest before pests and thieves. */
  readonly yield: number
  /** Coins per fruit in the warehouse. */
  readonly price: number
  readonly exp: number
  readonly level: number
}

/** Growing time of the starter crop; others scale from it. */
export const GROW_MS = 45_000
/** Wheat once watered; every crop gets the same speed-up ratio. */
export const WATERED_MS = 25_000
const WATER_RATIO = WATERED_MS / GROW_MS

export const CROPS: Readonly<Record<CropId, CropInfo>> = {
  wheat: { name: '小麦', seed: 8, ms: GROW_MS, yield: 6, price: 4, exp: 6, level: 0 },
  carrot: { name: '胡萝卜', seed: 12, ms: 60_000, yield: 6, price: 5, exp: 8, level: 0 },
  tomato: { name: '番茄', seed: 18, ms: 80_000, yield: 7, price: 6, exp: 10, level: 1 },
  corn: { name: '玉米', seed: 22, ms: 100_000, yield: 7, price: 7, exp: 12, level: 2 },
  eggplant: { name: '茄子', seed: 26, ms: 120_000, yield: 8, price: 7, exp: 14, level: 3 },
  strawberry: { name: '草莓', seed: 34, ms: 150_000, yield: 9, price: 8, exp: 18, level: 4 },
  pumpkin: { name: '南瓜', seed: 40, ms: 180_000, yield: 6, price: 14, exp: 22, level: 5 },
  rose: { name: '玫瑰', seed: 60, ms: 240_000, yield: 5, price: 26, exp: 30, level: 6 },
}
export const CROP_IDS = Object.keys(CROPS) as CropId[]

export interface Plot {
  crop: CropId | null
  plantedAt: number
  wateredAt: number
  /** Someone has already stolen from this plot. */
  stolen: boolean
  /** Fruits taken by thieves. */
  stolenN?: number
  weeds?: number
  bugs?: number
  /** Harvested stalks that must be cleared with the hoe before replanting. */
  withered?: boolean
}
export interface ParkedCar {
  spot: number
  since: number
  car: string
}
export interface FarmLog {
  at: number
  text: string
}
export interface Shuo {
  id: string
  text: string
  at: number
  likes: number
  liked: boolean
  comments: Array<{ name: string; text: string }>
}
export interface SocialState {
  coins: number
  exp: number
  plots: Plot[]
  seeds: Partial<Record<CropId, number>>
  barn: Partial<Record<CropId, number>>
  log: FarmLog[]
  /** "friendId:plot" → time it was last stolen from (friends' crops regrow). */
  raided: Record<string, number>
  parked: ParkedCar[]
  guestbook: Array<{ id: string; name: string; text: string; at: number }>
  shuoshuo: Shuo[]
  liked: Record<string, boolean>
  /** Comments you left on feed items (plus the friends' replies). */
  feedComments: Record<string, Array<{ name: string; text: string }>>
  /** When each of my spots was last cleared by 贴条 (friends' cars come back later). */
  ticketed: Record<string, number>
  signins: string[]
  skin: 'star' | 'sakura'
  harvests: number
  parks: number
}

const KEY = 'l98.qzone.social'
export const PLOTS = 18
export const SEED_COST = CROPS.wheat.seed
export const HARVEST_VALUE = CROPS.wheat.yield * CROPS.wheat.price
export const PARK_RATE_PER_MIN = 12
export const RAID_COOLDOWN_MS = 10 * 60_000

const emptyPlot = (): Plot => ({ crop: null, plantedAt: 0, wateredAt: 0, stolen: false })
const emptyPlots = (): Plot[] => Array.from({ length: PLOTS }, emptyPlot)

function defaults(): SocialState {
  return {
    coins: 200,
    exp: 0,
    plots: emptyPlots(),
    seeds: { wheat: 4, carrot: 2 },
    barn: {},
    log: [],
    raided: {},
    parked: [],
    guestbook: [
      { id: 'g1', name: '星空女神', text: '来踩踩～互踩哦 /微笑', at: Date.now() - 86_400_000 },
      { id: 'g2', name: '木兰的少女心', text: '你的农场什么时候熟啊，晚上去偷 /调皮', at: Date.now() - 3_600_000 },
    ],
    shuoshuo: [],
    liked: {},
    feedComments: {},
    signins: [],
    ticketed: {},
    skin: 'star',
    harvests: 0,
    parks: 0,
  }
}

function load(): SocialState {
  const base = defaults()
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<SocialState>
    const plots = (saved.plots ?? []).filter((p) => !p.crop || p.crop in CROPS).slice(0, PLOTS)
    while (plots.length < PLOTS) plots.push(emptyPlot())
    // Spots 0–3 are my own lot since the 抢车位 rework; drop cars saved there by the old version.
    const parked = (saved.parked ?? []).filter((p) => p.spot >= 4)
    return { ...base, ...saved, plots, parked }
  } catch {
    return base
  }
}

export const socialStore = createStore<SocialState>(() => (typeof localStorage === 'undefined' ? defaults() : load()))

socialStore.subscribe((s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* ignore */
  }
})

export function update(patch: Partial<SocialState>): void {
  socialStore.setState(patch)
}

/* ---------- levels ---------- */

/** Total experience needed to reach `level` (QQ农场-style: 200, 600, 1200, …). */
export const expForLevel = (level: number) => 100 * level * (level + 1)
export function farmLevel(exp: number): number {
  let level = 0
  while (exp >= expForLevel(level + 1)) level++
  return level
}

/* ---------- growth ---------- */

/** Watering re-bases plantedAt, so wateredAt can equal it. */
export const isWatered = (plot: Plot) => plot.wateredAt > 0 && plot.wateredAt >= plot.plantedAt
const span = (plot: Plot) => {
  const base = plot.crop ? CROPS[plot.crop].ms : GROW_MS
  return isWatered(plot) ? base * WATER_RATIO : base
}
/** Growth progress 0..1. */
export function growth(plot: Plot, now: number): number {
  if (!plot.crop || plot.withered) return 0
  return Math.max(0, Math.min(1, (now - plot.plantedAt) / span(plot)))
}
export const isRipe = (plot: Plot, now: number) => Boolean(plot.crop) && !plot.withered && growth(plot, now) >= 1
/** 0 seed, 1 sprout, 2 leafy, 3 flowering, 4 ripe. */
export function stage(plot: Plot, now: number): 0 | 1 | 2 | 3 | 4 {
  const g = growth(plot, now)
  return g >= 1 ? 4 : g >= 0.66 ? 3 : g >= 0.33 ? 2 : g >= 0.08 ? 1 : 0
}
/** Pests only show up once the crop has sprouted. */
export const pestsVisible = (plot: Plot, now: number) => Boolean(plot.crop) && !plot.withered && growth(plot, now) >= 0.25
/** Soil looks dry while an unwatered crop is still growing. */
export const isDry = (plot: Plot, now: number) => Boolean(plot.crop) && !plot.withered && !isWatered(plot) && growth(plot, now) < 1
export const remaining = (plot: Plot, now: number) => Math.max(0, plot.plantedAt + span(plot) - now)
export function fruitsLeft(plot: Plot): number {
  if (!plot.crop) return 0
  return Math.max(1, CROPS[plot.crop].yield - (plot.weeds ?? 0) - (plot.bugs ?? 0) - (plot.stolenN ?? 0))
}

const logLine = (s: SocialState, text: string) => [{ at: Date.now(), text }, ...s.log].slice(0, 40)
const gain = (s: SocialState, exp: number) => ({ exp: s.exp + exp })

export type Result = { ok: true; text: string; exp?: number } | { ok: false; text: string }

/* ---------- own field ---------- */

export function buySeed(crop: CropId, count = 1): Result {
  const s = socialStore.getState()
  const info = CROPS[crop]
  if (farmLevel(s.exp) < info.level) return { ok: false, text: `${info.name}需要 ${info.level} 级才能购买。` }
  const cost = info.seed * count
  if (s.coins < cost) return { ok: false, text: '金币不足，先去卖点菜吧。' }
  update({ coins: s.coins - cost, seeds: { ...s.seeds, [crop]: (s.seeds[crop] ?? 0) + count } })
  return { ok: true, text: `买了 ${count} 包${info.name}种子，-${cost} 金币` }
}

export function plant(index: number, crop: CropId = 'wheat', rand: () => number = Math.random): Result {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot) return { ok: false, text: '这里没有地。' }
  if (plot.withered) return { ok: false, text: '先用锄头把枯萎的秸秆铲掉。' }
  if (plot.crop) return { ok: false, text: '这块地已经种上东西了。' }
  if (!s.seeds[crop]) return { ok: false, text: `背包里没有${CROPS[crop].name}种子，去商店买吧。` }
  const plots = s.plots.slice()
  plots[index] = { crop, plantedAt: Date.now(), wateredAt: 0, stolen: false, weeds: rand() < 0.45 ? 1 + Math.floor(rand() * 2) : 0, bugs: rand() < 0.35 ? 1 : 0 }
  update({ plots, seeds: { ...s.seeds, [crop]: (s.seeds[crop] ?? 0) - 1 }, ...gain(s, 2) })
  return { ok: true, text: `种下了${CROPS[crop].name}`, exp: 2 }
}

export function water(index: number): Result {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot?.crop || plot.withered) return { ok: false, text: '这块地不需要浇水。' }
  if (isWatered(plot)) return { ok: false, text: '已经浇过水了。' }
  if (isRipe(plot, Date.now())) return { ok: false, text: '已经成熟了，快收获吧。' }
  // Keep the same progress: re-base plantedAt so the faster clock continues from here.
  const now = Date.now()
  const g = growth(plot, now)
  const fast = CROPS[plot.crop].ms * WATER_RATIO
  const plots = s.plots.slice()
  plots[index] = { ...plot, plantedAt: now - g * fast, wateredAt: now }
  update({ plots, ...gain(s, 2) })
  return { ok: true, text: '浇水成功', exp: 2 }
}

export function clearPest(index: number, kind: 'weeds' | 'bugs'): Result {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot || !pestsVisible(plot, Date.now()) || !plot[kind]) return { ok: false, text: kind === 'weeds' ? '这里没有杂草。' : '这里没有虫子。' }
  const plots = s.plots.slice()
  plots[index] = { ...plot, [kind]: (plot[kind] ?? 0) - 1 }
  update({ plots, ...gain(s, 2) })
  return { ok: true, text: kind === 'weeds' ? '除草成功' : '杀虫成功', exp: 2 }
}

export function harvest(index: number): Result {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot?.crop || !isRipe(plot, Date.now())) return { ok: false, text: '还没熟，再等等。' }
  const info = CROPS[plot.crop]
  const n = fruitsLeft(plot)
  const plots = s.plots.slice()
  plots[index] = { ...plot, withered: true }
  update({ plots, barn: { ...s.barn, [plot.crop]: (s.barn[plot.crop] ?? 0) + n }, harvests: s.harvests + 1, ...gain(s, info.exp) })
  return { ok: true, text: `收获 ${n} 个${info.name}`, exp: info.exp }
}

export function hoe(index: number): Result {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot) return { ok: false, text: '这里没有地。' }
  if (plot.crop && !plot.withered) return { ok: false, text: '庄稼还在长，别铲啊！' }
  if (!plot.withered) return { ok: false, text: '这块地已经翻好了。' }
  const plots = s.plots.slice()
  plots[index] = emptyPlot()
  update({ plots, ...gain(s, 1) })
  return { ok: true, text: '翻地完成', exp: 1 }
}

export function sell(crop: CropId, count?: number): Result {
  const s = socialStore.getState()
  const have = s.barn[crop] ?? 0
  const n = Math.min(have, count ?? have)
  if (!n) return { ok: false, text: '仓库里没有可以卖的。' }
  const coins = n * CROPS[crop].price
  update({ barn: { ...s.barn, [crop]: have - n }, coins: s.coins + coins })
  return { ok: true, text: `卖出 ${n} 个${CROPS[crop].name}，+${coins} 金币` }
}

export function sellAll(): Result {
  const s = socialStore.getState()
  let coins = 0
  for (const id of CROP_IDS) coins += (s.barn[id] ?? 0) * CROPS[id].price
  if (!coins) return { ok: false, text: '仓库是空的。' }
  update({ barn: {}, coins: s.coins + coins })
  return { ok: true, text: `全部卖出，+${coins} 金币` }
}

/** Friends sneak in while you're away: ripe crops left too long lose a fruit or two. */
export function simulateThieves(now: number, names: readonly string[], rand: () => number = Math.random): void {
  const s = socialStore.getState()
  let changed = false
  let log = s.log
  const plots = s.plots.map((plot) => {
    if (!plot.crop || plot.withered || plot.stolen || !isRipe(plot, now)) return plot
    if (now - (plot.plantedAt + span(plot)) < 25_000 || rand() > 0.5) return plot
    const n = Math.min(2, fruitsLeft(plot) - 1)
    if (n <= 0) return plot
    changed = true
    const who = names[Math.floor(rand() * names.length)]
    log = [{ at: now, text: `${who} 偷走了你的 ${n} 个${CROPS[plot.crop].name}` }, ...log].slice(0, 40)
    return { ...plot, stolen: true, stolenN: (plot.stolenN ?? 0) + n }
  })
  if (changed) update({ plots, log })
}

/* ---------- friends' fields ---------- */

/** Deterministic pseudo-random farm for a friend (same every visit, crops regrow). */
export function friendPlots(friendId: string, now: number): Plot[] {
  let h = 2166136261
  for (const ch of friendId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const rnd = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
  const raided = socialStore.getState().raided
  return Array.from({ length: PLOTS }, (_, i) => {
    const roll = rnd()
    if (roll < 0.15) return emptyPlot()
    const crop = CROP_IDS[Math.floor(rnd() * 6)]
    const ms = CROPS[crop].ms
    const ripe = roll < 0.65
    const plantedAt = ripe ? now - ms - 60_000 : now - ms * (0.2 + rnd() * 0.6)
    const stolenAt = raided[`${friendId}:${i}`] ?? 0
    const stolen = now - stolenAt < RAID_COOLDOWN_MS
    return { crop, plantedAt, wateredAt: 0, stolen, stolenN: stolen ? 2 : 0, weeds: rnd() < 0.3 ? 1 : 0, bugs: rnd() < 0.2 ? 1 : 0 }
  })
}

export function stealFrom(friendId: string, friendName: string, index: number, rand: () => number = Math.random): Result {
  const now = Date.now()
  const plot = friendPlots(friendId, now)[index]
  if (!plot?.crop || !isRipe(plot, now)) return { ok: false, text: '还没熟呢，偷不了。' }
  if (plot.stolen) return { ok: false, text: '这块地已经被你偷过了，给人家留点吧。' }
  const s = socialStore.getState()
  const raided = { ...s.raided, [`${friendId}:${index}`]: now }
  if (rand() < 0.15) {
    const loss = Math.min(s.coins, 10)
    update({ raided, coins: s.coins - loss, log: logLine(s, `去 ${friendName} 家偷菜被狗咬了，掉了 ${loss} 金币`) })
    return { ok: false, text: `汪汪！被 ${friendName} 家的狗咬了，-${loss} 金币` }
  }
  const n = 1 + Math.floor(rand() * 2)
  update({ raided, barn: { ...s.barn, [plot.crop]: (s.barn[plot.crop] ?? 0) + n }, ...gain(s, 1), log: logLine(s, `你偷了 ${friendName} 的 ${n} 个${CROPS[plot.crop].name}`) })
  return { ok: true, text: `偷到 ${n} 个${CROPS[plot.crop].name}`, exp: 1 }
}

export function helpFriend(friendName: string): Result {
  const s = socialStore.getState()
  update({ ...gain(s, 2), log: logLine(s, `你帮 ${friendName} 打理了农场`) })
  return { ok: true, text: '帮忙成功', exp: 2 }
}

/* ---------- 抢车位 ---------- */

export const CARS = ['红色小跑车', '银色轿车', '黄色甲壳虫', '蓝色敞篷'] as const
export function park(spot: number, car: string): string | null {
  const s = socialStore.getState()
  if (s.parked.some((p) => p.spot === spot)) return '这个车位已经有车了。'
  if (s.parked.some((p) => p.car === car)) return `${car}已经停在别处了。`
  update({ parked: [...s.parked, { spot, since: Date.now(), car }], parks: s.parks + 1 })
  return null
}
export function collect(spot: number): number {
  const s = socialStore.getState()
  const car = s.parked.find((p) => p.spot === spot)
  if (!car) return 0
  const minutes = Math.min(60, (Date.now() - car.since) / 60_000)
  const coins = Math.round(minutes * PARK_RATE_PER_MIN)
  update({ parked: s.parked.filter((p) => p.spot !== spot), coins: s.coins + coins })
  return coins
}

/* ---------- Qzone ---------- */

export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
export function signIn(): boolean {
  const s = socialStore.getState()
  const t = today()
  if (s.signins.includes(t)) return false
  update({ signins: [...s.signins, t].slice(-62), coins: s.coins + 5 })
  return true
}
export function postShuo(text: string): void {
  const s = socialStore.getState()
  update({ shuoshuo: [{ id: `s${Date.now()}`, text, at: Date.now(), likes: 0, liked: false, comments: [] }, ...s.shuoshuo].slice(0, 50) })
}
export function toggleLike(id: string): void {
  const s = socialStore.getState()
  update({ liked: { ...s.liked, [id]: !s.liked[id] } })
}

export function addComment(id: string, name: string, text: string): void {
  const s = socialStore.getState()
  update({ feedComments: { ...s.feedComments, [id]: [...(s.feedComments[id] ?? []), { name, text }].slice(-30) } })
}

/** Spots per lot; spot ids are lot * SPOTS + slot. */
export const SPOTS = 4
export const TICKET_REWARD = 30
export const TICKET_COOLDOWN_MS = 5 * 60_000
export function ticket(slot: number): number {
  const s = socialStore.getState()
  update({ ticketed: { ...s.ticketed, [slot]: Date.now() }, coins: s.coins + TICKET_REWARD })
  return TICKET_REWARD
}
