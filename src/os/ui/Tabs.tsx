import { useState, type ReactNode } from 'react'

export function Tabs({ tabs, initial = 0 }: { readonly tabs: ReadonlyArray<{ readonly label: string; readonly content: ReactNode }>; readonly initial?: number }) {
  const [at, setAt] = useState(initial)
  return (
    <div className="tabs">
      <div className="tab-list" role="tablist">
        {tabs.map((tab, index) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            className="tab"
            aria-selected={at === index}
            onClick={() => setAt(index)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') setAt((at + 1) % tabs.length)
              if (event.key === 'ArrowLeft') setAt((at - 1 + tabs.length) % tabs.length)
            }}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      <div className="tab-panel" role="tabpanel">
        {tabs[at]?.content}
      </div>
    </div>
  )
}
