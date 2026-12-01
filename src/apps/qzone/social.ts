import { createStore } from 'zustand/vanilla'

/** Shared Qzone economy: coins, farm plots and parking spots (persisted locally). */
export interface Plot {
  crop: 'wheat' | 'carrot' | 'tomato' | null
  plantedAt: number
  wateredAt: number
  stolen: boolean
}
export interface ParkedCar {
  spot: number
  since: number
  car: string
}
export interface SocialState {
  coins: number
  plots: Plot[]
  parked: ParkedCar[]
  guestbook: Array<{ id: string; name: string; text: string; at: number }>
  /** Harvests and parkings so far (shown on the Qzone profile). */
  harvests: number
  parks: number
}

const KEY = 'l98.qzone.social'
export const PLOTS = 12
export const SEED_COST = 10
export const HARVEST_VALUE = 34
export const PARK_RATE_PER_MIN = 12

const emptyPlots = (): Plot[] => Array.from({ length: PLOTS }, () => ({ crop: null, plantedAt: 0, wateredAt: 0, stolen: false }))

function load(): SocialState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<SocialState>
    return {
      coins: saved.coins ?? 120,
      plots: saved.plots?.length === PLOTS ? saved.plots : emptyPlots(),
      parked: saved.parked ?? [],
      guestbook: saved.guestbook ?? [
        { id: 'g1', name: '星空女神', text: '来踩踩～互踩哦 /微笑', at: Date.now() - 86400_000 },
        { id: 'g2', name: '木兰的少女心', text: '你的农场什么时候熟啊，晚上去偷 /调皮', at: Date.now() - 3600_000 },
      ],
      harvests: saved.harvests ?? 0,
      parks: saved.parks ?? 0,
    }
  } catch {
    return { coins: 120, plots: emptyPlots(), parked: [], guestbook: [], harvests: 0, parks: 0 }
  }
}

export const socialStore = createStore<SocialState>(() => (typeof localStorage === 'undefined' ? { coins: 120, plots: emptyPlots(), parked: [], guestbook: [], harvests: 0, parks: 0 } : load()))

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

/** Growth: ripe after 45s, 25s if watered; returns 0..1 progress. */
export const GROW_MS = 45_000
export const WATERED_MS = 25_000
export function growth(plot: Plot, now: number): number {
  if (!plot.crop) return 0
  const span = plot.wateredAt > plot.plantedAt ? WATERED_MS : GROW_MS
  return Math.max(0, Math.min(1, (now - plot.plantedAt) / span))
}
export const isRipe = (plot: Plot, now: number) => Boolean(plot.crop) && growth(plot, now) >= 1

export function plant(index: number): string | null {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot || plot.crop) return '这块地已经种上东西了。'
  if (s.coins < SEED_COST) return '金币不足，去抢车位赚点吧。'
  const crops = ['wheat', 'carrot', 'tomato'] as const
  const plots = s.plots.slice()
  plots[index] = { crop: crops[Math.floor(Math.random() * crops.length)], plantedAt: Date.now(), wateredAt: 0, stolen: false }
  update({ plots, coins: s.coins - SEED_COST })
  return null
}

export function water(index: number): void {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot?.crop) return
  const plots = s.plots.slice()
  plots[index] = { ...plot, wateredAt: Date.now() }
  update({ plots })
}

export function harvest(index: number): number {
  const s = socialStore.getState()
  const plot = s.plots[index]
  const now = Date.now()
  if (!plot || !isRipe(plot, now)) return 0
  const plots = s.plots.slice()
  plots[index] = { crop: null, plantedAt: 0, wateredAt: 0, stolen: false }
  const gain = plot.stolen ? HARVEST_VALUE / 2 : HARVEST_VALUE
  update({ plots, coins: s.coins + gain, harvests: s.harvests + 1 })
  return gain
}

export function steal(index: number): string | null {
  const s = socialStore.getState()
  const plot = s.plots[index]
  if (!plot?.crop || !isRipe(plot, Date.now())) return '这块地还没熟，主人会生气的。'
  if (plot.stolen) return '已经被人偷过了。'
  const plots = s.plots.slice()
  plots[index] = { ...plot, stolen: true }
  update({ plots, coins: s.coins + Math.round(HARVEST_VALUE / 2) })
  return null
}

export const CARS = ['红色小跑车', '银色轿车', '黄色甲壳虫', '蓝色敞篷'] as const
export function park(spot: number, car: string): string | null {
  const s = socialStore.getState()
  if (s.parked.some((p) => p.spot === spot)) return '这个车位已经有车了。'
  update({ parked: [...s.parked, { spot, since: Date.now(), car }], parks: s.parks + 1 })
  return null
}
export function collect(spot: number): number {
  const s = socialStore.getState()
  const car = s.parked.find((p) => p.spot === spot)
  if (!car) return 0
  const minutes = Math.min(60, (Date.now() - car.since) / 60_000)
  const gain = Math.round(minutes * PARK_RATE_PER_MIN)
  update({ parked: s.parked.filter((p) => p.spot !== spot), coins: s.coins + gain })
  return gain
}
