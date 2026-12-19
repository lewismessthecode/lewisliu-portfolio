import type { Os } from '../../os/kernel'

/** Program names understood by Start ▸ Run… and the DOS "START" command. */
export const PROGRAMS: Record<string, string> = {
  notepad: 'notepad',
  command: 'dos',
  cmd: 'dos',
  dos: 'dos',
  iexplore: 'iexplore',
  explorer: 'explorer',
  winmine: 'minesweeper',
  minesweeper: 'minesweeper',
  snake: 'snake',
  blocks: 'blocks',
  sol: 'solitaire',
  solitaire: 'solitaire',
  qq: 'qq',
  qzone: 'qzone',
  farm: 'farm',
  mole: 'mole',
  parking: 'parking',
  ttplayer: 'ttplayer',
  wordpad: 'wordpad',
  calc: 'calculator',
  calculator: 'calculator',
  mspaint: 'paint',
  paint: 'paint',
  write: 'wordpad',
  control: 'control',
  desk: 'display',
  'desk.cpl': 'display',
  sysdm: 'sysprops',
  'sysdm.cpl': 'sysprops',
  timedate: 'datetime',
  'timedate.cpl': 'datetime',
  winver: 'sysprops',
  msinfo32: 'sysprops',
}

/** Resolve a Run-box style command; returns false when nothing matched. */
export function resolveCommand(os: Os, input: string): boolean {
  const cmd = input.trim()
  const lower = cmd.toLowerCase().replace(/\.(exe|com)$/, '')
  if (/^(https?:\/\/|www\.)/i.test(cmd)) {
    os.launch('iexplore', { props: { url: cmd.startsWith('www.') ? `http://${cmd}` : cmd, nonce: Date.now() } })
    return true
  }
  if (PROGRAMS[lower]) {
    os.launch(PROGRAMS[lower], lower === 'explorer' ? { props: { path: 'C:\\' } } : undefined)
    return true
  }
  if (/^[a-z]:/i.test(cmd) || cmd.startsWith('\\')) {
    if (!os.fs.exists(cmd)) return false
    os.openPath(cmd)
    return true
  }
  return false
}
