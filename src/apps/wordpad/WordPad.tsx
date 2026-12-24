import { useState, type MouseEvent } from 'react'
import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import './wordpad.css'

type Lang = 'en' | 'zh'
const PDF: Record<Lang, string> = { en: '/resume/lewis-liu-resume-en.pdf', zh: '/resume/lewis-liu-resume-zh.pdf' }

/** WordPad-style viewer for the bilingual résumé. */
export default function WordPad({ win }: AppProps) {
  const os = useOs()
  const [lang, setLang] = useState<Lang>('en')
  const [zoom, setZoom] = useState(100)

  const switchLang = (next: Lang) => {
    setLang(next)
    os.wm.setTitle(win.id, `${next === 'en' ? 'Resume.doc' : '简历.doc'} - WordPad`)
  }

  const onDocClick = (event: MouseEvent) => {
    const href = (event.target as Element).closest('a')?.getAttribute('href')
    if (href === 'resume.en.html' || href === 'resume.zh.html') {
      event.preventDefault()
      switchLang(href === 'resume.zh.html' ? 'zh' : 'en')
    }
  }

  const download = () => {
    const a = document.createElement('a')
    a.href = PDF[lang]
    a.download = ''
    a.click()
  }

  return (
    <div className="wordpad">
      <MenuBar
        menus={[
          { label: '&File', items: [{ label: 'Save as &PDF...', onSelect: download }, { label: '&Print...', shortcut: 'Ctrl+P', onSelect: () => window.open(PDF[lang], '_blank', 'noopener') }, 'sep', { label: 'E&xit', onSelect: () => os.wm.close(win.id) }] },
          { label: '&View', items: [{ label: '&Zoom In', onSelect: () => setZoom((z) => Math.min(150, z + 10)) }, { label: 'Zoom &Out', onSelect: () => setZoom((z) => Math.max(70, z - 10)) }, { label: '&Normal', checked: zoom === 100, onSelect: () => setZoom(100) }] },
          { label: '&Language', items: [{ label: '&English', radio: true, checked: lang === 'en', onSelect: () => switchLang('en') }, { label: '&中文', radio: true, checked: lang === 'zh', onSelect: () => switchLang('zh') }] },
          { label: '&Help', items: [{ label: '&About WordPad', onSelect: () => void os.msgBox({ title: 'About WordPad', icon: 'info', text: 'Lewis 2000 WordPad\nVersion 5.0\n\nThis product is licensed to Lewis Liu.' }) }] },
        ]}
      />
      <div className="toolbar wp-toolbar">
        <div className="toolbar-grip" />
        <button type="button" className="tool-btn" title="Save as PDF" onClick={download}>
          <img src={iconSrc('floppy', 16)} width={16} height={16} alt="" />
        </button>
        <button type="button" className="tool-btn" title="Print" onClick={() => window.open(PDF[lang], '_blank', 'noopener')}>
          <img src={iconSrc('tb-print', 16)} width={16} height={16} alt="" />
        </button>
        <div className="toolbar-sep" />
        <button type="button" className={`tool-btn wp-lang${lang === 'en' ? ' is-pressed' : ''}`} aria-pressed={lang === 'en'} onClick={() => switchLang('en')}>
          English
        </button>
        <button type="button" className={`tool-btn wp-lang${lang === 'zh' ? ' is-pressed' : ''}`} aria-pressed={lang === 'zh'} onClick={() => switchLang('zh')}>
          中文
        </button>
        <div className="toolbar-sep" />
        <select aria-label="Zoom" value={zoom} onChange={(event) => setZoom(Number(event.target.value))}>
          {[70, 80, 90, 100, 110, 125, 150].map((z) => (
            <option key={z} value={z}>
              {z}%
            </option>
          ))}
        </select>
      </div>
      <div className="wp-ruler" aria-hidden="true" />
      <div className="wp-page-wrap sunken">
        <article
          className="wp-page"
          lang={lang === 'en' ? 'en' : 'zh-CN'}
          style={{ zoom: zoom / 100 }}
          onClick={onDocClick}
          dangerouslySetInnerHTML={{ __html: os.resumePages[lang] }}
        />
      </div>
      <div className="status-bar">
        <span>For Help, press F1</span>
        <span style={{ width: 60 }}>NUM</span>
      </div>
    </div>
  )
}
