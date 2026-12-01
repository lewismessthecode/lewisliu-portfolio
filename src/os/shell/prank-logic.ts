/** Pure logic for the 2000s popup-storm prank (no React, no styles) so it can be unit tested. */

export interface PrankBox {
  readonly id: number
  readonly kind: 'error' | 'warn' | 'download' | 'ad'
  readonly title: string
  readonly text: string
  readonly x: number
  readonly y: number
}

export const MESSAGES: ReadonlyArray<{ icon: 'error' | 'warning' | 'info'; title: string; text: string }> = [
  { icon: 'error', title: '严重错误', text: '内存不足，无法完成操作。\n请关闭一些程序后重试。' },
  { icon: 'error', title: 'Illegal Operation', text: 'This program has performed an illegal operation and will be shut down.\n\nIf the problem persists, contact the program vendor.' },
  { icon: 'error', title: 'VBRUN300.DLL', text: "Required file 'VBRUN300.DLL' not found.\n\nRun SETUP again to install the missing component." },
  { icon: 'warning', title: 'Warning', text: 'Your computer may be infected!\n\n3,692 files were corrupted. Click OK to clean them now.' },
  { icon: 'error', title: 'CWIN98', text: 'Fatal exception 0E has occurred at 0028:C0011E36 in VXD VMM(01) +\n00010E36.' },
  { icon: 'warning', title: 'Explorer', text: 'Windows Explorer has stopped responding.\n\nClick End Now to close it.' },
  { icon: 'info', title: 'Message from webpage', text: '恭喜您中奖！您是本网站第 1,998,375 位访客。\n请立即点击领取 QQ 会员一年。' },
  { icon: 'warning', title: '磁盘空间不足', text: '驱动器 C: 的磁盘空间不足。\n请删除一些不需要的文件。' },
  { icon: 'error', title: 'IEXPLORE.EXE', text: 'IEXPLORE.EXE has caused an error in KERNEL32.DLL.\nIEXPLORE.EXE will now close.' },
  { icon: 'warning', title: 'ActiveX Control', text: 'Your current security settings prohibit running ActiveX controls on this page.' },
  { icon: 'info', title: 'QQ', text: '你有 998 条消息未读。\n其中 997 条来自「难友」。' },
  { icon: 'error', title: 'MSGSRV32', text: 'MSGSRV32 caused a General Protection Fault in module <unknown>.' },
  { icon: 'warning', title: 'Run a DLL as an App', text: 'RUNDLL32 caused a general protection fault in module KERNEL32.DLL at 0004:00000е63.' },
  { icon: 'info', title: 'Windows Update', text: '正在安装更新（共 1,998 项）…\n剩余时间：约 24 小时。' },
  { icon: 'error', title: 'Out of memory', text: 'Not enough memory to open this window.\nQuit one or more programs, and then try again.' },
  { icon: 'warning', title: '开着 68 个窗口', text: '您的电脑似乎有点慢。\n不如关掉几个窗口？' },
]

/** Deterministic staggered layout, cascading down-right and wrapping inside the desk. */
export function staggerLayout(count: number, desk: { w: number; h: number }, size = { w: 300, h: 120 }): Array<{ x: number; y: number }> {
  const step = Math.min(22, Math.floor((desk.w - size.w) / count))
  return Array.from({ length: count }, (_, i) => {
    const col = Math.floor((i * 2) / 9) // wrap every ~9 boxes
    const row = i % 9
    return {
      x: Math.min(desk.w - size.w, 24 + col * 170 + step * (i % 6)),
      y: Math.min(desk.h - size.h - 40, 20 + row * 34 + col * 12),
    }
  })
}

export function makeBoxes(count: number, desk: { w: number; h: number }, seed = 1997): PrankBox[] {
  const layout = staggerLayout(count, desk)
  return layout.map((p, i) => {
    const m = MESSAGES[(seed + i * 7) % MESSAGES.length]
    return { id: i + 1, kind: i % 9 === 8 ? 'download' : 'error', title: m.title, text: m.text, x: p.x, y: p.y }
  })
}

/** What a click means: dismiss one box; at the third click, hand over the way out. */
export function clickStage(clicks: number): 'dismiss' | 'reveal' | 'exit' {
  if (clicks < 2) return 'dismiss'
  if (clicks === 2) return 'reveal'
  return 'exit'
}

export const PRANK_MESSAGES = MESSAGES
