import React, { useState, useEffect } from 'react'

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false)

  useEffect(() => {
    // Check initial maximize state
    if (window.api && window.api.windowIsMaximized) {
      window.api.windowIsMaximized().then(setIsMaximized).catch(console.error)
    }
  }, [])

  const handleMinimize = () => {
    if (window.api && window.api.windowMinimize) {
      window.api.windowMinimize().catch(console.error)
    }
  }

  const handleMaximize = () => {
    if (window.api && window.api.windowMaximize) {
      window.api.windowMaximize().then(() => {
        // Update state after maximize/unmaximize
        if (window.api.windowIsMaximized) {
          window.api.windowIsMaximized().then(setIsMaximized).catch(console.error)
        }
      }).catch(console.error)
    }
  }

  const handleClose = () => {
    if (window.api && window.api.windowClose) {
      window.api.windowClose().catch(console.error)
    }
  }

  return (
    <div className="titlebar">
      <div className="titlebar-drag-region">
        <div className="titlebar-content">
          <div className="titlebar-icon">
            <span>🏦</span>
          </div>
          <div className="titlebar-title">
            Hayek Cell System - Accounts Dashboard
          </div>
        </div>
      </div>
      
      <div className="titlebar-controls">
        <button
          className="titlebar-button titlebar-minimize"
          onClick={handleMinimize}
          title="Minimize"
        >
          <svg width="12" height="12" viewBox="0 0 12 12">
            <rect x="2" y="5" width="8" height="2" rx="1" />
          </svg>
        </button>
        
        <button
          className="titlebar-button titlebar-maximize"
          onClick={handleMaximize}
          title={isMaximized ? "Restore" : "Maximize"}
        >
          {isMaximized ? (
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect x="2" y="3" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1" />
              <rect x="4" y="1" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect x="2" y="2" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
          )}
        </button>
        
        <button
          className="titlebar-button titlebar-close"
          onClick={handleClose}
          title="Close"
        >
          <svg width="12" height="12" viewBox="0 0 12 12">
            <line x1="3" y1="3" x2="9" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="9" y1="3" x2="3" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}