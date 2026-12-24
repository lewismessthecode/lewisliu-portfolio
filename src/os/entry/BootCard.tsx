export default function BootCard({ starting }: { readonly starting: boolean }) {
  return (
    <span className="crt-boot">
      <span className="crt-branding">
        <svg className="crt-flag" viewBox="0 0 128 90" aria-hidden="true">
          <path d="M45 5c12-4 20 0 32 5l-9 28c-12-5-21-9-33-5z" fill="#e54220" />
          <path d="M82 12c12 5 22 6 35 2l-9 28c-13 4-23 3-35-2z" fill="#70ac28" />
          <path d="M33 39c12-3 21 1 33 6l-9 28c-12-5-21-9-33-6z" fill="#226ab6" />
          <path d="M71 47c12 5 22 6 35 2l-9 28c-13 4-23 3-35-2z" fill="#edbe29" />
          <path fill="#192b45" d="M6 17h5v6H6zm13-6h9v8h-9zm13-5h7v9h-7zM9 36h7v7H9zm13-8h9v9h-9zM2 58h5v5H2zm10-7h8v7h-8zm8-9h8v9h-8zM9 68h6v7H9z" />
        </svg>
        <span className="crt-title">Lewis <b>2000</b><small>Professional</small></span>
        <span className="crt-tagline">Built on 1997 Technology</span>
      </span>
      <span className="crt-band" />
      <span className="crt-status">
        <span className="crt-meter"><i /></span>
        <span className="crt-instruction">
          {starting ? 'Starting up…' : (
            <>
              <span className="crt-instruction-desktop">Press Enter ↵</span>
              <span className="crt-instruction-touch">Tap to start</span>
            </>
          )}
        </span>
      </span>
    </span>
  )
}
