import { createContext, useContext } from 'react'
import type { PlayerState } from '../lib/ttplayer-tracks'

/** The TTPlayer audio engine lives at the OS root so music keeps playing with the window closed. */
export const PlayerContext = createContext<PlayerState | null>(null)

export function usePlayer(): PlayerState {
  const player = useContext(PlayerContext)
  if (!player) throw new Error('usePlayer outside PlayerContext')
  return player
}
