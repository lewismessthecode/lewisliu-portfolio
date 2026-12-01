import { useState, type ReactNode } from 'react'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import './calculator.css'

const OPS = { '+': (a: number, b: number) => a + b, '-': (a: number, b: number) => a - b, '*': (a: number, b: number) => a * b, '/': (a: number, b: number) => (b === 0 ? NaN : a / b) } as const
type Op = keyof typeof OPS | '=' | '%' | 'sqrt' | '1/x'

function format(n: number): string {
  if (!Number.isFinite(n)) return 'Cannot divide by zero.'
  const abs = Math.abs(n)
  if (abs !== 0 && (abs >= 1e16 || abs < 1e-9)) return n.toExponential(10).replace(/\.?0+e/, 'e')
  return String(Number(n.toPrecision(16)))
}

/** Win2000 Calculator, standard view. */
export default function Calculator({ win }: AppProps) {
  const os = useOs()
  const [display, setDisplay] = useState('0')
  const [acc, setAcc] = useState<number | null>(null)
  const [pending, setPending] = useState<Op | null>(null)
  const [fresh, setFresh] = useState(true)
  const [memory, setMemory] = useState(0)
  const [error, setError] = useState(false)

  const value = () => Number(display) || 0

  const typeDigit = (d: string) => {
    setError(false)
    if (fresh || error) {
      setDisplay(d === '.' ? '0.' : d)
      setFresh(false)
      return
    }
    if (d === '.' && display.includes('.')) return
    if (display.replace(/[-.]/g, '').length >= 16) return
    setDisplay(display === '0' && d !== '.' ? d : display + d)
  }

  const compute = (a: number, b: number, op: Op): number => {
    if (op === '%') return (a * b) / 100
    if (op === 'sqrt') return Math.sqrt(b)
    if (op === '1/x') return 1 / b
    if (op === '=') return b
    return OPS[op](a, b)
  }

  const apply = (op: Op) => {
    setError(false)
    const b = value()
    let next = b
    if (op === 'sqrt' || op === '1/x') {
      next = compute(0, b, op)
      if (Number.isNaN(next)) setError(true)
      setDisplay(format(next))
      setFresh(true)
      return
    }
    if (pending && acc !== null && !fresh) {
      next = compute(acc, b, pending)
      if (Number.isNaN(next)) setError(true)
      setDisplay(format(next))
    }
    if (op === '=') {
      setAcc(null)
      setPending(null)
    } else {
      setAcc(next)
      setPending(op)
    }
    setFresh(true)
  }

  const clear = (kind: 'c' | 'ce') => {
    setError(false)
    setDisplay('0')
    setFresh(true)
    if (kind === 'c') {
      setAcc(null)
      setPending(null)
    }
  }

  const Key = ({ children, onPress, wide, tone }: { readonly children: ReactNode; readonly onPress: () => void; readonly wide?: boolean; readonly tone?: 'mem' | 'op' | 'eq' }) => (
    <button type="button" className={`calc-key${wide ? ' is-wide' : ''}${tone ? ` tone-${tone}` : ''}`} onClick={onPress}>
      {children}
    </button>
  )

  return (
    <div className="calc" onKeyDown={(e) => {
      if (/^[0-9.]$/.test(e.key)) typeDigit(e.key)
      else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') apply(e.key)
      else if (e.key === 'Enter' || e.key === '=') apply('=')
      else if (e.key === 'Backspace') setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'))
      else if (e.key === 'Escape') clear('c')
      else return
      e.preventDefault()
    }}>
      <MenuBar
        menus={[
          { label: '&Edit', items: [{ label: '&Copy', shortcut: 'Ctrl+C', onSelect: () => void navigator.clipboard?.writeText(display) }, { label: '&Paste', shortcut: 'Ctrl+V', disabled: true }] },
          { label: '&View', items: [{ label: '&Standard', radio: true, checked: true }, { label: '&Scientific', disabled: true }, { label: '&Digit grouping', checked: true, disabled: true }] },
          { label: '&Help', items: [{ label: '&About Calculator', onSelect: () => void os.msgBox({ title: 'About Calculator', icon: 'info', text: 'Calculator for Lewis 2000\nVersion 5.0' }) }, 'sep', { label: 'E&xit', onSelect: () => os.wm.close(win.id) }] },
        ]}
      />
      <div className="calc-body">
        <output className="calc-display" aria-live="polite">
          {error ? 'Cannot divide by zero.' : display}
          {pending && !fresh ? '' : ''}
        </output>
        <div className="calc-memory" role="group" aria-label="Memory">
          <button type="button" disabled={!memory} onClick={() => setDisplay(format(memory))}>MC</button>
          <button type="button" disabled={!memory} onClick={() => setDisplay(format(memory))}>MR</button>
          <button type="button" onClick={() => setMemory(value())}>MS</button>
          <button type="button" onClick={() => setMemory(memory + value())}>M+</button>
        </div>
        <div className="calc-grid">
          <Key tone="mem" onPress={() => setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'))}>Backspace</Key>
          <Key tone="mem" onPress={() => clear('ce')}>CE</Key>
          <Key tone="mem" onPress={() => clear('c')}>C</Key>
          <Key tone="op" onPress={() => apply('=')}>=</Key>

          <Key onPress={() => apply('sqrt')}>sqrt</Key>
          <Key onPress={() => typeDigit('7')}>7</Key>
          <Key onPress={() => typeDigit('8')}>8</Key>
          <Key onPress={() => typeDigit('9')}>9</Key>
          <Key tone="op" onPress={() => apply('/')}>/</Key>

          <Key onPress={() => apply('%')}>%</Key>
          <Key onPress={() => typeDigit('4')}>4</Key>
          <Key onPress={() => typeDigit('5')}>5</Key>
          <Key onPress={() => typeDigit('6')}>6</Key>
          <Key tone="op" onPress={() => apply('*')}>*</Key>

          <Key onPress={() => apply('1/x')}>1/x</Key>
          <Key onPress={() => typeDigit('1')}>1</Key>
          <Key onPress={() => typeDigit('2')}>2</Key>
          <Key onPress={() => typeDigit('3')}>3</Key>
          <Key tone="op" onPress={() => apply('-')}>-</Key>

          <Key onPress={() => setDisplay((d) => (d.startsWith('-') ? d.slice(1) : `-${d}`))}>+/-</Key>
          <Key onPress={() => typeDigit('0')}>0</Key>
          <Key onPress={() => typeDigit('.')}>.</Key>
          <Key tone="eq" onPress={() => apply('+')}>+</Key>
        </div>
      </div>
    </div>
  )
}
