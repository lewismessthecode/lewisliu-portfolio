import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps } from '../../os/kernel'
import { profile } from '../../lib/profile'
import { Tabs } from '../../os/ui/Tabs'
import './control.css'

export default function SystemProperties({ win }: AppProps) {
  const os = useOs()
  const general = (
    <div className="sysprops-pane">
      <div className="sysprops-art">
        <img src={iconSrc('computer', 32)} width={128} height={128} alt="" />
      </div>
      <div className="sysprops-text">
        <h3>System:</h3>
        <p className="indent">Lewis 2000</p>
        <p className="indent">5.00.1997</p>
        <p className="indent">Service Pack 4</p>
        <h3>Registered to:</h3>
        <p className="indent">{profile.name}</p>
        <p className="indent">{profile.role}</p>
        <p className="indent">51873-OEM-0001997-11120</p>
        <h3>Computer:</h3>
        <p className="indent">GenuineIntel</p>
        <p className="indent">Pentium(r) II Processor</p>
        <p className="indent">64.0MB RAM</p>
      </div>
    </div>
  )
  const about = (
    <div className="sysprops-text" style={{ minHeight: 300, userSelect: 'text' }}>
      <h3><b>About this computer</b></h3>
      <p style={{ marginBottom: 8 }}>{profile.bio}</p>
      <h3><b>Skills</b></h3>
      {os.data.skills.map((s) => (
        <p key={s.category} className="indent">{s.category}: {s.items.join(', ')}</p>
      ))}
      <h3><b>Contact</b></h3>
      <p className="indent">{profile.email}</p>
      <p className="indent">github.com/{profile.github}</p>
    </div>
  )
  const devices = (
    <div className="list" style={{ height: 300 }}>
      {['Computer', 'CDROM', 'Disk drives', 'Display adapters', 'Floppy disk controllers', 'Keyboard', 'Monitors', 'Mouse', 'Network adapters', 'Ports (COM & LPT)', 'Sound, video and game controllers', 'System devices'].map((d) => (
        <div key={d} className="list-row">
          <span>⊞</span>
          <img src={iconSrc('computer', 16)} width={16} height={16} alt="" />
          {d}
        </div>
      ))}
    </div>
  )
  return (
    <div className="dlg sysprops">
      <Tabs tabs={[{ label: 'General', content: general }, { label: 'About Lewis', content: about }, { label: 'Device Manager', content: devices }]} />
      <div className="dlg-actions">
        <button type="button" className="btn default" onClick={() => os.wm.close(win.id)}>OK</button>
        <button type="button" className="btn" onClick={() => os.wm.close(win.id)}>Cancel</button>
      </div>
    </div>
  )
}
