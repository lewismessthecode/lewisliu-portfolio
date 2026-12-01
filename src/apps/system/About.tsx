import { useOs, type AppProps } from '../../os/kernel'
import './about.css'

/** Help ▸ About Lewis 2000 (winver), matching the Win2000 reference. */
export default function About({ win }: AppProps) {
  const os = useOs()
  return (
    <div className="about-win">
      <div className="about-banner">
        <img src="/boot/logo.png" alt="" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
        <div className="about-word">
          <small>Microsoft®</small>
          <b>Lewis<span>2000</span></b>
          <em>Professional</em>
          <i>Built on 1997 Technology</i>
        </div>
      </div>
      <div className="about-band" />
      <div className="about-body">
        <p>Microsoft (R) Lewis 2000</p>
        <p>Version 5.0 (Build 2195.1997: Service Pack 4)</p>
        <p>Copyright (C) 1997-2000 Lewis Liu Corp.</p>
        <p className="about-gap">This product is licensed to:</p>
        <p>Lewis Liu</p>
        <p>lewisliu.space</p>
        <p className="about-gap">Physical memory available to Lewis 2000: 1,048,048 KB</p>
      </div>
      <div className="about-actions">
        <button type="button" className="btn default" onClick={() => os.wm.close(win.id)}>OK</button>
      </div>
    </div>
  )
}
