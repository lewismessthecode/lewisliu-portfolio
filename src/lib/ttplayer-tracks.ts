export type Track = { readonly url: string; readonly title: string; readonly artist: string }

export type TTTrackItem = {
  readonly title: string
  readonly titleEn?: string
  readonly artist: string
  readonly artistEn?: string
  readonly era?: string
  readonly url?: string
  readonly youtubeId?: string
}

export type PlayMode = 'shuffle' | 'list' | 'single'

export const TTPLAYER_PRESET_SONGS: readonly TTTrackItem[] = [
  { title: '晴天', titleEn: 'Sunny Day', artist: '周杰伦', artistEn: 'Jay Chou', era: '2003 华语', youtubeId: 'DYptgVvkVLQ' },
  { title: '江南', titleEn: 'River South', artist: '林俊杰', artistEn: 'JJ Lin', era: '2004 华语', youtubeId: 'QUNcX9Z3Mqo' },
  { title: '遇见', titleEn: 'Encounter', artist: '孙燕姿', artistEn: 'Stefanie Sun', era: '2003 华语', youtubeId: 'WObbdwgB41c' },
  { title: '倔强', titleEn: 'Persistence', artist: '五月天', artistEn: 'Mayday', era: '2004 华语', youtubeId: 'w_OfGctVLdE' },
  { title: 'In The End', titleEn: 'In The End', artist: 'Linkin Park', artistEn: 'Linkin Park', era: '2000 欧美', youtubeId: 'eVTXPUF4Oz4' },
  { title: 'Complicated', titleEn: 'Complicated', artist: '艾薇儿', artistEn: 'Avril Lavigne', era: '2002 欧美', youtubeId: '5NPBIwQyPWE' },
  { title: 'I Want It That Way', titleEn: 'I Want It That Way', artist: '后街男孩', artistEn: 'Backstreet Boys', era: '1999 欧美', youtubeId: '4fndeDfaWCg' },
  { title: 'Yellow', titleEn: 'Yellow', artist: 'Coldplay', artistEn: 'Coldplay', era: '2000 欧美', youtubeId: 'yKNxeF4KMsY' },
  { title: 'My Love', titleEn: 'My Love', artist: '西城男孩', artistEn: 'Westlife', era: '2000 欧美', youtubeId: 'JrzW7EpmhkA' },
  { title: '黑色毛衣', titleEn: 'Black Sweater', artist: '周杰伦', artistEn: 'Jay Chou', era: '2005 华语', youtubeId: 'bX33UI9ZPLk' },
  { title: '素颜', titleEn: 'Unadorned', artist: '许嵩 & 何曼婷', artistEn: 'Vae Xu & He Manting', era: '2010 华语', youtubeId: 'GUlunLAoPGo' },
  { title: '有点甜', titleEn: 'A Bit Sweet', artist: '汪苏泷 & BY2', artistEn: 'Silence Wang & BY2', era: '2012 华语', youtubeId: 'OtEJ6LGCW-U' },
  { title: '唯一', titleEn: 'The One and Only', artist: '王力宏', artistEn: 'Leehom Wang', era: '2001 华语', youtubeId: 'P7Qv4AV_StM' },
  { title: '十年', titleEn: 'Ten Years', artist: '陈奕迅', artistEn: 'Eason Chan', era: '2003 华语', youtubeId: 'uUMWzBqfdy4' },
  { title: '吻别', titleEn: 'Goodbye Kiss', artist: '张学友', artistEn: 'Jacky Cheung', era: '90s 华语', youtubeId: 'ZRCr3sqePzg' },
  { title: '坏女孩', titleEn: 'Bad Girl', artist: '徐良 & 小凌', artistEn: 'Xu Liang & Xiao Ling', era: '2010 华语', youtubeId: 'xKfBknbOsz0' },
  { title: '季候风', titleEn: 'Monsoon', artist: '王菲', artistEn: 'Faye Wong', era: '90s 华语', youtubeId: '19pyJo0mP34' },
] as const

export function filenameForTrack(song: TTTrackItem): string {
  return `${song.artist} - ${song.title}`.toLowerCase().replace(/[\s\-_.]/g, '')
}

export function buildMergedPlaylist(tracks: readonly Track[], localFiles: readonly Track[]): readonly TTTrackItem[] {
  const allFiles = [...localFiles, ...tracks]
  const requested: TTTrackItem[] = TTPLAYER_PRESET_SONGS.map((song) => {
    const match = allFiles.find(
      (file) =>
        filenameForTrack(file).includes(filenameForTrack(song)) ||
        (file.title.includes(song.title) && (!file.artist || file.artist.includes(song.artist))),
    )
    return { ...song, url: match?.url }
  })
  const extras: TTTrackItem[] = allFiles.filter((file) => !requested.some((song) => song.url === file.url))
  return [...requested, ...extras]
}

export function pickNextTrackIndex(
  currentIndex: number,
  length: number,
  playMode: PlayMode,
  playedHistory: readonly number[] = [],
  randomFn: () => number = Math.random,
): number {
  if (length <= 0) return 0
  if (length === 1 || playMode === 'single') return currentIndex
  if (playMode === 'list') return (currentIndex + 1) % length

  const visited = new Set(playedHistory)
  visited.add(currentIndex)
  let candidates: number[] = []
  for (let i = 0; i < length; i += 1) {
    if (!visited.has(i)) candidates.push(i)
  }
  if (candidates.length === 0) {
    candidates = []
    for (let i = 0; i < length; i += 1) {
      if (i !== currentIndex) candidates.push(i)
    }
  }
  return candidates[Math.floor(randomFn() * candidates.length)] ?? (currentIndex + 1) % length
}

export function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

/** Public state + controls of the TTPlayer audio engine. */
export interface PlayerState {
  readonly playlist: readonly TTTrackItem[]
  readonly selectedIndex: number
  readonly currentTrack: TTTrackItem | undefined
  readonly playing: boolean
  readonly paused: boolean
  readonly buffering: boolean
  readonly time: number
  readonly duration: number
  readonly volume: number
  readonly playMode: PlayMode
  readonly error: string
  readonly togglePlay: () => void
  readonly stop: () => void
  readonly prev: () => void
  readonly next: () => void
  readonly selectTrack: (index: number, autoplay?: boolean) => void
  readonly seek: (seconds: number) => void
  readonly setVolume: (volume: number) => void
  readonly cyclePlayMode: () => void
  readonly importFiles: (files: FileList | null) => void
}
