import { useEffect, useRef } from 'react'
import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps, type MsgBoxOptions } from '../../os/kernel'

export default function MsgBox({ win }: AppProps) {
  const { wm } = useOs()
  const props = win.props as unknown as MsgBoxOptions & { token: string }
  const buttons = props.buttons ?? ['OK']
  const first = useRef<HTMLButtonElement>(null)
  const answered = useRef(false)

  const answer = (value: string) => {
    if (answered.current) return
    answered.current = true
    ;(window as unknown as { __l98Resolve?: (t: string, a: string) => void }).__l98Resolve?.(props.token, value)
    wm.close(win.id)
  }

  useEffect(() => {
    first.current?.focus()
    // Closing with the caption X counts as the last button (Cancel / No / OK).
    return () => {
      if (!answered.current) (window as unknown as { __l98Resolve?: (t: string, a: string) => void }).__l98Resolve?.(props.token, buttons[buttons.length - 1])
    }
  }, [])

  return (
    <div className="dlg msgbox" onKeyDown={(event) => event.key === 'Escape' && answer(buttons[buttons.length - 1])}>
      <div className="dlg-row" style={{ alignItems: 'flex-start', gap: 14, padding: '4px 4px 6px' }}>
        {props.icon && <img src={iconSrc(props.icon, 32)} width={32} height={32} alt="" />}
        <p style={{ whiteSpace: 'pre-wrap', maxWidth: 360, paddingTop: props.icon ? 9 : 0, userSelect: 'text' }}>{props.text}</p>
      </div>
      <div className="dlg-actions center">
        {buttons.map((label, index) => (
          <button key={label} ref={index === 0 ? first : undefined} type="button" className={`btn${index === 0 ? ' default' : ''}`} onClick={() => answer(label)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
