import { useEffect, useMemo, useRef, useState } from 'react'
import { iconSrc } from '../icons/icons'
import { useOs } from '../kernel'
import { usePlayer } from '../player'
import '../theme/prank.css'
import { clickStage, makeBoxes, type PrankBox } from './prank-logic'

export default function Prank({ onExit }: { readonly onExit: () => void }) {
  const os = useOs()
  const player = usePlayer()
  const [boxes, setBoxes] = useState<PrankBox[]>([])
  const [clicks, setClicks] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [dodged, setDodged] = useState<string | null>(null)
  const [taskLen, setTaskLen] = useState(0)
  const desk = os.wm.getState().desk
  const initial = useMemo(() => makeBoxes(25, desk), [desk])
  const lastChime = useRef(0)

  // Boxes appear in quick bursts, then the fake taskbar fills up.
  useEffect(() => {
    if (player.playing) player.togglePlay()
    let i = 0
    const id = window.setInterval(() => {
      i++
      setBoxes(initial.slice(0, i))
      setTaskLen(Math.min(24, Math.ceil(i / 2)))
      if (i % 5 === 0 && Date.now() - lastChime.current > 1600) {
        lastChime.current = Date.now()
        os.sound('error')
      }
      if (i >= initial.length) window.clearInterval(id)
    }, 120)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial])

  const finish = () => {
    os.settings.setState({ prank: false })
    onExit()
  }

  const dismiss = () => {
    if (revealed) return
    const stage = clickStage(clicks)
    if (stage === 'reveal') {
      setRevealed(true)
      setClicks(clicks + 1)
      os.sound('ding')
      return
    }
    setClicks(clicks + 1)
    setBoxes((b) => (b.length > 1 ? b.slice(0, -1) : b))
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (revealed) finish()
        else dismiss()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // The top box hops away from the cursor.
  const onMove = (e: React.PointerEvent) => {
    if (revealed || !boxes.length) return
    const top = boxes[boxes.length - 1]
    const dx = e.clientX - (top.x + 150)
    const dy = e.clientY - (top.y + 40)
    if (Math.hypot(dx, dy) < 140) setDodged(`${Math.sign(dx || 1) * 70},${Math.sign(dy || 1) * 40}`)
    else if (dodged) setDodged(null)
  }

  const top = boxes[boxes.length - 1]

  return (
    <div className="prank" onPointerMove={onMove} role="presentation">
      {boxes.map((box, i) => {
        const isTop = i === boxes.length - 1
        const reveal = isTop && revealed
        return (
          <div
            key={box.id}
            className={`window prank-box${reveal ? ' is-reveal' : ''}`}
            style={{
              left: box.x,
              top: box.y,
              zIndex: 10 + i,
              transform: isTop && dodged ? `translate(${dodged.split(',')[0]}px, ${dodged.split(',')[1]}px)` : undefined,
            }}
            role="alertdialog"
            aria-label={box.title}
          >
            <div className="title-bar">
              <span className="title-bar-text">{reveal ? '😄 一个小小的恶作剧' : box.title}</span>
              <div className="title-bar-controls">
                <button type="button" className="cap-btn cap-close" aria-label="Close" onClick={() => (reveal ? finish() : dismiss())} />
              </div>
            </div>
            <div className="prank-body">
              {reveal ? (
                <>
                  <p className="prank-reveal-text">
                    这是 Lewis 1997 年出生、2000 年代长大的一个玩笑 😄
                    <br />
                    你的电脑其实没事。点下面这个按钮，它就再也不会出现了。
                  </p>
                  <div className="prank-actions">
                    <button type="button" className="btn prank-exit" onClick={finish} autoFocus>
                      关掉这个恶作剧
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <img src={iconSrc(box.kind === 'download' ? 'download' : 'error', 32)} width={32} height={32} alt="" />
                  <div className="prank-text">
                    <p>{box.text}</p>
                    {box.kind === 'download' && (
                      <div className="prank-progress progress">
                        <i style={{ width: '97%' }} />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
            {!reveal && (
              <div className="prank-actions">
                <button type="button" className="btn default" onClick={dismiss}>
                  确定
                </button>
                <button type="button" className="btn" disabled>
                  取消
                </button>
              </div>
            )}
          </div>
        )
      })}
      <div className="prank-taskbar" aria-hidden="true">
        <span className="prank-start">Start</span>
        {Array.from({ length: taskLen }, (_, i) => (
          <span key={i} className="prank-task">
            奔腾 III 处理器
          </span>
        ))}
      </div>
      {top && !revealed && (
        <p className="prank-hint">
          （小提示：多点几次“确定”）<button type="button" onClick={finish}>不想玩了？</button>
        </p>
      )}
      <span className="sr-only" aria-live="polite">{`${boxes.length} dialogs`}</span>
    </div>
  )
}
