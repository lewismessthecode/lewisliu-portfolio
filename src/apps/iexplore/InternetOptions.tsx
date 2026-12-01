import { useState } from 'react'
import { useOs, useSettings, type AppProps } from '../../os/kernel'

/** Tools ▸ Internet 选项: choose what the Home button (and new windows) show. */
export default function InternetOptions({ win }: AppProps) {
  const os = useOs()
  const homePage = useSettings((s) => s.homePage)
  const [draft, setDraft] = useState(homePage)
  return (
    <div className="dlg" style={{ width: 380 }}>
      <fieldset>
        <legend>主页</legend>
        <p>可以更改主页。</p>
        <label className="radio" style={{ display: 'flex' }}>
          <input type="radio" checked={draft === 'lewis://google'} onChange={() => setDraft('lewis://google')} />
          <span>Lewis Search（Google 风格搜索页）</span>
        </label>
        <label className="radio" style={{ display: 'flex' }}>
          <input type="radio" checked={draft === 'lewis://home'} onChange={() => setDraft('lewis://home')} />
          <span>Lewis Liu 的个人主页（作品集）</span>
        </label>
        <p style={{ marginTop: 8 }}>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              setDraft('lewis://home')
            }}
          >
            使用当前页
          </a>
        </p>
      </fieldset>
      <div className="dlg-actions">
        <button
          type="button"
          className="btn default"
          onClick={() => {
            os.settings.setState({ homePage: draft })
            os.wm.close(win.id)
          }}
        >
          OK
        </button>
        <button type="button" className="btn" onClick={() => os.wm.close(win.id)}>
          Cancel
        </button>
      </div>
    </div>
  )
}
